FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /api .
# Country database for the visit totals by country (geo.go): DB-IP's IP to Country Lite (CC BY 4.0,
# https://db-ip.com), this month's or last month's from DB-IP, else the ip-location-db copy on
# jsDelivr (DB-IP doesn't always answer CI runners). Every try is time-limited; no database fails the build.
RUN for m in $(date +%Y-%m) $(date -d "@$(( $(date +%s) - 2678400 ))" +%Y-%m); do \
      wget -q -T 20 -O- "https://download.db-ip.com/free/dbip-country-lite-$m.mmdb.gz" | gunzip > /country.mmdb 2>/dev/null \
        && [ -s /country.mmdb ] && break; \
    done; \
    [ -s /country.mmdb ] || wget -q -T 60 -O /country.mmdb "https://cdn.jsdelivr.net/npm/@ip-location-db/dbip-country-mmdb/dbip-country.mmdb"; \
    [ -s /country.mmdb ]

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /api /api
COPY --from=build /country.mmdb /geo/country.mmdb
ENV GEOIP_DB=/geo/country.mmdb
EXPOSE 8080
ENTRYPOINT ["/api"]
