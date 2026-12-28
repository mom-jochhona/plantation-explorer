# Developer guide

This document describes how to set up the project, work with its code, run checks, and update the demo data.

## Contents

- [Getting started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Get the source](#get-the-source)
  - [Install dependencies](#install-dependencies)
  - [Start the development server](#start-the-development-server)
- [Repository structure](#repository-structure)
  - [Library and demo boundaries](#library-and-demo-boundaries)
  - [Public entry points](#public-entry-points)
- [Code conventions](#code-conventions)
  - [CSS](#css)
  - [JavaScript and components](#javascript-and-components)
- [Navigation utility](navigation-utility.md)
- [Tests and checks](#tests-and-checks)
- [Plantation data workflow](#plantation-data-workflow)
  - [CSV-to-runtime-data generation](#csv-to-runtime-data-generation)
  - [Validation commands](#validation-commands)
- [Photograph workflow](#photograph-workflow)
- [Continuous integration and deployment](#continuous-integration-and-deployment)

## Getting started

### Prerequisites

For normal development, install:

- **Git** — to clone the repository and manage branches.
- **Node.js 20.19+ or 22.12+** — the supported versions are declared in `package.json`.
- **npm** — included with the Node.js installation.

Python 3 and Pillow are optional. They are only needed for the local photograph-optimization workflow described below.

### Get the source

If you plan to contribute changes, fork this repository on GitHub first. Then clone your fork:

```bash
git clone https://github.com/<your-github-username>/plantation-explorer.git
cd plantation-explorer
git remote add upstream https://github.com/mom-jochhona/plantation-explorer.git
```

Replace `<your-github-username>` with your GitHub username. The `origin` remote points to your fork; `upstream` points to the original repository.

If you only want to explore or run the project locally, you can clone the original repository directly instead:

```bash
git clone https://github.com/mom-jochhona/plantation-explorer.git
cd plantation-explorer
```

### Install dependencies

From the repository root, install the exact dependencies recorded in the lockfile:

```bash
npm ci
```

Install the Playwright Chromium browser used by the end-to-end tests:

```bash
npx playwright install chromium
```

### Start the development server

```bash
npm run dev
```

Vite starts the demo development server with hot module replacement. Open the local URL printed in the terminal.

Build and preview the production version with:

```bash
npm run build
npm run preview
```

The production build is written to `dist/`; preview serves it locally (by default at [http://localhost:4173](http://localhost:4173)).

## Repository structure

The repository keeps the reusable library, demo application, data tooling, and tests separate.

```text
.
├── demo/
│   ├── assets/                  # Plantation SVG artwork
│   ├── css/                     # Demo page styles and demo-only tokens
│   ├── data/
│   │   ├── pits.csv             # Editable source of plantation pit records
│   │   ├── observations.csv      # Editable source of historical observations
│   │   └── dataset-assertions.js
│   ├── images/                  # Logos and favicon assets
│   ├── js/
│   │   ├── app.js               # Demo application entry point
│   │   ├── config.js            # Photograph URL and marker styles
│   │   ├── pits.js              # Generated pit records; do not edit
│   │   └── observations.js      # Generated observations; do not edit
│   └── index.html               # Vite application entry point
├── docs/
│   ├── developer-guide.md
│   ├── navigation-utility.md
│   └── plantation-data-contract.md
├── lib/
│   ├── assets/                  # Library-owned assets
│   ├── components/              # Reusable Custom Elements
│   ├── constants/
│   ├── data/                    # Public pit schema and validation
│   ├── styles/                  # Baseline library control styles
│   ├── utils/
│   ├── index.js                 # Public JavaScript entry point
│   └── style.css                # Public stylesheet entry point
├── scripts/
│   ├── data/                    # CSV reading, generation, and validation
│   └── optimize_images.py       # Optional local photograph optimization
├── tests/
│   ├── e2e/                     # Playwright browser tests
│   └── integration/             # Component lifecycle tests
├── .github/workflows/
│   └── build-deploy.yml
├── package.json
├── playwright.config.js
├── vite.config.js
└── README.md
```

### Library and demo boundaries

- `lib/` contains reusable components, the plantation data schema, and application-independent utilities.
- Components are native Custom Elements and use the light DOM, so consumers can style their markup.
- Component-specific implementation and styles live together.
- The library must not depend on demo markup, demo data, or page-level layout.
- The demo consumes the library; the dependency direction is **demo → library**.
- The consuming page determines available space and page-level placement. The library owns its components' internal arrangement and behaviour.

### Public entry points

The package entry points are declared in `package.json`:

- `lib/index.js` registers the custom elements and exports the `PlantationExplorer` element, lower-level component APIs, the pit schema, and `validatePits`.
- `lib/data/index.js` is exposed as the `./data` subpath.
- `lib/style.css` is exposed as `./style.css` and includes library tokens, utilities, baseline control styles, and component styles.

The demo stylesheet imports the library stylesheet and then adds demo-specific tokens and page styles. Library components must render correctly without the demo stylesheets.

The demo's browser-history and internal-link handling lives in `demo/js/utils/navigation/`. It is application-agnostic and documented separately in the [navigation utility guide](navigation-utility.md). Keep route interpretation and application-specific history state in the demo, not in the utility.

## Code conventions

### CSS

- Utility classes are wrappers over individual CSS properties and shared values. Avoid component CSS declarations that merely duplicate utility declarations.
- Retain descriptive component/container classes (for example, `.map-container` or `.filters-container`) as stable hooks for contextual styling and consumer overrides.
- Use the `--pe-*` namespace for public library customization tokens and `--demo-*` for demo-only tokens.
- Keep internal sizing and typography scales as implementation details rather than expanding the public customization API without a clear need.
- Use traditional CSS media queries for responsive changes; do not introduce responsive utility prefixes.
- Prefer applying responsive changes to the layout-owning container rather than individual descendants.

### JavaScript and components

- Keep the library independent of the demo application.
- Treat `lib/index.js`, the package exports, and `lib/style.css` as public entry points. Changes to them should be deliberate and reflected in documentation.
- Keep data structure validation in the shared library schema; keep demo-specific dataset rules in the demo.
- When changing the data contract, update the schema, CSV reader/generator where applicable, consumers, tests, and [the data contract document](plantation-data-contract.md).

## Tests and checks

Run the complete automated check suite:

```bash
npm test
```

This runs ESLint, Prettier formatting checks, Node.js unit tests, and Playwright browser tests. It does **not** generate or validate plantation data.

Run either test level independently:

```bash
npm run test:unit
npm run test:e2e
```

Open the Playwright UI while developing browser tests:

```bash
npm run test:e2e:ui
```

Run individual checks when needed:

```bash
npm run lint
npm run format:check
```

Format supported source files:

```bash
npm run format
```

Generate the unit-test coverage report:

```bash
npm run test:coverage
```

Coverage reports are written to `coverage/`.

## Plantation data workflow

The demo's editable source datasets are `demo/data/pits.csv` and `demo/data/observations.csv`. The browser application does not consume these files directly. A build-time data pipeline parses and validates both files, then writes separate JavaScript modules that the demo imports.

### CSV-to-runtime-data generation

The generation path is:

```text
demo/data/pits.csv ───────────────┐
                                  ├─ readers and CSV parsers
demo/data/observations.csv ───────┘
                                  ▼
                         scripts/data/generate-data.mjs
                                  │ validates both datasets
                                  ▼
                 demo/js/pits.js + demo/js/observations.js
                                  │ imported by
                                  ▼
                           demo/js/app.js
```

The responsibilities are separated:

1. **Read** — `readPitsCsv()` and `readObservationsCsv()` read their respective source files.
2. **Parse and normalize** — `parsePitsCsv()` maps the dotted pit CSV columns into the shared pit record. `parseObservationsCsv()` preserves the `plantId`, `date`, `type`, and `note` fields.
3. **Validate before writing** — the generator applies the shared pit validator, demo-specific pit rules and dataset assertions, and the observation type vocabulary. If validation fails, generation stops before writing either output.
4. **Generate** — valid records are serialized as named exports in `demo/js/pits.js` and `demo/js/observations.js`.
5. **Pass through** — `demo/js/app.js` imports both arrays and passes them to `<plantation-explorer>` through `configure()`. The library retains the observations array in its resolved configuration but does not consume it yet.

The shared [plantation data contract](plantation-data-contract.md) defines the normalized pit object independently of the source format. The CSV parsers are demo-specific adapters; they are not part of the library's public data API. The observation type vocabulary is demo-specific and is maintained in `scripts/data/observation-types.js`.

### Validation commands

Run the full data generation and validation sequence after editing `demo/data/pits.csv`:

```bash
npm run data
```

The command runs `data:generate`, then `data:validate`, then formats `demo/js/pits.js` and `demo/js/observations.js`. The generator itself validates the normalized records before writing; the subsequent validation command independently rereads and validates the source dataset. The generated modules are committed because the browser build consumes them directly. Do not edit them by hand.

Validate the source dataset without generating or formatting the runtime module:

```bash
npm run data:validate
```

The data generation step can also be run on its own with `npm run data:generate`, but the normal workflow is `npm run data` so the generated output and validation remain in sync.

When changing the shared pit record, update `lib/data/schema.js`, affected data-source adapters, consumers, tests, and the data contract together. Update `demo/data/dataset-assertions.js` when demo-specific dataset integrity expectations change.

## Photograph workflow

Photographs are hosted externally through ImageKit; they are not stored in the repository. The base URL is configured in `demo/js/config.js`.

The optional optimization script processes JPEG files from `photos-original/` and writes WebP versions to `photos/`, preserving the directory structure. These are local working directories, not committed application source. The script applies EXIF orientation, resizes images to a maximum dimension of 1600 pixels, and converts them to WebP at quality 82. Original files are left untouched.

Install the Python dependency:

```bash
python3 -m pip install Pillow
```

Run the script from the `scripts/` directory:

```bash
cd scripts
python3 optimize_images.py
```

The script prepares optimized local files; it does not upload them to ImageKit.

## Continuous integration and deployment

GitHub Actions is configured in `.github/workflows/build-deploy.yml`.

For pull requests targeting `main`, the workflow installs Node.js 26 and Playwright Chromium, runs `npm test`, and builds the demo with `npm run build`. Pull requests are validated and built, but are not deployed.

When changes are pushed to `main`, the workflow runs the same checks and build, uploads `dist/` as a Pages artifact, and deploys it to GitHub Pages. The workflow can also be started manually.
