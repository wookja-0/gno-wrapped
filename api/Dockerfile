FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /api .
# Country database for the visit totals by country (stats.go): DB-IP's IP to Country Lite (CC BY 4.0,
# https://db-ip.com), this month's or, early in a month before it's out, last month's.
RUN for m in $(date +%Y-%m) $(date -d "@$(( $(date +%s) - 2678400 ))" +%Y-%m); do \
      wget -qO- "https://download.db-ip.com/free/dbip-country-lite-$m.mmdb.gz" | gunzip > /country.mmdb && [ -s /country.mmdb ] && break; \
    done && [ -s /country.mmdb ]

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /api /api
COPY --from=build /country.mmdb /geo/country.mmdb
ENV GEOIP_DB=/geo/country.mmdb
EXPOSE 8080
ENTRYPOINT ["/api"]
