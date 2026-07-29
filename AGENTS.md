# Repository Guidelines

## Project Structure & Module Organization

This repository is currently specification-first. `MIE-MAP-UIUX-PLAN.md` is the source of truth for the MVP’s UI, routing, accessibility, data contracts, and deployment requirements. The root-level `.pptx`, `.xlsx`, and `.docx` files are research inputs; preserve them unchanged. `.codex/visualizations/` contains design previews, while `.skill-work/` is generated scratch space and must not become application source.

When implementation begins, use:

- `src/features/outdoor/`, `indoor/`, `navigation/`, and `search/` for feature code
- `src/components/` for reusable UI
- `public/data/` and `public/assets/` for validated facility data and models
- `tests/` for cross-feature and end-to-end tests

## Build, Test, and Development Commands

No root application or package scripts exist yet. Do not present `.skill-work/package.json` as the product build. When bootstrapping the React/TypeScript PWA, provide these standard scripts:

- `npm run dev` — start the local Vite server
- `npm run build` — type-check and create a production build
- `npm run lint` — run static checks and formatting validation
- `npm test` — run unit and component tests
- `npm run test:e2e` — exercise navigation flows in supported browsers

Keep the commands synchronized with the root `package.json` and CI configuration.

## Coding Style & Naming Conventions

Use TypeScript with two-space indentation, semicolons, and explicit public types. Name React components and files in `PascalCase`, hooks as `useSomething`, functions and variables in `camelCase`, and static data files in `kebab-case`. Keep map rendering, routing, and facility-data validation in separate modules. Avoid `any`, hidden global state, and UI wording that implies live indoor positioning.

## Testing Guidelines

Add tests alongside code as `*.test.ts` or `*.test.tsx`; place browser journeys in `tests/e2e/*.spec.ts`. Cover route constraints, QR validation, permission denial, dataset suspension, 3D-to-2D fallback, and keyboard/screen-reader operation. Every supported POI must have a verified stroller-accessible route. Follow the numerical acceptance criteria in the MVP specification.

## Commit & Pull Request Guidelines

There is no usable Git history to infer conventions from. Use concise Conventional Commit messages, such as `feat(indoor): add checkpoint confirmation`. Pull requests must explain user impact, list validation performed, link the relevant specification section, and include mobile screenshots for UI changes. Facility-data changes also require source references and independent verification.

## Security & Agent Instructions

Never commit API keys, location data, QR tokens, or camera frames. Keep provider secrets in environment variables and exclude coordinates from logs. Before changing product behavior, read `MIE-MAP-UIUX-PLAN.md` and the repository’s `SKILL.md`; do not expand MVP scope without an explicit decision.
