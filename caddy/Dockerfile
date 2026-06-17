# Caddy built with the Cloudflare DNS plugin so ACME can use the DNS-01
# challenge. Required here because the origin sits behind Cloudflare's proxy
# (orange cloud) and is IPv6-only: HTTP-01 / TLS-ALPN-01 can't reach it, but
# DNS-01 proves ownership via the Cloudflare API with no inbound connectivity.
FROM caddy:2-builder AS builder
RUN xcaddy build --with github.com/caddy-dns/cloudflare

FROM caddy:2-alpine
COPY --from=builder /usr/bin/caddy /usr/bin/caddy
