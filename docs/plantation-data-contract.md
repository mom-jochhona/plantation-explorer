# Plantation data contract

This document defines the runtime pit object consumed by the reusable map and pit-modal components, and explains how the demo's CSV source is converted into that object.

The plantation model is intentional: consumers supply plantation pits using this shape. It is not a generic map-marker API.

## Sources of truth

- `demo/data/pits.csv` is the demo's editable authoring source.
- `lib/data/schema.js` defines the public pit record fields and structural validation rules.
- `demo/data/enums.js` defines the demo application status, plant-type, and purpose values.
- `scripts/data/parse-pits-csv.js` parses and normalizes the demo's CSV records.
- `demo/js/data.js` is generated output. Do not edit it directly.

The schema defines only the shared record structure. Status, type, and purpose values belong to each consuming application; the values documented here describe this demo. The demo owns its dataset-specific assertions under `demo/data/` and its marker colours in `demo/js/config.js`.

## Pit record

A pit is a single planting location. The map and modal receive an array of pit records.

```js
const pit = {
  id: "R1-1",
  coordinates: {
    x: 336.65,
    y: 494.95,
  },
  photos: ["R1-1_20261123.webp"],
  status: "healthy",
  location: {
    section: "R1",
    position: 1,
  },
  plantationDate: "20240909",
  observation: {},
  type: "Big Tree",
  purposes: ["Biodiversity"],
  name: {
    common: "Cluster Fig",
    scientific: "Ficus racemosa",
  },
  // Optional:
  remark: {
    title: "Action Required",
    titleColor: "#ff0000",
    text: "This plant needs attention.",
  },
  overrides: {
    fill: "#ffb000",
    stroke: "#17212b",
  },
};
```

### Field reference

| Field               | Type                      | Requirement                                                                   | Meaning and use                                                                                                                                               |
| ------------------- | ------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                | string                    | Required; unique within the collection                                        | Stable pit identifier. Used in marker labels, modal details, URLs, and photograph naming.                                                                     |
| `coordinates`       | object                    | Required                                                                      | Position in the plantation SVG's coordinate system, not latitude/longitude.                                                                                   |
| `coordinates.x`     | finite number             | Required                                                                      | Horizontal SVG coordinate.                                                                                                                                    |
| `coordinates.y`     | finite number             | Required                                                                      | Vertical SVG coordinate.                                                                                                                                      |
| `status`            | string                    | Required                                                                      | Plant/pit status. Drives the marker's base style and is used by the status filter.                                                                            |
| `location`          | object                    | Required                                                                      | Human-readable plantation location.                                                                                                                           |
| `location.section`  | string                    | Required                                                                      | Section or row label, such as `R1` or `AVENUE`.                                                                                                               |
| `location.position` | integer                   | Required                                                                      | Position within the section. Displayed with the section in the modal.                                                                                         |
| `photos`            | string array              | Required; may be empty                                                        | Photograph filenames/relative paths, in display order. The modal uses them to build image URLs.                                                               |
| `plantationDate`    | string                    | Required by the current schema; may be empty                                  | Planting date in `YYYYMMDD` form. Used with the date encoded in a photo filename to calculate plant age.                                                      |
| `name`              | object                    | Optional in the shared schema; the demo requires it except for `empty` status | Plant identity.                                                                                                                                               |
| `name.common`       | string                    | Required when `name` is present                                               | Common/display name; used by map labels, name filtering, and modal/photo alternative text.                                                                    |
| `name.scientific`   | string                    | Required when `name` is present                                               | Scientific name.                                                                                                                                              |
| `type`              | string                    | Required                                                                      | Plant growth/form category; used by the type filter.                                                                                                          |
| `purposes`          | string array              | Required; may be empty                                                        | One or more planting purposes; used by the purpose filter and shown as links in the modal.                                                                    |
| `observation`       | object with string values | Required                                                                      | Reserved observation metadata. The current schema validates each value as a string but does not define named observation keys or render this field in the UI. |
| `remark`            | object                    | Optional                                                                      | Optional action/attention panel in the modal. If present, all three properties below are required.                                                            |
| `remark.title`      | string                    | Required when `remark` is present                                             | Panel heading.                                                                                                                                                |
| `remark.titleColor` | string                    | Required when `remark` is present                                             | Intended title colour. The current modal does not yet apply this value to styling.                                                                            |
| `remark.text`       | string                    | Required when `remark` is present                                             | Panel content.                                                                                                                                                |
| `overrides`         | object                    | Optional; must not be empty                                                   | Legacy per-pit marker style data. Retained in the current schema but ignored by map rendering.                                                                                                                               |
| `overrides.fill`    | string                    | Optional                                                                      | Legacy fill value; does not affect the rendered marker.                                                                                                           |
| `overrides.stroke`  | string                    | Optional                                                                      | Legacy stroke value; does not affect the rendered marker.                                                                                                       |

The structural validator rejects unknown pit fields and unknown nested properties in `coordinates`, `location`, `name`, `remark`, and `overrides`. Treat additions or renames as schema changes: update the schema, CSV reader/generator where applicable, consumers, tests, and this document together.

## Allowed values

### Status

Defined by `PIT_STATUSES` in `demo/data/enums.js`:

| Value     | Meaning                                      |
| --------- | -------------------------------------------- |
| `healthy` | Healthy plant.                               |
| `weak`    | Plant requiring attention.                   |
| `empty`   | Planting location currently without a plant. |

Applications may pass an optional `statusStyles` object to map initialization to define SVG `fill` and `stroke` values for the statuses they use. The library does not provide default status colours; statuses without a supplied style use the SVG presentation defaults. Per-pit `overrides` values are retained in the current data contract for compatibility but are ignored by map rendering.

An `empty` pit must not have a `name` property. The demo validator requires `type`, `purposes`, `plantationDate`, and `observation` for empty pits; it uses `Unknown`, an empty array, an empty string, and an empty object respectively when there is no applicable value. The reusable library schema does not impose this status-dependent rule.

### Plant types

Defined by `PLANT_TYPES` in `demo/data/enums.js`:

- `Big Tree`
- `Medium Tree`
- `Small Tree`
- `Shrub`
- `Herb`
- `Ground Cover`
- `Climber`
- `Root Layer`
- `Tall Grass`
- `Palm`
- `Unknown`

### Purposes

Defined by `PLANT_PURPOSES` in `demo/data/enums.js`:

- `Flower (Showy)`
- `Flower (Fragrant)`
- `Flower (Edible)`
- `Sacred`
- `Fruit`
- `Aromatic`
- `Timber`
- `Biomass`
- `Natural Cleaning`
- `Biodiversity`
- `Medicinal`

These are demo-specific, exact, case-sensitive values. Other applications may supply their own strings; the library treats them as data and does not validate them against this list.

## Photograph contract

- `photos` contains filenames or relative paths, not full URLs.
- The modal joins each value to the configured `imageBaseUrl`.
- The demo's current filename convention is `<pit-id>_<YYYYMMDD>.<extension>`, for example `R1-1_20261123.webp`.
- The modal extracts the date from the filename's second underscore-separated segment and uses it to display the photograph date and calculate plant age from `plantationDate`.
- Keep photographs in chronological order if that is the desired navigation order; the modal preserves the array order and does not sort it.
- A pit with no photographs uses an empty array. A missing or empty photo list is also tolerated by the modal at runtime, but the persisted schema requires the array.

## Runtime-only visibility

`isVisibleOnMap` is not part of the persisted pit record and must not be authored in the CSV or generated data. The demo's filtering layer adds this boolean to each pit at runtime:

- `true`: include the pit in map rendering and pit navigation.
- `false`: omit it from the map and skip it during previous/next pit navigation.

The library's `isPitVisible(pit)` helper treats a pit as visible unless `isVisibleOnMap === false`. The data validator rejects this runtime property in source records because it is deliberately outside the persisted schema.

## CSV representation

The CSV is a flattened representation of the pit object:

| CSV column                                         | Runtime property                                   |
| -------------------------------------------------- | -------------------------------------------------- |
| `id`                                               | `id`                                               |
| `x`, `y`                                           | `coordinates.x`, `coordinates.y`                   |
| `photos`                                           | `photos` (semicolon-separated)                     |
| `status`                                           | `status`                                           |
| `section`, `position`                              | `location.section`, `location.position`            |
| `name.common`, `name.scientific`                   | `name.common`, `name.scientific`                   |
| `plantationDate`                                   | `plantationDate`                                   |
| `observation`                                      | `observation` (JSON object)                        |
| `type`                                             | `type`                                             |
| `purposes`                                         | `purposes` (semicolon-separated)                   |
| `remark.title`, `remark.titleColor`, `remark.text` | `remark.title`, `remark.titleColor`, `remark.text` |
| `overrides.fill`, `overrides.stroke`               | `overrides.fill`, `overrides.stroke`               |

An empty CSV value becomes an empty list for `photos` and `purposes`. For `observation`, provide valid JSON (normally `{}`). The reader omits `name` for `empty` status records, and omits `remark` or `overrides` when all of their CSV columns are blank.

## Validation and dataset-specific assertions

Run `npm run data:validate` to validate the CSV after editing it. Run `npm run data` to regenerate `demo/js/data.js` and validate the result. The demo validator applies the library structural schema, then adds demo-specific vocabulary and dataset assertions.

The demo validator additionally checks that the demo dataset contains exactly 152 pits, including 10 empty pits and 1 weak pit. These assertions live in `demo/data/dataset-assertions.js`; they are not part of the reusable schema and do not constrain consumer datasets. The demo supplies its marker colours through application-level `statusStyles` configuration in `demo/js/config.js`.

The demo validator checks the shared field structure, demo enum membership, and demo-specific status/name rules, but it does not enforce a date format for `plantationDate` or verify that photo filenames contain a valid date. The date format and filename convention above are therefore producer/consumer expectations; malformed dates simply cannot produce a calculated plant age.
