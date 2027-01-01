# Strings

This document describes how user-facing text is organized and maintained in the library and demo.

## String modules

User-facing strings are kept in separate modules according to ownership:

- `lib/strings.js` contains text used by reusable library components. Keep the library's defaults, labels, accessible names, status messages, and other component copy here.
- `demo/js/strings.js` contains text owned by the demo application, including page branding, filter-panel copy, search text, and demo-specific result messages.

Keep this boundary intact. A string used by a reusable library component belongs in the library module even if the demo is currently its only consumer. Text that describes the demo page or its application-specific behavior belongs in the demo module.

Both modules export a grouped object (`LIBRARY_STRINGS` and `DEMO_STRINGS`). Add new entries to the relevant group so related strings remain discoverable.

## Adding or updating strings

1. Identify which part of the application owns the text: the reusable library or the demo.
2. Add the text to the corresponding group in the appropriate strings module.
3. Replace the inline user-facing text at its call site with a reference to the centralized entry.
4. Update or add tests for the behavior that displays or announces the text.

Prefer names that describe the purpose of the string, such as `zoomInLabel`, `noResults`, or `loadingPhotoMessage`. Keep strings in the same group as the feature that uses them.

Centralize user-facing copy, including accessible labels, descriptions, announcements, placeholders, and error or empty-state messages. Do not move code literals into these modules merely because they are strings. Selectors, event names, data keys, attribute names, URLs, and other implementation values should remain with the code that uses them.

## Dynamic string composition

Use a template in the relevant strings module when a message includes runtime values. Put named placeholders in the template to keep the sentence structure and wording centralized.

For example, the library defines:

```js
selectedTemplate: "Selected {label}.",
```

The component supplies the runtime label:

```js
template.replace("{label}", () => option.label);
```

Use a callback as the replacement argument when inserting dynamic values. Passing a dynamic string directly as the second argument to `String.replace()` can interpret replacement tokens such as `$&`, `$'`, and the prefix token (backtick) rather than inserting those characters literally. A callback's return value is inserted as the replacement text without that special-token processing.

For a template with multiple placeholders, replace each placeholder explicitly:

```js
const announcement = template
  .replace("{id}", () => pit.id)
  .replace("{name}", () => pit.name)
  .replace("{section}", () => section)
  .replace("{position}", () => position);
```

Keep placeholders unique and descriptive. The values should be supplied by the component or application at the point where the message is composed; do not put runtime data in the strings module.

For numeric values or other values whose string representation cannot contain replacement tokens, a direct replacement may work, but using callback replacements consistently makes the intent clear and avoids introducing the hazard if the value's source later changes.

## Guidelines

- Keep wording in the strings module; keep runtime values and composition logic at the call site.
- Use the existing nested groups rather than creating another module or generic formatting utility for a small number of templates.
- Preserve punctuation and spacing in the template itself.
- Keep library copy independent of demo terminology, selectors, markup, and styles.
- When changing a string, update the relevant component or application tests, especially tests covering dynamic values containing replacement-token sequences such as `$&` or `$'`.
