# plantation-explorer | a মোম জোছোনা initiative

<img src="demo/images/plantation-explorer.svg" alt="" width="36" />

A reusable JavaScript library of web components for rendering interactive plantation maps, accompanied by a demo application.

**Live demo:** [Plantation Explorer](https://mom-jochhona.github.io/plantation-explorer/)

## Functionality

- Interactive SVG map with pointer, trackpad, and touch pan/zoom.
- Keyboard-accessible plantation pit markers with configurable status styling.
- Configurable map title, description, north indicator, and zoom controls.
- Reusable filter controls and an accessible pit-details modal in the demo application.
- Photograph navigation, loading/error feedback, photograph dates, and calculated plant age.
- Demo filters for status, species name, type, purpose, and plantation date.
- Shareable URLs that preserve filter selections and the selected pit.

## Library and demo boundary

The library in `lib/` provides `<plantation-explorer>`, `<map-component>`, `<filter-data>`, `<search-autocomplete>`, and `<pit-modal>`, plus the pit data schema and validator. The photo viewer and zoom control are internal child components. It does not fetch data, authenticate users, or know about a particular database or spreadsheet.

The demo in `demo/` owns the page layout, filter panel, URL/navigation behavior, source datasets, CSV adapters, and demo-specific validation. The `<plantation-explorer>` element is a lightweight wrapper around a child `<map-component>`; it does not create the filter panel or pit modal.

## Usage

The package is currently private and is not published to npm. The following illustrates the intended consumer integration using the package entry points once the package is available.

### HTML

Place the map component inside `<plantation-explorer>`. The pit modal is a separate, body-level component.

```html
<body>
  <plantation-explorer
    data-test="plantation-explorer"
    class="relative flex flex-1 min-w-0 min-h-0 overflow-hidden"
  >
    <map-component
      data-test="map-component"
      class="flex-1 min-w-0 min-h-0"
    ></map-component>
  </plantation-explorer>
  <pit-modal data-test="pit-modal"></pit-modal>
</body>
```

A consumer that needs filters can add its own controls, including `<filter-data>` elements, and connect them to its application state. The demo's `<filter-panel>` is not part of the library. `<search-autocomplete>` is available as a separate library component.

### JavaScript

Import the library, prepare normalized pit records, then explicitly initialize the map after the custom elements are connected:

```js
import "plantation-explorer";
import "plantation-explorer/style.css";
import { validatePits } from "plantation-explorer/data";

const pits = [
  {
    id: "R1-1",
    coordinates: { x: 336.65, y: 494.95 },
    photos: ["R1-1_20261123.webp"],
    status: "healthy",
    location: { section: "R1", position: 1 },
    plantationDate: "20240909",
    type: "Big Tree",
    purposes: ["Biodiversity"],
    name: {
      common: "Cluster Fig",
      scientific: "Ficus racemosa",
    },
  },
];

const errors = validatePits(pits);
if (errors.length) throw new Error(errors.join("\\n"));

const explorer = document.querySelector("plantation-explorer");

explorer.initialize({
  pits,
  pitRenderingSpec: {
    healthy: { fill: "#32b900", stroke: "#17212b" },
  },
  onPitSelect: (index) => {
    // The application decides what selecting a pit should do.
    console.log(pits[index]);
  },
});
```

The example initializes the map through `<plantation-explorer>`, which delegates to its direct child `<map-component>`. For lower-level control, initialize `<map-component>` directly. The map requires an `onPitSelect` callback. Map options, including optional map configuration, are documented in the source exports and developer guide.

The pit modal and filters are separate concerns. If your application uses `<pit-modal>`, initialize it separately and provide its required callbacks and background elements. The demo's orchestration in `demo/js/app.js` is an example of application-owned integration, not a library API.

### Data contract

Pass an array of normalized pit records. See the [plantation data contract](docs/plantation-data-contract.md) for required fields, validation rules, photo conventions, and the distinction between persisted data and runtime visibility.

## Development

See the [developer guide](docs/developer-guide.md) for setup, repository boundaries, test organization, data generation, photograph preparation, and deployment.

## Technology

- HTML, CSS, JavaScript (ES modules), SVG, and native Custom Elements
- Node.js, npm, Vite, Vitest, and Playwright
- Python and Pillow for optional local photograph optimization
- GitHub Actions and GitHub Pages
- ImageKit for demo photograph delivery

## License

This project is licensed under the MIT License. See [LICENSE](https://github.com/mom-jochhona/plantation-explorer/blob/main/LICENSE) for details.

---

© মোম জোছোনা
