# Third-party notices

PIXELVERSE bundles the following third-party open-source packages in its production build. Each package is used under its own licence; the copyright and licence text of each package is available in its repository and in `node_modules/<package>/LICENSE` after `npm ci`.

## Runtime dependencies (bundled)

| Package | Version | Licence | Copyright |
|---|---|---|---|
| [next](https://github.com/vercel/next.js) | 16.5.3 | MIT | Vercel, Inc. |
| [react](https://github.com/facebook/react) | 19.3.1 | MIT | Meta Platforms, Inc. and affiliates |
| [react-dom](https://github.com/facebook/react) | 19.3.1 | MIT | Meta Platforms, Inc. and affiliates |
| [three](https://github.com/mrdoob/three.js) | 0.187.0 | MIT | three.js authors (mrdoob) |
| [@react-three/fiber](https://github.com/pmndrs/react-three-fiber) | 9.8.2 | MIT | Paul Henschel |
| [@react-three/postprocessing](https://github.com/pmndrs/react-postprocessing) | 3.2.2 | MIT | Paul Henschel and contributors |
| [postprocessing](https://github.com/pmndrs/postprocessing) | 6.39.6 | Zlib | Raoul van Rüschen |
| [zustand](https://github.com/pmndrs/zustand) | 5.1.1 | MIT | Paul Henschel |

`gsap` is listed in `package.json` but is not imported anywhere in the application and is not bundled; it is removed in the dependency cleanup PR. `@react-three/drei` is likewise unused and removed there.

## Fonts (self-hosted)

The fonts under `public/fonts/` are licensed under the **SIL Open Font License 1.1**; the licence texts are in `public/fonts/licenses/`:

| Font | Licence file |
|---|---|
| Pixelify Sans | `public/fonts/licenses/OFL-pixelifysans.txt` |
| Alegreya (roman + italic) | `public/fonts/licenses/OFL-alegreya.txt` |
| Inter | `public/fonts/licenses/OFL-inter.txt` |
| JetBrains Mono | `public/fonts/licenses/OFL-jetbrainsmono.txt` |

## Development-only tools (not bundled)

TypeScript, Vitest, Playwright, axe-core, ESLint, eslint-config-next, Prettier, tsx, pngjs and `@types/*` are development dependencies only and are not part of the shipped site. They keep their own licences (MIT, Apache-2.0, BSD-3-Clause, MPL-2.0 as declared in each package).

## Project licence

The PIXELVERSE source code is MIT-licensed (see `LICENSE`); the original art, renders and written content are CC BY-NC-SA 4.0 (see `LICENSE-CONTENT`).
