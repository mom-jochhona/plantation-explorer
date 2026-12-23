# plantation-explorer | a মোম জোছোনা initiative

<img src="demo/images/plantation-explorer.svg" alt="" width="36" />

A reusable JavaScript library for building interactive plantation maps, accompanied by a demo application.

**Live demo:** [Plantation Explorer](https://mom-jochhona.github.io/plantation-explorer/)

## Functionality

- Interactive SVG map with mouse, trackpad, and touchscreen zoom and pan.
- Individually identifiable plantation pits with configurable status-based marker styling.
- Pit details and associated photographs in an accessible modal.
- Photograph navigation within a pit and navigation between pits.
- Filters for plant status, name, type, and purpose.
- Shareable URLs that preserve selected filters and the currently open pit.
- Loading feedback while externally hosted photographs are retrieved.

## Usage

The primary integration point is the `<plantation-explorer>` custom element. The custom element creates its own filters and pit modal. Provide the map component and its SVG content as a child, then configure the element from your application entry point.

### HTML integration

The page markup only needs to load your application module and provide the map component inside `<plantation-explorer>`. The explorer creates its internal UI automatically. Refer to [`demo/index.html`](demo/index.html) for the complete page markup.

```html
<head>
  <script type="module" src="./app.js"></script>
</head>
<body>
  <plantation-explorer>
    <map-component>
      <!-- Your plantation-map.svg -->
    </map-component>
  </plantation-explorer>
</body>
```

### JavaScript integration

In `app.js`, import the library and stylesheet, then configure the `<plantation-explorer>` element:

```js
import "plantation-explorer";
import "plantation-explorer/style.css";

// Import or otherwise prepare your source-independent pit records.
import { pits } from "./data.js";

document.querySelector("plantation-explorer").configure({
  pits,
  pitRenderingSpec: {
    healthy: { fill: "#32b900", stroke: "#17212b" },
    weak: { fill: "#ff0000", stroke: "#17212b" },
    empty: { fill: "#ffffff", stroke: "#17212b" },
  },
  imageBaseUrl: "https://example.com/photos",
});
```

The `pits` array follows the [plantation data contract](docs/plantation-data-contract.md). The contract defines the source-independent pit record, supported fields, and photograph conventions. Prepare data from any source in that shape before passing it to the component.

The package is currently private and is not yet published to npm. The import paths above describe the package entry points; until publication, use the repository's local development setup.

## Contributing

Development setup, code conventions, repository structure, tests, and data workflows are documented in the [developer guide](docs/developer-guide.md).

## Technology

- HTML, CSS, JavaScript (ES modules), and SVG
- Native Custom Elements
- Node.js, npm, and Vite
- Python and Pillow for local photograph optimization
- GitHub Actions and GitHub Pages
- ImageKit for photograph delivery

## License

This project is licensed under the MIT License. See [LICENSE](https://github.com/mom-jochhona/plantation-explorer/blob/main/LICENSE) for details.

---

© মোম জোছোনা
