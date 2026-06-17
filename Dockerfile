# Single image for every Node/Bun service in the Sigil monorepo.
# Built once, then run with a different command per service
# (see docker-compose.prod.yml). One install, one build, three runtimes.
#
#   web      -> Node / Next.js          (pnpm --filter web start)
#   worker   -> Bun (Bun.serve/sleep)   (bun run apps/worker/src/server.ts)
#   indexer  -> Bun (Bun.serve/sleep)   (bun run apps/indexer/src/server.ts)
#   migrate  -> Node / drizzle-kit      (pnpm db:migrate)

FROM node:22-bookworm-slim

RUN apt-get update \
	&& apt-get install -y --no-install-recommends curl unzip ca-certificates tini \
	&& rm -rf /var/lib/apt/lists/*

RUN corepack enable

ENV BUN_INSTALL=/usr/local
RUN curl -fsSL https://bun.sh/install | bash \
	&& bun --version

WORKDIR /app

# ---- deps layer: cached until a package.json or the lockfile changes ----
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/web/package.json        apps/web/package.json
COPY apps/worker/package.json     apps/worker/package.json
COPY apps/indexer/package.json    apps/indexer/package.json
COPY packages/sdk/package.json    packages/sdk/package.json
COPY packages/db/package.json     packages/db/package.json
COPY packages/queue/package.json  packages/queue/package.json
COPY packages/custody/package.json packages/custody/package.json
COPY packages/config/package.json packages/config/package.json
RUN pnpm install --frozen-lockfile

# ---- source + build ----
COPY . .

# Workspace packages consumed as compiled dist/. (db/queue/config are imported
# straight from TS source, so they need no build step.)
RUN pnpm --filter @sigil/sdk build \
	&& pnpm --filter @sigil/custody build

# Next.js production build. The placeholder server env only exists to satisfy
# t3-env's build-time validation; real secrets are injected at runtime and read
# per-request. NEXT_PUBLIC_NETWORK *is* inlined here — rebuild to change network.
ARG NEXT_PUBLIC_NETWORK=testnet
RUN DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder" \
	REDIS_URL="redis://localhost:6379" \
	AUTH_SECRET="00000000000000000000000000000000" \
	CUSTODY_MASTER_KEY="0000000000000000000000000000000000000000000000000000000000000000" \
	NEXT_PUBLIC_NETWORK="${NEXT_PUBLIC_NETWORK}" \
	NODE_ENV=production \
	pnpm --filter web build

ENTRYPOINT ["/usr/bin/tini", "--"]
