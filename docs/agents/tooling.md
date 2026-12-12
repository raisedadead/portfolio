# Tooling

This guide tells you which tool owns each job in this project.

## Tool for each job

- Vite+ (`vp`) owns installs, package scripts, lint, format, unit tests, and git hooks.
- `@cloudflare/oxlint-config` supplies the lint rules. The `lint` block in `vite.config.ts` spreads it and adds the project rules.
- The preset turns off whole Oxlint categories, so a rule runs only when the preset or `vite.config.ts` names it. `accessibilityRules` in `vite.config.ts` names the `jsx-a11y` rules.
- The project relaxes the preset on purpose: `no-console` allows `warn` and `error`, and is off in `src/lib/`, `scripts/`, and `.github/`.
- pnpm is the package manager under `vp`. `vp install` runs it.
- The Cloudflare CLI (`cf`) owns dev, build, preview deploys, and deploys. `cf` runs `astro dev` and `astro build`.
- TypeScript 7 (`tsc`) owns type checks. The `check` script runs `astro sync`, then `tsc -p tsconfig.check.json --noEmit --runExternalCode`. `tsconfig.check.json` adds `@astrojs/ts-content-mapper`, which lets `tsc` read `.astro` files, and `--runExternalCode` lets that mapper run.
- Keep `contentMappers` out of `tsconfig.json`. The type-aware lint reads `tsconfig.json`, and it cannot run a content mapper, so it would stop with a tsconfig error.
- Playwright owns end-to-end tests.

## Rules

- Install with `vp install`. Do not run `pnpm` directly.
- If a job has a package script, run the script with `vp run`, for example `vp run lint` or `vp run build`. The scripts are in `package.json`.
- If a job has no script, run the tool with `vp exec`, for example `vp exec cf previews deploy`.
- Do not run `vp dev`, `vp build`, `vp preview`, or `vp check`. They are Vite+ commands, not the package scripts. Use `vp run dev`, `vp run build`, `vp run preview`, or `vp run check`.
- Fix a lint finding in the code. If the fix makes the code worse, disable the rule on that line with an `eslint-disable-next-line` comment. Do not turn a rule off for the whole project.
- The devcontainer image has no `vp`, so `.devcontainer/devcontainer.json` still runs `pnpm install` and `pnpm develop`.
- Do not add Wrangler or a Wrangler config file. `cloudflare.config.ts` is the only Worker config.
- Do not use `turbo`. The package scripts and `vp` replace it.
- Do not use Husky or lint-staged. The `staged` block in `vite.config.ts` and `.vite-hooks/` replace them.

## Deploys

Read the "Deploys" section of [`.github/CONTRIBUTING.md`](../../.github/CONTRIBUTING.md) before a deploy, a rollback, or a dashboard change.
