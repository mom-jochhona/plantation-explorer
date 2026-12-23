# Plantation Explorer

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

The primary integration point is the `<plantation-explorer>` custom element. Import the library JavaScript entry point and stylesheet:

```js
import "plantation-explorer";
import "plantation-explorer/style.css";
```

Provide the component markup and configure the element with pit data and optional presentation settings:

```js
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

The `pits` array follows the [plantation data contract](docs/plantation-data-contract.md). The contract describes the pit record, supported fields, photograph conventions, and CSV mapping.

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
