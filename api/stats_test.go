package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

const (
	testUA   = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"
	testAddr = addr
)

func TestStatsCountsVisitorsOncePerDay(t *testing.T) {
	s := newStats("")
	s.country = func(ip string) string { return map[string]string{"1.2.3.4": "KR"}[ip] }
	now := time.Date(2026, 12, 7, 10, 0, 0, 0, time.UTC)
	s.now = func() time.Time { return now }
	has := func(string) bool { return true }

	s.hit(hit{Kind: "home", Ref: "t.co", UA: testUA, IP: "1.2.3.4", Lang: "ko-KR,ko;q=0.9"}, has)
	s.hit(hit{Kind: "recap", Address: testAddr, UA: testUA, IP: "1.2.3.4"}, has)
	s.hit(hit{Kind: "share", UA: "Mozilla/5.0 (Macintosh)", IP: "5.6.7.8", Lang: "en-US"}, has)
	s.hit(hit{Kind: "home", UA: "Twitterbot/1.0", IP: "9.9.9.9"}, has) // a link preview: not a visit
	s.hit(hit{Kind: "login", UA: testUA, IP: "1.2.3.4"}, has)          // unknown kind: dropped

	d := s.view().Days["2026-12-07"]
	if d.Visitors != 2 || d.Views["home"] != 1 || d.Views["recap"] != 1 || d.Views["share"] != 1 {
		t.Fatalf("views %v, visitors %d", d.Views, d.Visitors)
	}
	// the first page decides the source: t.co is X; a share link is the share loop
	if d.Sources["x"] != 1 || d.Sources["share"] != 1 || d.Devices["mobile"] != 1 || d.Devices["desktop"] != 1 {
		t.Fatalf("sources %v devices %v", d.Sources, d.Devices)
	}
	if d.Countries["KR"] != 1 || d.Countries["ZZ"] != 1 {
		t.Fatalf("countries %v", d.Countries)
	}
	if d.Langs["ko"] != 1 || d.Langs["en"] != 1 || d.Lookups != 1 || d.Addresses != 1 || d.EmptyLookups != 0 {
		t.Fatalf("langs %v lookups %d/%d/%d", d.Langs, d.Lookups, d.EmptyLookups, d.Addresses)
	}

	// next day: the same visitor counts again (new salt), and an address with no recap is empty
	now = now.Add(24 * time.Hour)
	s.hit(hit{Kind: "recap", Address: testAddr, UA: testUA, IP: "1.2.3.4"}, func(string) bool { return false })
	if d := s.view().Days["2026-12-08"]; d.Visitors != 1 || d.EmptyLookups != 1 {
		t.Fatalf("next day %+v", d)
	}
}

func TestStatsEventsAllowlist(t *testing.T) {
	s := newStats("")
	s.event("card")
	s.event("card")
	s.event("<script>")
	ev := s.view().Days[time.Now().UTC().Format(time.DateOnly)].Events
	if ev["card"] != 2 || len(ev) != 1 {
		t.Fatalf("events %v", ev)
	}
}

func TestStatsFileKeepsNoIPOrAddress(t *testing.T) {
	file := filepath.Join(t.TempDir(), "stats", "stats.json")
	s := newStats(file)
	s.hit(hit{Kind: "recap", Address: testAddr, UA: testUA, IP: "203.0.113.7", Ref: "discord.com"}, func(string) bool { return true })
	s.request(200, 30*time.Millisecond)
	s.flush()
	b, err := os.ReadFile(file)
	if err != nil {
		t.Fatal(err)
	}
	for _, leak := range []string{"203.0.113.7", testAddr, "iPhone"} {
		if strings.Contains(string(b), leak) {
			t.Fatalf("stats file holds %q: %s", leak, b)
		}
	}
	again := newStats(file)
	if again.view().Days[time.Now().UTC().Format(time.DateOnly)].Sources["discord"] != 1 {
		t.Fatalf("days not reloaded: %s", b)
	}
	again.request(200, 30*time.Millisecond) // the same hour goes on from where it was
	if h := again.view().Hours; len(h) != 1 || h[0].Requests != 2 || h[0].P95Ms != 50 {
		t.Fatalf("hours not reloaded: %+v", h)
	}
}

func TestStatsHoursAndP95(t *testing.T) {
	s := newStats("")
	for i := 0; i < 100; i++ {
		s.request(200, 8*time.Millisecond)
	}
	s.request(503, 400*time.Millisecond)
	h := s.view().Hours[0]
	if h.Requests != 101 || h.Errors != 1 || h.P95Ms != 10 {
		t.Fatalf("hour %+v", h)
	}
}

func TestStatsRoutes(t *testing.T) {
	dir, _ := setup(t)
	st, s := newStore(dir), newStats("")
	mux := http.NewServeMux()
	s.routes(mux, st)

	post := func(path, body string) int {
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, path, strings.NewReader(body)))
		return rec.Code
	}
	if c := post("/internal/hit", `{"kind":"recap","address":"`+strings.ToUpper(testAddr)+`","ua":"`+testUA+`","ip":"1.2.3.4"}`); c != http.StatusNoContent {
		t.Fatalf("hit %d", c)
	}
	if c := post("/internal/event", `{"name":"x"}`); c != http.StatusNoContent {
		t.Fatalf("event %d", c)
	}
	if c := post("/internal/hit", `not json`); c != http.StatusBadRequest {
		t.Fatalf("bad hit %d", c)
	}
	// nothing serves the totals: they go to the file only
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/internal/stats", nil))
	if rec.Code == http.StatusOK {
		t.Fatal("GET /internal/stats answered")
	}
	d := s.view().Days[time.Now().UTC().Format(time.DateOnly)]
	if d.Visitors != 1 || d.Lookups != 1 || d.EmptyLookups != 0 || d.Events["x"] != 1 {
		t.Fatalf("day %+v", d)
	}
}

func TestCountryLookup(t *testing.T) {
	db := os.Getenv("GEOIP_DB")
	if db == "" {
		t.Skip("GEOIP_DB not set")
	}
	look := countryLookup(db)
	if got := look("1.1.1.1"); got == "" || look("not an ip") != "" || look("") != "" {
		t.Fatalf("lookup: %q", got)
	}
}
