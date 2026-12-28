# Navigation utility

The demo's navigation utility centralizes browser History API changes and reports URL changes to the application. It is intentionally a small browser-navigation helper, not a router.

Implementation: `demo/js/utils/navigation/navigation.js`  
Unit tests: `tests/unit/demo/js/utils/navigation/navigation.test.js`

## Responsibilities and boundaries

The utility owns:

- Intercepting eligible clicks on marked internal links.
- Creating and replacing same-origin browser history entries.
- Updating selected query parameters without discarding unrelated parameters.
- Reporting programmatic navigation, link navigation, and browser back/forward through one event.
- Removing the listeners it installs when destroyed.

The consuming application owns:

- The meaning of paths and query parameters.
- Deciding when to push or replace a history entry.
- Any application-specific `history.state` shape.
- Interpreting navigation events and updating application state or components.

The utility has no knowledge of Plantation Explorer, pits, filters, modals, or application routes. Keep it that way when extracting it for reuse.

## Creating and destroying an instance

```js
import {
  createNavigation,
  NAVIGATION_EVENT,
} from "./utils/navigation/navigation.js";

const navigation = createNavigation({
  root: document,
  // Optional; defaults to the root's window when available.
  windowRef: window,
  // Optional; defaults to "a[data-internal-navigation]".
  linkSelector: "a[data-internal-navigation]",
});

window.addEventListener(NAVIGATION_EVENT, handleNavigation);

// When the owning application is torn down:
navigation.destroy();
window.removeEventListener(NAVIGATION_EVENT, handleNavigation);
```

`root` is the event-delegation boundary. It must support `addEventListener()`, `removeEventListener()`, and `contains()`. The supplied window must provide the browser location, history, event methods, and `CustomEvent`.

The utility installs one delegated `click` listener on `root` and one `popstate` listener on `windowRef`. `destroy()` removes those listeners. It does not remove application listeners registered for the navigation event; the application must remove its own listeners.

## Public API

### `navigate(url, { state } = {})`

Pushes a new same-origin history entry and emits a navigation event.

- Resolves relative URLs against the current URL.
- Uses `pushState()`.
- Preserves the current `history.state` unless a `state` value is supplied.
- Throws a `TypeError` for a cross-origin URL.

### `updateSearchParams(params, { history, state } = {})`

Updates only the query parameters supplied in `params`, preserving all other query parameters and the current path and hash.

- `history` is required and must be `"push"` or `"replace"`.
- Uses `pushState()` for `"push"` and `replaceState()` for `"replace"`.
- A value of `null` deletes that parameter.
- Other values are converted to strings, so `0` and `false` are retained as `"0"` and `"false"`.
- Preserves the current `history.state` unless a `state` value is supplied.
- Emits a navigation event after the history update.

Example:

```js
navigation.updateSearchParams(
  { purpose: "Shade", page: null },
  { history: "replace" },
);
```

### `back()`

Delegates to `history.back()`. The navigation event is emitted when the browser subsequently dispatches `popstate`; the method does not emit a second, immediate event.

### `getUrl()`

Returns a new `URL` object representing the current browser URL.

### `destroy()`

Removes the click and `popstate` listeners installed by the instance. Call it when the owning application or navigation scope is torn down.

## Internal-link interception

By default, the utility intercepts links matching:

```css
a[data-internal-navigation]
```

The selector can be changed through `linkSelector`. Mark only links that the application wants handled by this navigation layer.

A click is intercepted only when all of the following apply:

- It is an unmodified primary-button click.
- The event has not already been prevented.
- The matching link is inside the configured `root`.
- The link has an `href`, does not have `download`, and targets the current browsing context (no target or `target="_self"`).
- The resolved URL has the same origin as the current page.

Modified clicks, middle clicks, downloads, external links, links targeting another browsing context, and links outside the root retain native browser behavior.

An intercepted link creates a new history entry with `null` state, then emits the navigation event. This mirrors a normal link navigation rather than carrying forward application-specific state.

## Navigation event

The utility exports:

```js
export const NAVIGATION_EVENT = "navigation";
```

It dispatches this event on `windowRef` after programmatic history updates, after an eligible internal link is intercepted, and when `popstate` occurs.

The event's `detail` object has this shape:

| Property | Type                        | Meaning                                                                                        |
| -------- | --------------------------- | ---------------------------------------------------------------------------------------------- |
| `url`    | `URL`                       | Snapshot of the current URL when the event is emitted.                                         |
| `state`  | any                         | Current `history.state` value.                                                                 |
| `source` | string                      | What caused the notification: `"navigate"`, `"updateSearchParams"`, `"link"`, or `"popstate"`. |
| `link`   | `HTMLAnchorElement \| null` | The originating link for `"link"`; otherwise `null`.                                           |

Example:

```js
function handleNavigation(event) {
  const { url, state, source, link } = event.detail;

  // Interpret the URL and state in the consuming application.
  // The utility deliberately does not decide what they mean.
}
```

The `url` is a `URL` object, not a string. Consumers can read its `pathname`, `searchParams`, and `hash` directly. Treat `state` as application-owned data; the utility does not inspect or modify its structure.

## Testing

The utility's unit tests use Node.js's built-in test runner and lightweight browser mocks. They cover history updates, partial query merging and deletion, preservation of falsy values, event details, eligible and ineligible link clicks, `popstate`, dependency validation, and listener cleanup.

Run the focused test file with:

```bash
node --test tests/unit/demo/js/utils/navigation/navigation.test.js
```

The implementation and test are kept free of demo-specific application behavior so they can move together to a separate utility repository.
