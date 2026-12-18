# Evolut Fit

Produção: [Evolut Fit](https://evolutvida.fit). A porta 3001 é usada pelo servidor de desenvolvimento local.

This project was created with [Better-T-Stack](https://github.com/AmanVarshney01/create-better-t-stack), a modern TypeScript stack that combines Next.js, Convex, and more.

## Features

- **TypeScript** - For type safety and improved developer experience
- **Next.js** - Full-stack React framework
- **TailwindCSS** - Utility-first CSS for rapid UI development
- **Shared UI package** - shadcn/ui primitives live in `packages/ui`
- **Convex** - Reactive backend-as-a-service platform
- **Authentication** - Better-Auth
- **Husky** - Git hooks for code quality
- **Oxlint** - Oxlint + Oxfmt (linting & formatting)
- **PWA** - Progressive Web App support
- **Vite+** - Unified Vite toolchain, workspace task runner, linting, and formatting

## Getting Started

First, install the dependencies:

```bash
bun install
```

## Convex Setup

This project uses Convex as a backend. You'll need to set up Convex before running the app:

```bash
bun run dev:setup
```

Follow the prompts to create a new Convex project and connect it to your application.

Better Auth trusts the local web app at `http://localhost:3001` by default. For a
deployed web app, set the Convex environment variable `CLIENT_URL` to its origin
(for example, `https://app.example.com`) with `bunx convex env set CLIENT_URL
https://app.example.com`.

Copy environment variables from `packages/backend/.env.local` to `apps/*/.env`.



Then, run the development server:

```bash
bun run dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser to see the web application.
Your app will connect to the Convex cloud backend automatically.

## UI Customization

React web apps in this stack share shadcn/ui primitives through `packages/ui`.

- Change design tokens and global styles in `packages/ui/src/styles/globals.css`
- Update shared primitives in `packages/ui/src/components/*`
- Adjust shadcn aliases or style config in `packages/ui/components.json` and `apps/web/components.json`

### Add more shared components

Run this from the project root to add more primitives to the shared UI package:

```bash
npx shadcn@latest add accordion dialog popover sheet table -c packages/ui
```

Import shared components like this:

```tsx
import { Button } from "@app-mobile/ui/components/button"
```

### Add app-specific blocks

If you want to add app-specific blocks instead of shared primitives, run the shadcn CLI from `apps/web`.

## Environment Configuration

Each app owns its environment schema in `.env.schema`. Varlock generates `src/env.ts` during installation. Run `bun run env:generate` after changing a schema. Commit schemas, and keep secrets in ignored env files or your deployment platform.

### Production deployment (Vercel + Convex)

Create a Vercel project for this repository with the Root Directory set to
`apps/web`, and enable **Include source files outside of the Root Directory** so
the Bun workspace packages and root `bun.lock` are available during install.
Use the Next.js framework defaults (`next build`). Connect the repository's
production branch in Vercel to enable preview deployments for pull requests and
production deployments for merges.

Set these Vercel Production and Preview environment variables before deploying:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_CONVEX_URL` | Convex deployment URL ending in `.convex.cloud` |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | Convex site URL ending in `.convex.site` |

In the matching Convex deployment, set `SITE_URL` to the same `.convex.site`
URL and `CLIENT_URL` to the web app origin. Set the production Convex values on
the production deployment and the preview Convex values on a separate preview
deployment. For preview deploys, use the stable Vercel preview domain as
`CLIENT_URL` so Better Auth accepts browser requests from that domain. Do not
point Vercel production at a development Convex deployment.

The web build requires both `NEXT_PUBLIC_*` variables. Login also requires the
Convex `SITE_URL`; Better Auth trusts `http://localhost:3001` locally and the
origin configured by `CLIENT_URL` in deployed environments. Email verification
is currently disabled, so configure an email provider and verification flow
before enabling it for production accounts.

Import the generated `ENV` accessor in application code. Shared database and auth packages receive configuration or initialized clients from the application. See [Varlock's monorepo guide](https://varlock.dev/guides/monorepos/).



Bun's automatic env loading is disabled in `bunfig.toml`. The framework integration or server bootstrap loads Varlock. Node deployments must include Varlock and its dependencies alongside the app schema.

Run standalone Node/Bun tools that use Varlock from the owning app directory so they load that app's schema and env files. `env:generate` only generates TypeScript files; it does not initialize environment values in a subsequent command.



## Git Hooks and Formatting

- Initialize hooks: `bun run prepare`
- Run checks: `bun run check`



## Project Structure

```
app-mobile/
├── apps/
│   ├── web/         # Frontend application (Next.js)
├── packages/
│   ├── ui/          # Shared shadcn/ui components and styles
│   ├── backend/     # Convex backend functions and schema
```

## Available Scripts

- `bun run dev`: Start all applications in development mode
- `bun run build`: Build all applications
- `bun run dev:web`: Start only the web application
- `bun run dev:setup`: Setup and configure your Convex project
- `bun run check-types`: Check TypeScript types across all apps
- `bun run check`: Run Vite+ format/lint checks and workspace TypeScript checks
- `bun run lint`: Run Vite+ lint checks
- `bun run format`: Run Vite+ formatting
- `bun run staged`: Run Vite+ checks against staged files
- `cd apps/web && bun run generate-pwa-assets`: Generate PWA assets
