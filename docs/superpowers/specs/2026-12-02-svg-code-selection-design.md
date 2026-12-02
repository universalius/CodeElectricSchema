# Design: SVG ⇄ Code selection

Date: 2026-12-02

## Intent / why

The editor already links **code → SVG** (highlight on cursor). This adds the
reverse direction and, while at it, the "center selected component" feature.
Both were the two items under `README.md` → Features.

## Goals

- Click a component in the SVG viewer → its statement line in the **Components**
  editor is selected (whole line) and scrolled into view, centered; the
  component is also highlighted in the SVG.
- Click a wire in the SVG viewer → its statement line in the **Connections**
  editor is selected and scrolled into view, centered; the wire + endpoints are
  highlighted in the SVG.
- Selecting a component in the editor centers it in the SVG viewer (keeps the
  current zoom level, only pans).

## Non-goals

- No editing of code from the SVG (read-only selection/jump).
- No DSL grammar or parser-semantics changes.
- No multi-statement-per-line granularity (assumption: one component /
  connection per line, matching how the editors present them).

## Decisions (confirmed)

- "Select the code" = highlight the whole line + scroll it to center.
- Centering = keep current zoom, just pan so the component center hits the
  viewer center (no zoom-to-fit).

## Approach

Extend the linked `svg-viewer` package with (a) optional element-click
reporting and (b) an imperative center/reset handle; then wire it in this app
with a small id↔line mapping and CodeMirror refs.

## Changes

### `svg-viewer` package (`.../packages/svg-viewer`)

- `src/types.ts`: added `SvgElementClickInfo` and `SvgViewerHandle`.
- `src/SvgViewer1.tsx`:
  - `forwardRef<SvgViewerHandle, SvgViewerProps>` with
    `useImperativeHandle` exposing `centerOn(svgPoint, zoomLevel?)` and
    `reset()`.
  - New props `onElementClick` and `enableSelection` (default `false`).
  - When `enableSelection`, the content `<g>` no longer forces
    `pointer-events: none`, so scheme elements receive pointer events (panning
    still works via bubbling to the `<svg>`).
  - `handleClick` reports the closest `[data-component-id]` /
    `[data-connection-from]` element's data attributes (ignoring pan drags via
    a 5px mousedown→click distance check).
- `src/index.ts`: exports the new types.

### This app (`CodeElectricSchema`)

- `src/helpers/buildScheme.ts`:
  - Connection groups now also carry `data-connection-from-point`,
    `data-connection-to-point`, and `data-connection-key`.
  - Added `buildSchemeResult(...)` returning `{ svgElement, index }` where
    `index` maps component id → center (scheme coords) and lists each
    connection's endpoints. `buildSchemeSvg` is now a thin wrapper.
- `src/helpers/codeSelectionHelpers.ts` (new): `findComponentLine` and
  `findConnectionLine` (1-based line lookup).
- `src/components/ComponentsEditor/*` and `ConnectionsEditor/*`: converted to
  `forwardRef<ReactCodeMirrorRef>` so `App` can reach the CodeMirror
  `EditorView`.
- `src/App.tsx`:
  - Holds `selectionIndex`, a `viewerRef` (`SvgViewerHandle`), and editor refs.
  - `SvgViewer1` gets `ref`, `enableSelection`, `onElementClick`.
  - `handleElementClick` maps a click to a component/connection, selects +
    scrolls the matching editor line via `EditorView.scrollIntoView`, and syncs
    `selectedComponentId` / `selectedConnection`.
  - `handleComponentsSelection` now also calls `viewerRef.current.centerOn(...)`
    for the selected component.

## Known limitation

- Identical connections (same endpoints + point ids) map to the first matching
  line.
- Unconnected components are not rendered (existing behavior), so they have no
  SVG presence to click or center.
