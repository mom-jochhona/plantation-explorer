# Plantation data contract

This document defines the source-independent pit record consumed by the reusable plantation map components. It describes the canonical data shape, field requirements, validation boundary, and photograph conventions.

The model represents plantation pits, not generic map markers. A consumer can obtain records from any source, normalize them to this shape, and pass them to the library.

## Contents

- [Ownership and sources of truth](#ownership-and-sources-of-truth)
- [Pit record](#pit-record)
- [Field reference](#field-reference)
- [Values and application-specific rules](#values-and-application-specific-rules)
- [Plantation dates](#plantation-dates)
- [Photograph contract](#photograph-contract)
- [Runtime-only visibility](#runtime-only-visibility)
- [Observations](#observations)
- [Data-source independence](#data-source-independence)
- [Validation](#validation)

## Ownership and sources of truth

- `lib/data/schema.js` defines the shared pit record structure.
- `lib/data/validate-pits.js` implements structural validation.
- `lib/data/index.js` exports `schema` and `validatePits()` from the data-only entry point.
- The demo owns its CSV files, parsing/normalization adapters, dataset assertions, and additional validation rules.
- `demo/js/data/pits.js` and `demo/js/data/observations.js` are generated runtime modules. Do not edit them directly.

The shared schema intentionally does not prescribe a consumer's status, type, or purpose vocabulary. Values described below are the current demo's values and conventions.

## Pit record

A pit is one planting location. The map receives an array of records:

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

The `coordinates` values are positions in the plantation SVG's coordinate system, not geographic latitude and longitude.

## Field reference

| Field               | Type          | Requirement                                     | Meaning                                                                                               |
| ------------------- | ------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `id`                | string        | Required, non-empty, unique within the array    | Stable pit identifier used by markers, modal details, and application URLs.                           |
| `coordinates`       | object        | Required                                        | Position in the SVG coordinate system.                                                                |
| `coordinates.x`     | finite number | Required                                        | Horizontal SVG coordinate.                                                                            |
| `coordinates.y`     | finite number | Required                                        | Vertical SVG coordinate.                                                                              |
| `photos`            | string array  | Required; may be empty                          | Photograph filenames or relative paths, in display/navigation order.                                  |
| `status`            | string        | Required                                        | Consumer-defined pit status; used by the demo's status filter and marker styling.                     |
| `location`          | object        | Required                                        | Human-readable plantation location.                                                                   |
| `location.section`  | string        | Required                                        | Section or row label, e.g. `R1` or `AVENUE`.                                                          |
| `location.position` | integer       | Required                                        | Position within the section.                                                                          |
| `plantationDate`    | string        | Required; empty string is allowed by the schema | Planting date. The demo convention is `YYYYMMDD`; used for the date filter and plant-age calculation. |
| `type`              | string        | Required                                        | Consumer-defined plant growth/form category.                                                          |
| `purposes`          | string array  | Required; may be empty                          | Planting purposes.                                                                                    |
| `name`              | object        | Optional in the shared schema                   | Plant identity. The demo requires it for non-empty pits.                                              |
| `name.common`       | string        | Required when `name` is present                 | Common/display name.                                                                                  |
| `name.scientific`   | string        | Required when `name` is present                 | Scientific name.                                                                                      |

The schema rejects unknown top-level pit fields and unknown nested properties in `coordinates`, `location`, and `name`. The `name` object is optional, but if present it must contain both string fields.

## Values and application-specific rules

The shared schema validates types and structure. It does not constrain the values of `status`, `type`, or `purposes` to the demo's lists.

### Demo statuses

The demo currently uses:

| Value     | Meaning                                      |
| --------- | -------------------------------------------- |
| `healthy` | Healthy plant.                               |
| `weak`    | Plant requiring attention.                   |
| `empty`   | Planting location currently without a plant. |

The demo requires a name for `healthy` and `weak` pits and prohibits the `name` property on `empty` pits. These are demo validation rules, not shared schema rules.

The consumer supplies marker styling through `pitRenderingSpec` when initializing the map. Each status style may specify SVG `fill` and `stroke` values. The library does not assign semantic colors to status strings.

### Demo plant types

- `Big Tree`
- `Medium Tree`
- `Small Tree`
- `Shrub`
- `Tall Grass`
- `Palm`
- `Unknown`

### Demo purposes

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

These values are exact and case-sensitive in the demo. Other consumers may use their own values; the library treats them as data.

## Plantation dates

The shared schema represents `plantationDate` as a string and allows an empty string. The demo uses the eight-digit `YYYYMMDD` convention, for example `20240909`.

The demo currently:

- Offers distinct non-empty planting dates as filter options.
- Sorts the fixed-width date strings chronologically.
- Displays date filter labels using the shared `getDate()` formatter while retaining the raw string as the filter/URL value.
- Uses `plantationDate` with the date encoded in a photograph filename to calculate plant age.

The shared `validatePits()` validator checks only that `plantationDate` is a string. The demo's pit validator does not currently enforce its format or calendar validity. Producers should therefore supply valid `YYYYMMDD` dates or an empty string when no date is available.

## Photograph contract

- `photos` contains filenames or relative paths, not complete URLs.
- The photo viewer joins each value to the configured `imageBaseUrl`.
- The demo filename convention is `<pit-id>_<YYYYMMDD>.<extension>`, e.g. `R1-1_20261123.webp`.
- The photo viewer extracts the date segment to display the photograph date and calculate plant age from `plantationDate`.
- The viewer preserves the array order; it does not sort photographs. Supply the desired navigation order in the array.
- Use an empty array when a pit has no photographs.

The shared schema validates that `photos` is an array of strings. It does not validate filename structure, file existence, or URL reachability.

## Runtime-only visibility

`isVisibleOnMap` is not part of the persisted pit record. Do not include it in source data or generated records.

The demo's filtering layer adds this boolean at runtime:

- `true`: the pit is included in map rendering and eligible pit navigation.
- `false`: the pit is excluded from map rendering and previous/next pit navigation.

The library treats a pit as visible unless `isVisibleOnMap === false`. The shared validator rejects this property in source records because it is outside the persisted schema.

## Observations

Observations are a separate demo dataset, not part of the pit record or the library's current public data contract.

The demo stores them in `demo/data/observations.csv`, with these fields:

| Field     | Meaning                                               |
| --------- | ----------------------------------------------------- |
| `plantId` | Non-empty pit ID that must reference an existing pit. |
| `date`    | Valid calendar date in `YYYYMMDD` format.             |
| `type`    | Observation category from the demo vocabulary.        |
| `note`    | String note; an empty string is allowed.              |
| `status`  | Observation status: `current` or `historical`.        |

The demo's exact, case-sensitive observation types are maintained in `scripts/data/observation-constants.js`:

- `health` — General plant health assessment.
- `water` — Watering activity or water-related issue.
- `fertilizer` — Fertilizer or nutrient application.
- `pest` — Pest activity or infestation.
- `disease` — Disease symptoms or treatment.
- `prune` — Pruning or trimming.
- `flower` — Flowering observation.
- `fruit` — Fruit development or harvest.
- `damage` — Physical or environmental damage.
- `other` — Observation outside the other categories.

The demo's exact, case-sensitive observation statuses are maintained in `scripts/data/observation-constants.js`:

- `current` — An active observation. There may be only one current observation for each combination of `plantId` and `type`.
- `historical` — A previous observation retained as history.

The demo generator exports observations to `demo/js/data/observations.js` and the demo entry point passes them to its application initialization. The reusable library does not currently consume or expose an observations API.

## Data-source independence

The pit record is independent of any storage provider or file format.

- A consumer may obtain data from a database, API, spreadsheet, file, or another system.
- A source-specific adapter is responsible for reading and mapping that source into the pit record defined here.
- Pass normalized pit objects to the library; the library does not fetch, parse, authenticate against, or persist the consumer's source.
- Keep source-only fields and metadata outside the canonical record unless they are deliberately added to the shared schema.

This keeps the rendering components independent of a particular backend and allows multiple applications to reuse the same library.

## Validation

Use the public data-only entry point:

```js
import { validatePits } from "plantation-explorer/data";

const errors = validatePits(pits);
if (errors.length) {
  throw new Error(errors.join("\\n"));
}
```

`validatePits()` returns an array of error messages. An empty array means the records satisfy the shared structural schema. It checks required fields, value types, finite numeric coordinates, integer location positions, nested object properties, array item types, and missing/duplicate IDs. It rejects unexpected fields.

The demo adds stricter rules in `scripts/data/validate-data.mjs`. These include its status vocabulary, name requirements for non-empty pits, fixed dataset assertions, and observation validation. The demo's fixed record counts and other dataset assertions do not constrain library consumers.

For the demo CSV workflow and commands, see the [developer guide](developer-guide.md#demo-data-workflow).
