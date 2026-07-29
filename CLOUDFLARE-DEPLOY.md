# Cloudflare Workers Deployment

This project uses vinext and the Cloudflare Vite plugin. Do not migrate it with
OpenNext: vinext emits a Worker bundle in `dist/server/`, not a Next.js `.next/`
directory.

## Workers Builds settings

Configure the connected Git repository under **Settings > Build**:

- Production branch: `main`
- Build command: leave empty
- Deploy command: `npm run deploy`
- Non-production deploy command: `npm run deploy:preview`
- Root directory: leave empty

`npm run deploy` performs the vinext build first. The Cloudflare Vite plugin
then writes `.wrangler/deploy/config.json`, and Wrangler follows that redirect
to the generated Worker in `dist/server/`. The committed `wrangler.jsonc`
prevents Wrangler from treating the repository as an unconfigured
Next.js/OpenNext project.

## Local verification

```bash
npm install
npm run build
npx wrangler deploy --dry-run
```

For an authenticated local deployment, run:

```bash
npm run deploy
```

Use `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in CI when the connected
Workers Build does not provide its own credentials. Never commit those values.
