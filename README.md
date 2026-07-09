# Excalidraw Next Cloudflare

Next.js app backed by Cloudflare D1 for drawing metadata and R2 for scene JSON.

## Local Development

Install dependencies:

```bash
bun install
```

Apply local D1 migrations before starting the app:

```bash
bun run db:migrate:local
```

Start the development server:

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

## Cloudflare Bindings

Local development uses the bindings in `wrangler.jsonc`:

- `DB`: D1 database for drawing metadata
- `SCENES_BUCKET`: R2 bucket for scene JSON
- `ACCESS_KEY`: bearer token configured in `.dev.vars` locally or as a Worker secret remotely

If `bun dev` reports `D1_ERROR: no such table: drawings`, run:

```bash
bun run db:migrate:local
```

Remote D1 migrations require the explicit Wrangler remote flag:

```bash
wrangler d1 migrations apply excalidraw-next-cf-prod --remote
```
