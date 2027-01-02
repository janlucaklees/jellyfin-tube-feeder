FROM oven/bun:1.3-debian AS base
WORKDIR /app

# What the server calls besides Bun, for the image and for development and tests.
FROM base AS tools
ARG DEBIAN_FRONTEND=noninteractive
# ffmpeg converts audio and writes tags; curl fetches yt-dlp and serves the health check.
RUN apt-get update && \
	apt-get -y install --no-install-recommends ffmpeg curl ca-certificates && \
	apt-get clean && rm -rf /var/lib/apt/lists/*
# Deliberately the latest yt-dlp: YouTube breaks old versions. CI rebuilds the image weekly.
# ADD and not curl: a RUN line stays in the build cache for ever, ADD looks for a new file.
ADD --chmod=755 https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux /usr/local/bin/yt-dlp
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --start-interval=1s \
	CMD ["sh", "-c", "curl -fs http://127.0.0.1:3000/health || exit 1"]

# Development and tests: the checkout is mounted into it.
FROM tools AS dev
CMD ["bun", "server/main.ts"]

FROM base AS ui
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY vite.config.ts ./
COPY ui ui
# The page shares the server's link parser, so the page knows what the server accepts.
COPY server/links.ts server/links.ts
RUN bun run build:ui

# Runs as container root: on StorageBaby that is the unprivileged service user that owns
# the music folder (docs/deviations.md, R4).
FROM tools AS runtime
# Links the ghcr.io package to its repository, so it inherits the repo's public visibility.
LABEL org.opencontainers.image.source=https://github.com/janlucaklees/jellyfin-tube-feeder
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production
COPY server server
COPY --from=ui /app/dist/ui dist/ui
ENV LIBRARY_DIR=/music PORT=3000
CMD ["bun", "server/main.ts"]
