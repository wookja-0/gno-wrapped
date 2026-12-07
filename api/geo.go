package main

import (
	"cmp"
	"log/slog"
	"net/netip"

	"github.com/oschwald/maxminddb-golang/v2"
)

// countryLookup maps an IP to its ISO country code ("" when unknown) from a country database in
// MaxMind's format: the image ships DB-IP's IP to Country Lite (CC BY 4.0, https://db-ip.com), as
// DB-IP publishes it (country.iso_code) or as the ip-location-db mirror does (country_code).
// The IP is looked up and dropped; only the country's visitor count is kept (stats.go).
func countryLookup(path string) func(ip string) string {
	none := func(string) string { return "" }
	if path == "" {
		return none
	}
	db, err := maxminddb.Open(path)
	if err != nil {
		slog.Warn("no country database, countries stay unknown", "path", path, "err", err)
		return none
	}
	return func(ip string) string {
		addr, err := netip.ParseAddr(ip)
		if err != nil {
			return ""
		}
		var rec struct {
			Country struct {
				ISOCode string `maxminddb:"iso_code"`
			} `maxminddb:"country"`
			CountryCode string `maxminddb:"country_code"`
		}
		if db.Lookup(addr.Unmap()).Decode(&rec) != nil {
			return ""
		}
		return cmp.Or(rec.Country.ISOCode, rec.CountryCode)
	}
}
