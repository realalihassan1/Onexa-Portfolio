# ONEXA

ONEXA is a Next.js App Router website deployed to Cloudflare Workers through Vinext and Vite. The Cloudflare deployment uses the typed Worker configuration in `cloudflare.config.ts`; the `onexa1.com` custom domain is managed in Cloudflare and is not declared in this repository.

## Requirements

- Node.js 22.23 or later in the 22.x line, 24.22 or later in the 24.x line, or 26.12 or later in the 26.x line
- npm 10.9.3 (the repository's pinned package manager)

Install the locked dependencies with:

```bash
npm ci
```

## Local development

Run the normal Next.js development server:

```bash
npm run dev
```

Run the Vinext/Vite development server used for Cloudflare compatibility checks:

```bash
npm run dev:vinext
```

## Build and preview the Cloudflare target

Create the Cloudflare Workers build:

```bash
npm run build:vinext
```

Preview that build locally:

```bash
npm run start:vinext
```

The build is emitted to Cloudflare's generated Build Output under `.cloudflare/output/`.

## Deploy to Cloudflare Workers

Deploy the main application Worker (`onexa`) with:

```bash
npm run deploy:vinext
```

The project uses the Workers Response Store as a separate auxiliary Worker. Deploy it separately only when setting up that service or changing its implementation/configuration:

```bash
npm run deploy:response-store
```

The application deploy command does not deploy or overwrite the response-store Worker. Set or verify custom-domain routing in the Cloudflare dashboard; this repository does not change the `onexa1.com` domain.

## Framework compatibility

Vinext runs the App Router application through Vite and Cloudflare Workers. Its compatibility scan is available with:

```bash
npx vinext check
```

This project enables the React Compiler through Vinext's Vite configuration. It does not enable Next.js Cache Components because Vinext support for that behavior is incomplete and this application does not currently use Next.js cache APIs.
