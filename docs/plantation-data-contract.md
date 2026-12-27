# Plantation data contract

This document defines the source-independent pit record consumed by the reusable map and pit-modal components. It describes the canonical data shape, field requirements, supported values, and photograph conventions.

The plantation model is intentional: consumers supply plantation pits using this shape, regardless of where their data originates. It is not a generic map-marker API.

## Contents

- [Sources of truth](#sources-of-truth)
- [Pit record](#pit-record)
  - [Field reference](#field-reference)
- [Allowed values](#allowed-values)
  - [Status](#status)
  - [Plant types](#plant-types)
  - [Purposes](#purposes)
- [Historical observations](#historical-observations)
- [Photograph contract](#photograph-contract)
- [Runtime-only visibility](#runtime-only-visibility)
- [Data-source independence](#data-source-independence)
- [Validation and dataset-specific assertions](#validation-and-dataset-specific-assertions)

## Sources of truth

- `lib/data/schema.js` defines the canonical pit record fields and structural validation rules.
- `lib/data/validate-pits.js` validates records against the shared structural schema.
- The demo owns its source data, source-specific transformation, and dataset-specific assertions.
- `demo/js/pits.js` and `demo/js/observations.js` are generated runtime data modules. Do not edit them directly.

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
  type: "Big Tree",
  purposes: ["Biodiversity"],
  name: {
    common: "Cluster Fig",
    scientific: "Ficus racemosa",
  },
};
```

### Field reference

| Field               | Type          | Requirement                                                                   | Meaning and use                                                                                          |
| ------------------- | ------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `id`                | string        | Required; unique within the collection                                        | Stable pit identifier. Used in marker labels, modal details, URLs, and photograph naming.                |
| `coordinates`       | object        | Required                                                                      | Position in the plantation SVG's coordinate system, not latitude/longitude.                              |
| `coordinates.x`     | finite number | Required                                                                      | Horizontal SVG coordinate.                                                                               |
| `coordinates.y`     | finite number | Required                                                                      | Vertical SVG coordinate.                                                                                 |
| `status`            | string        | Required                                                                      | Plant/pit status. Drives the marker's base style and is used by the status filter.                       |
| `location`          | object        | Required                                                                      | Human-readable plantation location.                                                                      |
| `location.section`  | string        | Required                                                                      | Section or row label, such as `R1` or `AVENUE`.                                                          |
| `location.position` | integer       | Required                                                                      | Position within the section. Displayed with the section in the modal.                                    |
| `photos`            | string array  | Required; may be empty                                                        | Photograph filenames/relative paths, in display order. The modal uses them to build image URLs.          |
| `plantationDate`    | string        | Required by the current schema; may be empty                                  | Planting date in `YYYYMMDD` form. Used with the date encoded in a photo filename to calculate plant age. |
| `name`              | object        | Optional in the shared schema; the demo requires it except for `empty` status | Plant identity.                                                                                          |
| `name.common`       | string        | Required when `name` is present                                               | Common/display name; used by map labels, name filtering, and modal/photo alternative text.               |
| `name.scientific`   | string        | Required when `name` is present                                               | Scientific name.                                                                                         |
| `type`              | string        | Required                                                                      | Plant growth/form category; used by the type filter.                                                     |
| `purposes`          | string array  | Required; may be empty                                                        | One or more planting purposes; used by the purpose filter and shown as links in the modal.               |

The structural validator rejects unknown pit fields and unknown nested properties in `coordinates`, `location`, and `name`. Treat additions or renames as schema changes: update the schema, any affected data-source adapters, consumers, tests, and this document together.

## Allowed values

### Status

The demo currently uses these values:

| Value     | Meaning                                      |
| --------- | -------------------------------------------- |
| `healthy` | Healthy plant.                               |
| `weak`    | Plant requiring attention.                   |
| `empty`   | Planting location currently without a plant. |

Applications may pass an optional `pitRenderingSpec` object to map initialization to define SVG `fill` and `stroke` values for the statuses they use. The library does not provide default status colours; statuses without a supplied style use the SVG presentation defaults.

An `empty` pit must not have a `name` property. The demo validator requires `type`, `purposes`, and `plantationDate` for empty pits; it uses `Unknown`, an empty array, and an empty string respectively when there is no applicable value. The reusable library schema does not impose this status-dependent rule.

### Plant types

The demo currently uses these values:

- `Big Tree`
- `Medium Tree`
- `Small Tree`
- `Shrub`
- `Tall Grass`
- `Palm`
- `Unknown`

### Purposes

The demo currently uses these values:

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

## Historical observations

The demo stores historical observations separately from pit records in `demo/data/observations.csv`. Each record contains `plantId`, `date`, `type`, and `note`. The generator exports these records from `demo/js/observations.js` and passes them alongside `pits` to the demo component configuration. The library retains the array in its resolved configuration but does not consume observations yet; this is a data-generation and pass-through change only.

The demo accepts these exact, case-sensitive observation `type` values:

- `health` — General plant health assessment.
- `water` — Watering activity or water-related issue.
- `fertilizer` — Fertilizer or nutrient application.
- `pest` — Pest activity or infestation.
- `disease` — Disease symptoms or treatment.
- `prune` — Pruning or trimming.
- `flower` — Flowering observation.
- `fruit` — Fruit development or harvest.
- `damage` — Physical or environmental damage.
- `other` — Observation that does not fit another category.

These values describe observation categories, not pit statuses such as `healthy`, `weak`, or `empty`. The vocabulary is maintained in `scripts/data/observation-types.js` and validated during generation. It is demo-specific and is not part of the reusable library schema.

## Photograph contract

- `photos` contains filenames or relative paths, not full URLs.
- The modal joins each value to the configured `imageBaseUrl`.
- The demo's current filename convention is `<pit-id>_<YYYYMMDD>.<extension>`, for example `R1-1_20261123.webp`.
- The modal extracts the date from the filename's second underscore-separated segment and uses it to display the photograph date and calculate plant age from `plantationDate`.
- Keep photographs in chronological order if that is the desired navigation order; the modal preserves the array order and does not sort it.
- A pit with no photographs uses an empty array. A missing or empty photo list is also tolerated by the modal at runtime, but the persisted schema requires the array.

## Runtime-only visibility

`isVisibleOnMap` is not part of the persisted pit record and must not be included in persisted source records or generated data. The demo's filtering layer adds this boolean to each pit at runtime:

- `true`: include the pit in map rendering and pit navigation.
- `false`: omit it from the map and skip it during previous/next pit navigation.

The library treats a pit as visible unless `isVisibleOnMap === false` when rendering map markers and navigating between pits. The data validator rejects this runtime property in source records because it is deliberately outside the persisted schema.

## Data-source independence

The pit record is the library's data contract, not a description of any particular storage format or provider.

- A consumer may obtain plantation data from a file, database, API, spreadsheet, or another system.
- A source-specific adapter is responsible for reading that source and mapping its records into the pit shape defined in this document.
- Pass the normalized pit objects to the library. The library does not fetch, parse, or interpret a consumer's original data source.
- Keep source-specific fields and metadata outside the canonical record unless they are deliberately added to the shared schema.

This boundary allows the same library components and validation rules to work with different data sources without coupling the library to a particular provider or format.

## Validation and dataset-specific assertions

Run the demo's data validation and generation commands after changing its source dataset. The demo validator applies the library structural schema, then adds demo-specific status/name rules and dataset assertions. The source-to-runtime generation steps are documented in the [developer guide](developer-guide.md).

The demo validator additionally checks that the demo dataset contains exactly 152 pits, including 10 empty pits and 1 weak pit. These assertions live in `demo/data/dataset-assertions.js`; they are not part of the reusable schema and do not constrain consumer datasets. The demo supplies its marker colours through application-level `pitRenderingSpec` configuration in `demo/js/config.js`.

The demo validator checks the shared field structure and demo-specific status/name rules, but it does not enforce a fixed list of plant types or purposes, a date format for `plantationDate`, or verify that photo filenames contain a valid date. The date format and filename convention above are therefore producer/consumer expectations; malformed dates simply cannot produce a calculated plant age.

Observation validation also checks that each `plantId` is non-empty and references an existing pit, `date` is a real calendar date in `YYYYMMDD` format, `type` belongs to the supported vocabulary, and `note` is a string (an empty note is allowed). Missing required fields and unexpected fields are rejected. Multiple observations may reference the same pit because the records represent its history.
