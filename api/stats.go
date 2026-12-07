package main

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/json"
	"log/slog"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"
)

// Visit counting. Only per-day totals are kept: who visited is reduced to a hash salted with a
// random value that lives in memory for one day, so a visitor is counted once a day and can't be
// recognized the next day or from the file. No IP, user agent or address is stored. A restart
// mid-day starts a new salt, so that day may count a returning visitor twice.
//
//	POST /internal/hit     a page view, from the web's proxy
//	POST /internal/event   a button press (share, save, Adena), from the web's /api/e
//
// Caddy proxies only the web, so /internal is reachable only inside the Docker network. The totals,
// with the last 24 hours of api traffic, are written to STATS_FILE (statsView) every 30 seconds.

// Page kinds, sources and events the counter accepts; anything else is dropped.
var (
	pageKinds = []string{"home", "recap", "share", "wallets", "personas", "season", "privacy", "compare", "other"}
	eventKeys = []string{"card", "image", "x", "discord", "copy", "adena", "story"}
	botRE     = regexp.MustCompile(`(?i)bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|curl|wget|python|go-http|headless|lighthouse`)
	mobileRE  = regexp.MustCompile(`(?i)mobi|android|iphone|ipad`)
)

// statDay is one day's totals (UTC), as stored and as served.
type statDay struct {
	Views        map[string]int `json:"views"`        // page views by kind
	Visitors     int            `json:"visitors"`     // distinct visitors
	Sources      map[string]int `json:"sources"`      // visitors by how the day's first page was reached
	Devices      map[string]int `json:"devices"`      // visitors: mobile, desktop
	Langs        map[string]int `json:"langs"`        // visitors: en, ko (browser language)
	Countries    map[string]int `json:"countries"`    // visitors by ISO country code ("ZZ": unknown)
	Lookups      int            `json:"lookups"`      // recap page views
	EmptyLookups int            `json:"emptyLookups"` // ...of an address with no recap
	Addresses    int            `json:"addresses"`    // distinct addresses looked up
	Events       map[string]int `json:"events"`
}

// statHour is one hour of api traffic: requests, 5xx and latency.
type statHour struct {
	Start    time.Time `json:"start"`
	Requests int       `json:"requests"`
	Errors   int       `json:"errors"`  // 5xx
	Buckets  []int     `json:"buckets"` // durations, by latencyBounds
	P95Ms    int       `json:"p95Ms"`
}

var latencyBounds = []time.Duration{5, 10, 25, 50, 100, 250, 500, 1000, 2500, 10000} // ms, the last one open-ended

type stats struct {
	mu       sync.Mutex
	file     string // "" keeps everything in memory
	days     map[string]*statDay
	hours    []*statHour // the last 24, oldest first
	dirty    bool
	day      string // the UTC date the salt and the sets below belong to
	salt     [32]byte
	seen     map[[16]byte]bool
	lookedUp map[[16]byte]bool
	started  time.Time
	now      func() time.Time
	country  func(ip string) string
}

func newStats(file string) *stats {
	s := &stats{file: file, days: map[string]*statDay{}, started: time.Now().UTC(), now: func() time.Time { return time.Now().UTC() },
		country: func(string) string { return "" }}
	if file != "" {
		if b, err := os.ReadFile(file); err == nil {
			var v statsView
			if err := json.Unmarshal(b, &v); err != nil {
				slog.Error("stats file unreadable, starting empty", "file", file, "err", err)
			} else {
				if v.Days != nil {
					s.days = v.Days
				}
				for _, h := range v.Hours {
					if len(h.Buckets) == len(latencyBounds) {
						s.hours = append(s.hours, &h)
					}
				}
			}
		}
	}
	return s
}

// today rotates the salt and the visitor sets at midnight UTC. Caller holds mu.
func (s *stats) today() *statDay {
	d := s.now().Format(time.DateOnly)
	if d != s.day {
		s.day = d
		_, _ = rand.Read(s.salt[:])
		s.seen, s.lookedUp = map[[16]byte]bool{}, map[[16]byte]bool{}
	}
	if s.days[d] == nil {
		s.days[d] = &statDay{}
	}
	t := s.days[d]
	for _, m := range []*map[string]int{&t.Views, &t.Sources, &t.Devices, &t.Langs, &t.Countries, &t.Events} {
		if *m == nil { // a new day, or one saved before the field existed
			*m = map[string]int{}
		}
	}
	return t
}

func (s *stats) hash(parts ...string) [16]byte {
	h := sha256.New()
	h.Write(s.salt[:])
	for _, p := range parts {
		h.Write([]byte{0})
		h.Write([]byte(p))
	}
	var k [16]byte
	copy(k[:], h.Sum(nil))
	return k
}

type hit struct {
	Kind    string `json:"kind"`
	Address string `json:"address"` // recap pages only; checked against the store, never kept
	Ref     string `json:"ref"`     // referrer host
	UA      string `json:"ua"`
	IP      string `json:"ip"`
	Lang    string `json:"lang"` // Accept-Language
}

// hit counts a page view. hasRecap tells an address with a recap from one without.
func (s *stats) hit(h hit, hasRecap func(string) bool) {
	if botRE.MatchString(h.UA) || h.UA == "" || !slices.Contains(pageKinds, h.Kind) {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	d := s.today()
	d.Views[h.Kind]++
	if v := s.hash("visitor", h.IP, h.UA); !s.seen[v] {
		s.seen[v] = true
		d.Visitors++
		d.Sources[source(h.Kind, h.Ref)]++
		d.Devices[map[bool]string{true: "mobile", false: "desktop"}[mobileRE.MatchString(h.UA)]]++
		d.Langs[map[bool]string{true: "ko", false: "en"}[strings.HasPrefix(strings.ToLower(strings.TrimSpace(h.Lang)), "ko")]]++
		cc := s.country(h.IP)
		if cc == "" {
			cc = "ZZ"
		}
		d.Countries[cc]++
	}
	if h.Kind == "recap" && addressRE.MatchString(h.Address) {
		d.Lookups++
		if !hasRecap(h.Address) {
			d.EmptyLookups++
		}
		if a := s.hash("address", h.Address); !s.lookedUp[a] {
			s.lookedUp[a] = true
			d.Addresses++
		}
	}
	s.dirty = true
}

// source: a share link counts as the share loop whatever led to it; otherwise the referrer.
func source(kind, ref string) string {
	ref = strings.ToLower(ref)
	switch {
	case kind == "share":
		return "share"
	case ref == "x.com" || ref == "t.co" || strings.HasSuffix(ref, "twitter.com"):
		return "x"
	case strings.HasSuffix(ref, "discord.com") || strings.HasSuffix(ref, "discordapp.com"):
		return "discord"
	}
	return "direct"
}

func (s *stats) event(name string) {
	if !slices.Contains(eventKeys, name) {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	s.today().Events[name]++
	s.dirty = true
}

// request records one api response for the health panel.
func (s *stats) request(status int, dur time.Duration) {
	s.mu.Lock()
	defer s.mu.Unlock()
	start := s.now().Truncate(time.Hour)
	if n := len(s.hours); n == 0 || !s.hours[n-1].Start.Equal(start) {
		s.hours = append(s.hours, &statHour{Start: start, Buckets: make([]int, len(latencyBounds))})
		if len(s.hours) > 24 {
			s.hours = s.hours[len(s.hours)-24:]
		}
	}
	h := s.hours[len(s.hours)-1]
	h.Requests++
	if status >= 500 {
		h.Errors++
	}
	i, _ := slices.BinarySearch(latencyBounds, dur/time.Millisecond)
	h.Buckets[min(i, len(h.Buckets)-1)]++
	s.dirty = true
}

// p95 is the upper bound of the bucket holding the 95th percentile.
func (h *statHour) p95() int {
	need, seen := (h.Requests*95+99)/100, 0
	for i, n := range h.Buckets {
		if seen += n; seen >= need && need > 0 {
			return int(latencyBounds[i])
		}
	}
	return 0
}

// statsView is the file's content.
type statsView struct {
	Days      map[string]*statDay `json:"days"`
	Hours     []statHour          `json:"hours"`
	StartedAt time.Time           `json:"startedAt"`
	Commit    string              `json:"commit"`
	SavedAt   time.Time           `json:"savedAt"`
}

func (s *stats) view() statsView {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.today()
	v := statsView{Days: map[string]*statDay{}, Hours: []statHour{}, StartedAt: s.started, Commit: os.Getenv("GIT_SHA"), SavedAt: s.now()}
	b, _ := json.Marshal(s.days) // a copy, so it's encoded outside the lock
	_ = json.Unmarshal(b, &v.Days)
	for _, h := range s.hours {
		c := *h
		c.Buckets = slices.Clone(h.Buckets)
		c.P95Ms = h.p95()
		v.Hours = append(v.Hours, c)
	}
	return v
}

// flush writes the totals to the file when they changed. Atomic, like the batch's writes.
func (s *stats) flush() {
	s.mu.Lock()
	if !s.dirty || s.file == "" {
		s.mu.Unlock()
		return
	}
	s.dirty = false
	s.mu.Unlock()
	b, err := json.Marshal(s.view())
	if err == nil {
		tmp := s.file + ".tmp"
		if err = os.MkdirAll(filepath.Dir(s.file), 0o755); err == nil {
			if err = os.WriteFile(tmp, b, 0o644); err == nil {
				err = os.Rename(tmp, s.file)
			}
		}
	}
	if err != nil {
		slog.Error("stats not saved", "file", s.file, "err", err)
		s.mu.Lock()
		s.dirty = true
		s.mu.Unlock()
	}
}

func (s *stats) routes(mux *http.ServeMux, st *store) {
	mux.HandleFunc("POST /internal/hit", func(w http.ResponseWriter, r *http.Request) {
		var h hit
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&h) != nil {
			fail(w, http.StatusBadRequest, "invalid hit")
			return
		}
		h.Address = strings.ToLower(h.Address)
		s.hit(h, func(a string) bool { b, err := st.recap(currentSeason(r), a); return err == nil && b != nil })
		w.WriteHeader(http.StatusNoContent)
	})
	mux.HandleFunc("POST /internal/event", func(w http.ResponseWriter, r *http.Request) {
		var e struct{ Name string }
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 256)).Decode(&e) != nil {
			fail(w, http.StatusBadRequest, "invalid event")
			return
		}
		s.event(e.Name)
		w.WriteHeader(http.StatusNoContent)
	})
}

// currentSeason is the season a recap hit is checked against (?season=, default s1).
func currentSeason(r *http.Request) string {
	if v := r.URL.Query().Get("season"); seasonRE.MatchString(v) {
		return v
	}
	return "s1"
}
