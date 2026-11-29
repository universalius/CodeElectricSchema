import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import "./App.css";
import { SvgViewer1, TOOL_PAN } from "svg-viewer";
import { renderSvgNode } from "./helpers/renderSvgNode";
import { parseCode } from "./helpers/parseCode";
import { buildSchemeSvg } from "./helpers/buildScheme";
import {
  COMPONENTS_STORAGE_KEY,
  CONNECTIONS_STORAGE_KEY,
  readStored,
  saveStored,
} from "./helpers/storage";
import CodeMirror, { type ViewUpdate } from "@uiw/react-codemirror";
import {
  elSchemeComponents,
  elSchemeConnections,
} from "./helpers/elSchemeLanguage";

// Stable references so the editors don't reconfigure on every render.
const EDITOR_BASIC_SETUP = { foldGutter: false, autocompletion: false };
const COMPONENTS_EDITOR_EXTENSIONS = [elSchemeComponents];
const CONNECTIONS_EDITOR_EXTENSIONS = [elSchemeConnections];

const INITIAL_COMPONENTS = [
  "Vcc1 5V;",
  "R1 R1;",
  "D1 D1;",
  "C1 C1;",
  "LED1 LED1;",
  "Switch1 K1;",
].join("\n");

const INITIAL_CONNECTIONS = [
  "Vcc1-2 > R1-1;",
  "R1-2 > D1-1;",
  "D1-2 > C1-1;",
  "C1-2 > LED1-1;",
  "LED1-2 > Switch1-1;",
].join("\n");

function buildSvgMarkup(
  componentsText: string,
  connectionsText: string,
  showCompIdInsteadLabel: boolean,
): string {
  const { components, connectionsBlocks } = parseCode(
    componentsText,
    connectionsText,
  );
  return buildSchemeSvg(components, connectionsBlocks, {
    showCompIdInsteadLabel,
  }).outerHTML;
}

function App() {
  const [componentsText, setComponentsText] = useState<string>(
    () => readStored(COMPONENTS_STORAGE_KEY) ?? INITIAL_COMPONENTS,
  );
  const [connectionsText, setConnectionsText] = useState<string>(
    () => readStored(CONNECTIONS_STORAGE_KEY) ?? INITIAL_CONNECTIONS,
  );
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [showCompIdInsteadLabel, setshowCompIdInsteadLabel] =
    useState<boolean>(false);

  const schemeContainerRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState({
    width: 1000,
    height: 800,
  });

  // Selection from the two editors, used to highlight elements in the SVG.
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(
    null,
  );
  const [selectedConnection, setSelectedConnection] = useState<{
    from: string | null;
    to: string | null;
  }>({ from: null, to: null });

  const handleComponentsSelection = (viewUpdate: ViewUpdate) => {
    if (!viewUpdate.selectionSet) {
      return;
    }

    const line = viewUpdate.state.doc.lineAt(
      viewUpdate.state.selection.main.head,
    ).text;
    // "IC1-5-t 5;" -> "IC1", "R1 R1;" -> "R1".
    const componentId = line.trim().split(/\s|;/)[0]?.split("-")[0] ?? null;

    setSelectedComponentId(componentId);
    setSelectedConnection({ from: null, to: null });
  };

  const handleConnectionsSelection = (viewUpdate: ViewUpdate) => {
    if (!viewUpdate.selectionSet) {
      return;
    }

    const line = viewUpdate.state.doc
      .lineAt(viewUpdate.state.selection.main.head)
      .text.trim();
    if (!line || line.startsWith("---")) {
      setSelectedConnection({ from: null, to: null });
      return;
    }

    // "Vcc1-2 > R1-1;" -> from "Vcc1", to "R1".
    const parts = line.replace(/;$/, "").split(/\s+/).filter(Boolean);
    const from = parts[0]?.split("-")[0] ?? null;
    const to = parts[parts.length - 1]?.split("-")[0] ?? null;

    setSelectedConnection({ from, to });
    setSelectedComponentId(null);
  };

  useEffect(() => {
    const element = schemeContainerRef.current;

    if (!element) {
      return;
    }

    // const updateSize = () => {
    const rect = element.getBoundingClientRect();
    const width = Math.max(300, Math.round(rect.width));
    const height = Math.max(250, Math.round(rect.height));

    setViewportSize({ width, height });
    // };

    // updateSize();

    // const resizeObserver = new ResizeObserver(updateSize);
    // resizeObserver.observe(element);

    // return () => resizeObserver.disconnect();
  }, []);

  const renderedSvg = useMemo(() => {
    if (!svgMarkup) {
      return null;
    }

    const parsed = new DOMParser().parseFromString(svgMarkup, "image/svg+xml");
    const svgElement = parsed.documentElement;

    if (!svgElement || svgElement.nodeName.toLowerCase() !== "svg") {
      return null;
    }

    return renderSvgNode(svgElement);
  }, [svgMarkup]);

  // Highlight the element(s) selected in the editors inside the rendered SVG.
  useEffect(() => {
    const container = schemeContainerRef.current;
    if (!container) {
      return;
    }

    container
      .querySelectorAll(
        ".component-selected, .component-endpoint, .connection-selected",
      )
      .forEach((el) =>
        el.classList.remove(
          "component-selected",
          "component-endpoint",
          "connection-selected",
        ),
      );

    if (selectedComponentId) {
      container
        .querySelectorAll(`[data-component-id="${selectedComponentId}"]`)
        .forEach((el) => el.classList.add("component-selected"));
      return;
    }

    const { from, to } = selectedConnection;
    if (from && to) {
      container
        .querySelectorAll(
          `[data-component-id="${from}"], [data-component-id="${to}"]`,
        )
        .forEach((el) => el.classList.add("component-endpoint"));

      container
        .querySelectorAll(
          `[data-connection-from="${from}"][data-connection-to="${to}"]`,
        )
        .forEach((el) => el.classList.add("connection-selected"));
    }
  }, [selectedComponentId, selectedConnection, svgMarkup]);

  const renderScheme = (
    components: string,
    connections: string,
    showCompIdInsteadLabel: boolean,
  ) => {
    try {
      setSvgMarkup(
        buildSvgMarkup(components, connections, showCompIdInsteadLabel),
      );
      setError(null);
    } catch (e) {
      setSvgMarkup("");
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  // Render once on mount (from localStorage if present, otherwise the example).
  useEffect(() => {
    renderScheme(componentsText, connectionsText, showCompIdInsteadLabel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOk = () => {
    saveStored(COMPONENTS_STORAGE_KEY, componentsText);
    saveStored(CONNECTIONS_STORAGE_KEY, connectionsText);
    renderScheme(componentsText, connectionsText, showCompIdInsteadLabel);
  };

  const handleshowCompIdInsteadLabelChange = (checked: boolean) => {
    setshowCompIdInsteadLabel(checked);
    renderScheme(componentsText, connectionsText, checked);
  };

  return (
    <div className="editor-shell">
      <div className="editor-field editor-field-side editor-components">
        <span>Components</span>
        <CodeMirror
          value={componentsText}
          onChange={setComponentsText}
          onUpdate={handleComponentsSelection}
          extensions={COMPONENTS_EDITOR_EXTENSIONS}
          height="850px"
          basicSetup={EDITOR_BASIC_SETUP}
        />
      </div>

      <div className="editor">
        <h1>Electrical Scheme Editor</h1>

        <div className="editor-actions">
          <label className="editor-checkbox">
            <input
              type="checkbox"
              checked={showCompIdInsteadLabel}
              onChange={(e) =>
                handleshowCompIdInsteadLabelChange(e.target.checked)
              }
            />
            Show component ids
          </label>
        </div>

        {error && <p className="editor-error">{error}</p>}

        <div className="scheme" ref={schemeContainerRef}>
          {renderedSvg && (
            <SvgViewer1
              className=""
              viewerWidth={viewportSize.width}
              viewerHeight={viewportSize.height}
              tool={TOOL_PAN}
              svgElement={renderedSvg as ReactElement}
              styles={{
                backgroundColor: "#fff",
                svgElement: { backgroundColor: "pink" },
              }}
            />
          )}
        </div>
      </div>

      <div className="editor-field editor-field-side">
        <span>Connections</span>
        <button type="button" onClick={handleOk}>
          Apply
        </button>
        <CodeMirror
          value={connectionsText}
          onChange={setConnectionsText}
          onUpdate={handleConnectionsSelection}
          extensions={CONNECTIONS_EDITOR_EXTENSIONS}
          height="800px"
          basicSetup={EDITOR_BASIC_SETUP}
        />
      </div>
    </div>
  );
}

export default App;
