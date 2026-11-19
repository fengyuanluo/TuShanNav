FROM node:20-alpine AS web

WORKDIR /app/web
COPY web/package.json web/package-lock.json* ./
RUN npm install
COPY web .
RUN npm run build

FROM golang:1.25-alpine AS build

WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
COPY --from=web /app/static ./static
RUN CGO_ENABLED=0 go build -o /app/bin/tushannav -tags=jsoniter .

FROM alpine:3.20

WORKDIR /app
RUN apk add --no-cache ca-certificates && adduser -D -g '' app
COPY --from=build /app/bin/tushannav /app/tushannav
COPY --from=build /app/static /app/static
RUN mkdir -p /app/data && chown -R app:app /app

USER app
EXPOSE 8080
ENTRYPOINT ["/app/tushannav", "start", "--config", "/app/data/config.json"]
