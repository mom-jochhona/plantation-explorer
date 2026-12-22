# Plantation Explorer

A reusable library for building interactive plantation maps, with a demo application that demonstrates the library in use.

**Live demo:** [https://mom-jochhona.github.io/plantation-explorer/](https://mom-jochhona.github.io/plantation-explorer/)

## What it provides

Plantation Explorer provides reusable UI components and utilities for building interactive plantation maps. The library brings together map visualization, plantation pit details, filtering, navigation, and shared styling so that applications can present and explore planting locations.

### Demo application

The demo application uses the library to bring plantation pit locations and their photographs together on an interactive SVG map. It demonstrates how the components can be combined to inspect individual planting locations, explore their details, and document a plantation over time.

### Demo features

- Interactive SVG plantation map with mouse, touchpad, and touchscreen zoom and pan.
- Individually identifiable plantation pits, with visual markers for plant status.
- Pit details and associated photographs in an accessible modal viewer.
- Photograph navigation within a pit, and navigation between pits.
- Filters for plant status, name, type, and purpose.
- Shareable URLs that preserve the selected filters and currently open pit.
- Loading feedback while externally hosted photographs are retrieved.

## Repository structure

The repository separates the reusable component library from the demo application that uses it.

```text
.
├── demo/
│   ├── components/
│   │   ├── footer/
│   │   ├── header/
│   │   └── map/                 # Includes the plantation SVG artwork
│   ├── css/                     # Demo page styles and design tokens
│   ├── data/
│   │   ├── pits.csv             # Authoring source of truth
│   │   ├── enums.js             # Demo statuses, types, and purposes
│   │   └── dataset-assertions.js # Demo dataset integrity checks
│   ├── images/                  # Logos, icons, and other demo assets
│   ├── js/
│   │   ├── app.js               # Application entry point
│   │   ├── config.js            # Photograph URL and marker style configuration
│   │   ├── data.js              # Generated runtime data; do not edit
│   │   ├── filter-panel.js
│   │   └── utils/
│   └── index.html               # Vite application entry point
├── lib/
│   ├── assets/
│   │   └── north-indicator.webp # Map north indicator artwork
│   ├── components/
│   │   ├── filter-data/
│   │   ├── map/
│   │   ├── pit-modal/
│   │   └── zoom-control/
│   ├── utils/
│   ├── data/
│   │   └── schema.js            # Public pit record structure
│   ├── index.js                 # Public library entry point
│   ├── tokens.css
│   ├── utilities.css
│   └── style.css                # Public stylesheet entry point
├── scripts/
│   ├── data/                    # CSV generation and validation
│   ├── assemble-html.mjs        # Expands reusable HTML fragments
│   └── optimize_images.py
├── vite.config.js
├── .github/workflows/
│   └── build-deploy.yml
├── eslint.config.js
├── package.json
└── README.md
```

### Library

The `lib/` directory contains reusable UI components, the structural plantation data contract, and application-independent utilities.

- Components are implemented with native JavaScript and Custom Elements.
- Components use the light DOM rather than Shadow DOM, allowing consumers to style their markup through the shared CSS system.
- Component implementation, styles, and tests are kept together.
- Shared filtering and navigation utilities live outside the component directories.
- `lib/data/schema.js` defines the public plantation pit record structure and is exported from `lib/index.js`. It does not prescribe application-specific status, type, or purpose values.

The library is consumed directly by the demo; it does not have a separate build process. The dependency direction is **demo → library**. Library code should not depend on demo markup, application logic, or page layout.

### Plantation data contract

The reusable map and pit-modal components consume a documented plantation pit model. The contract defines pit fields, statuses, plant types, purposes, photograph naming, runtime-only visibility, and the CSV-to-runtime mapping. See [Plantation data contract](docs/plantation-data-contract.md) before supplying or changing pit data.

### Public configuration API

Consuming applications configure the `<plantation-explorer>` element through its `configure()` method. Plantation data and presentation settings are supplied directly as named options:

```js
plantationExplorer.configure({
  pits,
  pitRenderingSpec: {
    healthy: { fill: "#32b900", stroke: "#17212b" },
    weak: { fill: "#ff0000", stroke: "#17212b" },
  },
  imageBaseUrl: "https://example.com/photos",
  initialZoom: 1,
  searchParams: {
    status: "health",
    name: "plant",
    type: "kind",
    purpose: "use",
    pitId: "pit",
  },
});
```

#### Required input

| Property | Type  | Description                                                                                                          |
| -------- | ----- | -------------------------------------------------------------------------------------------------------------------- |
| `pits`   | array | Required array of plantation pit records following the [plantation data contract](docs/plantation-data-contract.md). |

#### URL search parameters

The library uses URL search parameters for filter selections and the selected pit. Consumers can override the parameter names through `searchParams`:

| Property               | Default   | Description                                                                 |
| ---------------------- | --------- | --------------------------------------------------------------------------- |
| `searchParams.status`  | `status`  | Search parameter for the status filter.                                     |
| `searchParams.name`    | `name`    | Search parameter for the plant-name filter.                                 |
| `searchParams.type`    | `type`    | Search parameter for the type filter.                                       |
| `searchParams.purpose` | `purpose` | Search parameter for the purpose filter and purpose links in the pit modal. |
| `searchParams.pitId`   | `pitId`   | Search parameter identifying the selected pit in the modal.                 |

All values must be non-empty strings and must be unique.

#### Optional presentation settings

All presentation settings are optional. Omitted settings use the component defaults.

| Property                                | Type   | Description                                                                                                                                            |
| --------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pitRenderingSpec`                      | object | Consumer-defined rendering specification for plantation pits. The library does not impose an application-specific status vocabulary or colour palette. |
| `pitRadius`                             | number | Radius of rendered pit markers. Must be greater than zero.                                                                                             |
| `initialZoom`                           | number | Initial map zoom. Must be within the configured zoom limits.                                                                                           |
| `minZoom`                               | number | Minimum permitted zoom. Must be greater than zero and less than `maxZoom`.                                                                             |
| `maxZoom`                               | number | Maximum permitted zoom. Must be greater than `minZoom`.                                                                                                |
| `title`                                 | string | Accessible map title.                                                                                                                                  |
| `description`                           | string | Accessible map description.                                                                                                                            |
| `northIndicator`                        | object | North indicator settings: `label` and `imageSrc`.                                                                                                      |
| `zoomControl`                           | object | Zoom control accessible labels: `groupLabel`, `zoomInLabel`, `zoomOutLabel`, and `resetLabel`.                                                         |
| `imageBaseUrl`                          | string | Base URL used to retrieve pit photographs. Defaults to an empty string.                                                                                |
| `emptyPitLabel`                         | string | Label used when a pit has no plant name. Defaults to `Empty`.                                                                                          |
| `closeLabel`                            | string | Accessible name for the close button. Defaults to `Close`.                                                                                             |
| `previousPitLabel` / `nextPitLabel`     | string | Labels for previous/next pit navigation.                                                                                                               |
| `previousPhotoLabel` / `nextPhotoLabel` | string | Accessible names for previous/next photograph controls.                                                                                                |
| `loadingPhotoMessage`                   | string | Message shown while a photograph loads.                                                                                                                |
| `noPhotosMessage`                       | string | Message shown when a pit has no photographs.                                                                                                           |
| `photoLoadErrorMessage`                 | string | Message shown when a photograph cannot be loaded.                                                                                                      |

The public method accepts application-owned pit data and presentation choices without requiring applications to call internal initialization functions. The options remain flat at the public boundary; the library maps them to the relevant component configuration internally.

#### Map

```js
mapComponent.initialize({
  pits,
  pitRenderingSpec: {
    healthy: { fill: "#32b900", stroke: "#17212b" },
    weak: { fill: "#ff0000", stroke: "#17212b" },
    empty: { fill: "#ffffff", stroke: "#17212b" },
  },
  onPitSelect,
  config: {
    pitRadius: 16,
    initialZoom: 1,
    minZoom: 0.5,
    maxZoom: 10,
    title: "Interactive map",
    description: "An interactive map with selectable markers.",
    northIndicator: {
      label: "North",
      imageSrc: "./images/north-indicator.webp",
    },
    zoomControl: {
      groupLabel: "Map zoom controls",
      zoomInLabel: "Zoom in",
      zoomOutLabel: "Zoom out",
      resetLabel: "Reset zoom",
    },
  },
});
```

`pits` and `onPitSelect` are required. `pitRenderingSpec` is an optional consumer-owned mapping from pit status to SVG `fill` and `stroke` values; the library does not prescribe default status colours. Statuses without a supplied style use the SVG presentation defaults. `pitRadius` must be positive, zoom values must satisfy `0 < minZoom < maxZoom`, and `initialZoom` must be within those limits. Text and image-path settings must be non-empty strings. The pit data shape remains the plantation data contract used by the demo.

#### Pit modal

```js
initPitModal({
  root: document,
  pits,
  resetUrl,
  navigateTo,
  config: {
    imageBaseUrl: "https://example.com/photos",
    emptyPitLabel: "Empty",
    closeLabel: "Close",
    previousPitLabel: "Previous pit",
    nextPitLabel: "Next pit",
    previousPhotoLabel: "Previous photograph",
    nextPhotoLabel: "Next photograph",
    loadingPhotoMessage: "Loading photograph…",
    noPhotosMessage: "No photographs are linked to this pit yet.",
    photoLoadErrorMessage: "This photograph could not be loaded.",
  },
});
```

`root`, `pits`, `resetUrl`, and `navigateTo` are required. `backgroundElements` defaults to the root's direct children other than the modal. `onPitNavigate` and `onClose` are optional. The legacy top-level `imageBaseUrl` argument remains supported; a value in `config` takes precedence.

#### Filter and zoom controls

`filter-data` reads its default label from the `label` attribute. `initialize({ options, onChange, config })` also accepts `config.label` and `config.ariaLabel`; each option must contain string `value` and `label` properties. `onChange` is optional. If no accessible label is supplied, it is derived from the visible label.

`zoom-control.initialize({ onZoomIn, onZoomOut, onReset, config })` accepts the accessible group label and three button labels. The map supplies these through `config.zoomControl`. Standalone defaults are “Map zoom controls”, “Zoom in”, “Zoom out”, and “Reset zoom”.

### Demo application details

The `demo/` directory contains the plantation explorer application.

- `demo/index.html` is the Vite entry point. The Vite configuration expands the reusable HTML fragments in `demo/components/` during development and production builds.
- `demo/components/map/` supplies the plantation SVG artwork used by the map component.
- `demo/js/app.js` coordinates the map, filters, URL state, and pit modal.
- `demo/data/pits.csv` is the source of truth for plantation pit records.
- `lib/data/schema.js` defines the reusable plantation record structure; `demo/data/enums.js` defines the demo application vocabulary.
- `demo/data/dataset-assertions.js` contains demo-specific dataset integrity settings. Marker colours are configured by the demo application in `demo/js/config.js`.
- `demo/js/data.js` is generated from the CSV. Do not edit it directly.
- `demo/js/config.js` contains the base URL used to retrieve photographs.
- `demo/css/` owns demo page layout, responsive styles, and demo-only tokens.

### Build output

Vite creates a deployable demo application in `dist/`. It bundles the demo entry point, styles, imported library modules, and referenced assets. Generated filenames and chunking are managed by Vite. The `dist/` directory is generated and is not committed to the repository.

## Styling approach

The styling system separates shared design values, default presentation, and contextual overrides.

### Design tokens

Shared design tokens live in `lib/tokens.css` and are exposed through `lib/style.css`. They cover values such as colors, typography, spacing, dimensions, radii, and shadows. Demo-only tokens belong in `demo/css/tokens.css`.

### Utility classes

Utility classes are the primary way to express default layout and presentation in component markup. They are concise, composable wrappers over individual styling behaviors.

```html
<div class="flex flex-col gap-2 w-full filters-container">...</div>
```

Here, the utility classes define the default layout, while `filters-container` is a descriptive hook for contextual styling.

### Descriptive classes and responsive overrides

Descriptive classes identify meaningful elements and provide stable hooks for consumer customization, responsive overrides, integration, and scripting. They should not duplicate the default styling already expressed by utilities.

Use traditional CSS for context-dependent behavior, particularly responsive changes and consumer-specific customization. Prefer applying responsive changes to the layout-owning container rather than individual descendants.

```css
@media (min-width: 768px) {
  .filters-container {
    flex-direction: row;
  }
}
```

### Layout ownership

- The parent determines available space and page-level placement.
- A child fills or adapts to the space allocated by its parent.
- Responsive page-layout decisions belong to the demo; reusable library components should not impose page-level layout on consumers.
- Components remain responsible for their own internal arrangement and specialized visual behavior.

## Development

The project supports **Node.js 20.19+ or 22.12+**. The CI workflow currently uses Node.js 26.

Install dependencies:

```bash
npm ci
```

### Run the automated checks

```bash
npm test
```

This runs ESLint, Prettier formatting checks, Node.js unit tests, and Playwright browser tests. It does **not** generate or validate plantation data.

The data generation and validation steps are part of the build workflow instead:

```bash
npm run build
```

The build script runs `npm run data` first (generation, validation, and formatting of `demo/js/data.js`), then runs the Vite production build. Run `npm run data` separately when you want to regenerate and validate the data without building the demo.

### Test strategy

The suite uses two levels of testing:

- **Node.js unit tests** cover pure utilities, calculations, filtering and option generation, URL-state transformations, pit navigation, CSV parsing, data generation and validation, and HTML fragment assembly.
- **Playwright** covers real browser behaviour: application workflows, filter controls and accessibility, SVG rendering and coordinate transforms, map gestures and zoom, modal focus management and keyboard navigation, photographs, and internal links.

Install the Chromium browser once after installing npm dependencies:

```bash
npx playwright install chromium
```

Run either test level independently:

```bash
npm run test:unit
npm run test:e2e
```

Open the Playwright UI when developing browser tests:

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

### Test coverage

```bash
npm run test:coverage
```

Coverage reports are written to `coverage/`.

### Update plantation data

Edit `demo/data/pits.csv` to add or update pit records. Update `demo/data/enums.js` when the demo vocabulary changes, and `lib/data/schema.js` when the shared record structure changes. Update `demo/data/dataset-assertions.js` only when the demo dataset integrity expectations change.

Generate the runtime data module and validate the CSV:

```bash
npm run data
```

This runs the generator, validates the CSV against the library schema and demo enums, and formats `demo/js/data.js`. The generated module is committed because the browser build consumes it directly. Do not edit it by hand.

To validate the CSV without regenerating the runtime module:

```bash
npm run data:validate
```

### Build the demo

```bash
npm run build
```

This generates the deployable application in `dist/` using Vite.

Preview the production build locally:

```bash
npm run preview
```

Vite serves the built application locally (by default at [http://localhost:4173](http://localhost:4173)).

### Live development

```bash
npm run dev
```

Vite serves the demo with hot module replacement (HMR), so source changes appear in the browser without a separate build watcher or static server.

## Photograph workflow

Photographs are hosted externally through ImageKit; they are not stored in the repository. The base URL is configured in `demo/js/config.js`.

The optional optimization script processes JPEG files from `photos-original/` and writes WebP versions to `photos/`, preserving the directory structure. These directories are local working directories, not part of the committed application source.

The script applies EXIF orientation, resizes images to a maximum dimension of 1600 pixels, and converts them to WebP at quality 82. Original files are left untouched.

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

For pull requests targeting `main`, the workflow:

1. Checks out the repository and sets up Node.js 26.
2. Installs dependencies with `npm ci` and the Playwright Chromium browser.
3. Runs `npm test`, including Node.js unit tests and Playwright browser tests.
4. Builds the demo with `npm run build`.

The `refactor/test-suite-review` branch also runs this workflow while the test-suite refactor is in progress.

Pull requests are validated and built, but are not deployed.

When changes are pushed to `main`, the workflow runs the same checks and build, uploads `dist/` as a Pages artifact, and deploys it to GitHub Pages. The workflow can also be started manually.

## Technology

- HTML, CSS, JavaScript (ES modules), and SVG
- Native Custom Elements
- Node.js, npm, and Vite
- Python and Pillow for local photograph optimization
- GitHub Actions and GitHub Pages
- ImageKit for photograph delivery

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

© মোম জোছোনা
