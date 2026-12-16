# Working on the portfolio

This is a single-page portfolio built with Next.js 13.3 App Router, React 18 and strict TypeScript. Check the nearest existing section or component before adding a pattern. Keep changes focused and preserve unrelated work in the checkout.

## Run and verify

- Use the Node version in `.nvmrc` (`nvm use`) and Yarn Classic. Run `yarn install --frozen-lockfile` when dependencies are missing and `yarn dev` for local development.
- After code changes, run `yarn lint` and `yarn tsc --noEmit --incremental false`. Run `yarn build` when changing routing, configuration, dependencies or server/client boundaries. Stop any dev server using the same `.next` directory before building and restore it afterward.
- There is no automated test script. Exercise the affected flow in a browser. For layout changes, check narrow and wide screens in both themes. For navigation changes, test direct URLs, desktop links, the mobile drawer and manual scrolling. Confirm the active link, logo text and browser title agree.
- Report the checks you ran and any gaps. Keep generated files and build output out of the diff.

## Where changes belong

- `app/layout.tsx` owns fonts, metadata and the root shell. `app/page.tsx` passes the validated portfolio data into the client layout in `layouts/dive/index.tsx`. Keep browser APIs and effects inside client boundaries.
- Keep section components in `layouts/dive/Content.tsx` and adjacent files, scene code in `layouts/ocean/` and shared technology names in `src/technologies.ts`.
- Follow neighboring TypeScript conventions. Use named exports for shared components, explicit prop types, `import type` for types, and `displayName` on forwarded refs. Use aliases from `tsconfig.json` across directories and relative imports for siblings. Match the file's import groups, double quotes and semicolons.
- Edit portfolio content in `src/portfolio.json`. The server-rendered page and `GET /api/portfolio` share the typed export in `src/data.ts`. Keep all JSON fields public, except `resumeUrl`, which `src/data.ts` strips and `GET /api/resume` serves only to the countries in `src/resume.ts`. Live Spotify playback uses `/api/now-playing`. Project and experience technology names must be keys of `technologyIcons` in `src/technologies.ts`.
- Store local project images under `public/projects/<slug>/` and reference them as `/projects/<slug>/...`. Use `next/image` with dimensions or a sized fill container and meaningful alt text. Check `next.config.js` before adding a remote image host.

## Adding, renaming or reordering a section

The current scroll order is `home → about → experience → projects → certifications → tools → footer`. The footer is labeled Contact.

1. Keep the `zones` definitions, adjacent depth ranges, unique section IDs and artwork aligned in `layouts/dive/index.tsx`. The navigation links and `useDescent` follow these zones.
2. Update `Routes` in `src/stores/navigation.ts`, `sections` and `navigationText` in `src/portfolio.json`, and redirects in `next.config.js`. The two-part labels drive the logo and browser title.
3. Keep project depth stops aligned with ScrollTrigger and the CSS sticky stage. Check two and five projects, short landscape screens and paused motion. When the stage cannot fit, the project buttons must work without extra scroll distance.

## Styling, state and motion

- Follow adjacent CSS Modules in Dive. Keep shared colors, responsive sizes and the hover timing in `dive.module.css`. Keep Tailwind’s base reset and accessibility utilities.
- Keep theme changes in the Zustand theme store. `app/sideeffect.tsx` applies the theme to `html[data-theme]`.
- Keep secrets and token exchanges server-side. Use only server environment names from `.env.example`. Never print or commit credentials.
- Scope GSAP triggers, observers and event listeners to the component and clean up on unmount. Respect pause and reduced motion. Keep wildlife movement independent of scroll progress.
- Keep the HTML portfolio usable when WebGL is unavailable or artwork fails to load. Test by blocking either hero texture. Keep scenery free of painted wildlife.
