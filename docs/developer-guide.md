# Developer guide

This guide covers local setup, repository boundaries, component conventions, tests, demo data generation, photograph preparation, and deployment.

## Getting started

### Prerequisites

- Git.
- Node.js `^20.19.0 || >=22.12.0` (as declared in `package.json`).
- npm.
- Python 3 and Pillow only if you need the optional photograph optimization script.

### Clone and install

For contributions, fork the repository and clone your fork:

```bash
git clone https://github.com/<your-github-username>/plantation-explorer.git
cd plantation-explorer
git remote add upstream https://github.com/mom-jochhona/plantation-explorer.git
npm ci
```

To work directly from the upstream repository, clone its URL instead and omit the `upstream` remote step.

Install Chromium for Playwright:

```bash
npx playwright install chromium
```

### Run the demo

```bash
npm run dev
```

Vite prints the local development URL. Build and preview the production output with:

```bash
npm run build
npm run preview
```

The build runs the demo data generation and validation pipeline before creating `dist/`.

## Repository structure

The main areas are:

```text
.
├── demo/
│   ├── assets/                  # Plantation SVG artwork
│   ├── css/                     # Demo page and layout styles
│   ├── data/
│   │   ├── dataset-assertions.js # Shared dataset counts for validation and E2E tests
│   │   ├── observations.csv     # Editable observation source data
│   │   └── pits.csv             # Editable pit source data
│   ├── images/                  # Demo logos and favicon
│   └── js/
│       ├── app.js               # Demo App class and lifecycle
│       ├── components/
│       │   └── filter-panel/    # Demo-owned filter panel component and styles
│       ├── constants/           # Demo URL parameter names
│       ├── config.js            # Demo image URL and marker styles
│       ├── main.js              # Demo entry point
│       ├── pits.js              # Generated pit records; do not edit
│       ├── observations.js      # Generated observations; do not edit
│       └── utils/               # Demo data filtering and navigation
├── docs/
│   ├── developer-guide.md
│   ├── navigation-utility.md
│   ├── plantation-data-contract.md
│   └── strings.md
├── lib/
│   ├── components/
│   │   ├── filter-data/
│   │   ├── map/
│   │   ├── photo-viewer/
│   │   ├── pit-modal/
│   │   ├── plantation-explorer/
│   │   └── zoom-control/
│   ├── data/                    # Public pit schema and validator
│   ├── styles/
│   ├── utils/
│   ├── index.js                 # Public JavaScript entry point
│   └── style.css                # Public stylesheet entry point
├── scripts/
│   ├── data/                    # CSV parsing, generation, and validation
│   └── optimize_images.py       # Optional local photograph optimization
├── tests/
│   ├── components/
│   │   ├── demo/                # Demo component tests
│   │   └── lib/                 # Library component tests
│   ├── e2e/
│   │   └── demo.spec.js         # Browser-level demo workflows
│   └── unit/
│       ├── demo/
│       ├── lib/
│       └── scripts/
├── .github/workflows/           # CI and GitHub Pages deployment
├── package.json
├── playwright.config.js
├── vitest.config.js
└── vite.config.js
```

## Architecture and ownership

### Reusable library (`lib/`)

The library provides native Custom Elements and shared data validation. Its public entry points are:

- `plantation-explorer` — a wrapper that delegates initialization and pit updates to its direct child `map-component`.
- `map-component` — renders the supplied SVG and pit markers; handles map interaction and zoom.
- `filter-data` — a reusable single-select filter control.
- `search-autocomplete` — an accessible searchable option list.
- `pit-modal` — displays pit details and hosts the photo viewer.
- `plantation-explorer/data` — exports the canonical `schema` and `validatePits()`.
- `plantation-explorer/style.css` — library component and baseline styles.

The photo viewer and zoom control are internal child components of `pit-modal` and `map-component`, respectively.

The package exports are declared in `package.json`. The package is currently private and is not published to npm.

The library does not fetch or persist consumer data, perform authentication, or implement a consumer's routing. Keep source adapters and application workflows outside `lib/`.

### Demo application (`demo/`)

The demo owns the page layout, filter panel, source CSV files, CSV-to-runtime adapters, demo-specific validation, URL parameters, browser history, and application orchestration. Its dependency direction is **demo → library**.

The `<plantation-explorer>` wrapper does not create a filter panel or pit modal. The demo places its `<pit-modal>` at body level, outside the explorer wrapper, and initializes it separately. See `demo/js/app.js` for the complete application integration.

### Component lifecycle

Each Custom Element mounts its own internal structure from `connectedCallback()`. Parent components must not call a child component's `mount()` method. Components that need consumer data or callbacks require explicit `initialize(...)` calls after insertion into the document. Do not rely on connection alone to initialize application-specific behavior. After an explicit `destroy()`, reconnect the component before initializing it again.

Initialization is atomic. Validate parameters before changing runtime state, then reset any previous runtime state before applying the new parameters. If any setup operation fails, the component must release everything it acquired, reset its runtime state again, and rethrow the original error. A failed initialization must leave the component uninitialized but mounted, so the consumer can retry without mounting it again. Invalid parameters rejected during validation must not disturb an existing successful initialization.

A wrapper component owns the lifecycle of the child components it initializes. If its own setup or a child initialization fails, it must reset its own runtime state and roll back every child that initialized successfully, in reverse initialization order. A child is responsible for rolling back its own partial initialization before propagating an error. This applies recursively through the component tree and to the demo `App`.

Use a runtime-reset method to release initialized resources while preserving mounted element references, so a failed initialization can be retried. The public `destroy()` method should perform full teardown, including destroying owned children and clearing mounted references. Attach listeners with an `AbortController`. Keep component behavior and state inside the component; application code should provide data and callbacks rather than reaching into component internals.

Use `[data-test]` hooks in tests. Keep the library independent of demo selectors, markup, and styles.

## Code conventions

### CSS

- Use `--pe-*` for library customization tokens and `--demo-*` for demo-only tokens.
- Keep page layout and site branding in demo styles.
- Components should work without demo stylesheets.
- Prefer responsive changes on the layout-owning container.
- Avoid introducing utility-class variants or public customization tokens without a concrete need.

### JavaScript and data

- Keep the shared record structure in `lib/data/schema.js`.
- Keep source-specific parsing and demo-only business rules in `scripts/data/` and `demo/data/`.
- When changing the pit contract, update the schema, adapters, consumers, tests, and [data contract documentation](plantation-data-contract.md).
- Do not hand-edit generated files `demo/js/pits.js` or `demo/js/observations.js`.
- Keep navigation generic: the utility manages eligible internal-link clicks and History API operations; the application interprets URLs and application-specific history state. See [navigation utility](navigation-utility.md).
- Keep user-facing text in the library or demo string module according to ownership. See [strings](strings.md) for conventions and dynamic string composition.

## Tests and checks

Tests are organized by the level of behavior they verify:

- `tests/unit/` contains focused tests for utility functions and other logic that can be tested independently.
- `tests/components/` contains component tests for Custom Element behavior, including lifecycle, accessibility, and interactions owned by each component.
- `tests/e2e/` contains Playwright tests for critical user workflows in the running demo. The demo's browser-level coverage is consolidated in `tests/e2e/demo.spec.js`.

Keep each test at the narrowest level that can verify the behavior reliably. Use unit tests for isolated logic, component tests for a component's own behavior, and E2E tests when behavior crosses application components or depends on the browser.

### End-to-end test scope

The demo E2E suite verifies observable browser behavior rather than component implementation details. It covers:

- Initial demo state and URL-driven filter and pit selection.
- Filter interactions, dependent options, result counts, and visible map markers.
- Map zoom controls and accessible pit-marker activation.
- Pit modal opening, closing, focus restoration, and navigation between visible pits.
- Photograph loading, metadata, and photograph navigation.
- Browser-history behavior and synchronization between visible UI and accessibility semantics.
- Map attribution.

Keep E2E tests black-box:

- Locate elements through their `data-test` attributes or user-facing roles and accessible names.
- Interact through Playwright's browser APIs and assert user-visible outcomes.
- Do not inspect component properties or internal state, call component methods through `page.evaluate()`, or mock component methods.
- Avoid assertions about internal component composition or lifecycle delegation.

Use component tests for detailed keyboard, ARIA, and screen-reader-related behavior. Use E2E tests to verify that the demo's rendered interface and accessibility tree remain synchronized across application workflows.

Expected dataset-wide counts belong in `demo/data/dataset-assertions.js`. Import those assertions into E2E tests instead of duplicating the total pit count or other shared dataset counts. For filtered results, assert the relevant shared count where one is defined, or derive consistency from the visible markers and displayed result count.

### Run tests

Run the complete suite:

```bash
npm test
```

The script runs, in order:

1. ESLint.
2. Prettier formatting check.
3. Node.js unit tests (`node --test`).
4. Vitest component tests.
5. Playwright end-to-end tests.

Run an individual test level:

```bash
npm run test:unit
npm run test:component
npm run test:e2e
```

Run the Playwright UI:

```bash
npm run test:e2e:ui
```

Run lint and formatting checks independently:

```bash
npm run lint
npm run format:check
```

Format supported files with:

```bash
npm run format
```

Generate unit-test coverage with:

```bash
npm run test:unit:coverage
```

The `test:coverage` script is an alias for the unit coverage command. Coverage output is written to `coverage/`.

## Demo data workflow

The editable source files are:

- `demo/data/pits.csv`
- `demo/data/observations.csv`

The browser app imports generated JavaScript modules rather than reading CSV files. The pipeline reads and parses the CSVs, normalizes pit rows to the shared pit record, validates both datasets, and writes:

- `demo/js/pits.js`
- `demo/js/observations.js`

The generated modules are committed and must not be edited manually.

### Generate and validate

After editing either CSV, run:

```bash
npm run data
```

This runs `data:generate`, then `data:validate`, and formats the generated modules.

Other commands:

```bash
npm run data:generate
npm run data:validate
```

The generator validates both datasets before writing outputs. The validation command independently rereads the source CSV files and checks them again.

### Data responsibilities

- `scripts/data/parse-pits-csv.js` maps the demo's dotted CSV columns to the canonical nested pit record.
- `scripts/data/parse-observations-csv.js` parses observation rows.
- `lib/data/schema.js` and `lib/data/validate-pits.js` define and validate the shared pit structure.
- `scripts/data/validate-data.mjs` adds demo-specific pit rules, fixed dataset assertions, and observation validation.
- `scripts/data/observation-types.js` defines the demo observation type vocabulary.
- `demo/js/main.js` imports generated records and initializes the demo `App`.

The library's public pit validator checks record structure, field types, required fields, nested properties, and duplicate/missing IDs. It does not enforce the demo's status vocabulary, fixed record counts, plant types, purposes, or observation rules.

## Photograph workflow

The demo serves photographs from ImageKit. Its base URL is configured in `demo/js/config.js`. Pit records contain filenames or relative paths in `photos`, not complete URLs.

The optional optimizer reads JPEGs from `photos-original/` and writes WebP files to `photos/`, preserving subdirectories. These are local working directories and are not application source committed to the repository. It applies EXIF orientation, resizes to a maximum dimension of 1600 pixels, and saves WebP at quality 82 without modifying originals.

Install Pillow:

```bash
python3 -m pip install Pillow
```

Run the script from `scripts/`:

```bash
cd scripts
python3 optimize_images.py
```

The script prepares local optimized files; it does not upload them to ImageKit.

The demo currently expects photo filenames in the form `<pit-id>_<YYYYMMDD>.<extension>`, for example `R1-1_20261123.webp`. The photo viewer uses the date segment for the displayed photograph date and plant-age calculation. See the [data contract](plantation-data-contract.md).

## Continuous integration and deployment

The workflow is `.github/workflows/build-deploy.yml`.

- Pull requests targeting `main` run dependency installation, Playwright Chromium installation, `npm test`, and `npm run build`. They do not deploy.
- Pushes to `main` run the same checks and build, then deploy the generated `dist/` artifact to GitHub Pages.
- The workflow can also be triggered manually.

The workflow currently uses Node.js 26 in CI. Local development should use a Node.js version supported by the `engines` field in `package.json`.
