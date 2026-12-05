import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactElement } from "react";
import "./App.css";
import {
  SvgViewer1,
  TOOL_PAN,
  type SvgElementClickInfo,
  type SvgViewerHandle,
} from "svg-viewer";
import { renderSvgNode } from "./helpers/renderSvgNode";
import { parseCode } from "./helpers/parseCode";
import {
  buildSchemeSvg,
  type SchemeSelectionIndex,
} from "./helpers/buildScheme";
import {
  COMPONENTS_STORAGE_KEY,
  CONNECTIONS_STORAGE_KEY,
  readStored,
  saveStored,
} from "./helpers/storage";
import {
  downloadCode,
  downloadSvg,
  parseSchemeCodeFile,
} from "./helpers/downloadFileHelpers";
import { EditorView, type ReactCodeMirrorRef } from "@uiw/react-codemirror";
import {
  selectComponentConnections,
  showFixForNotOrtogonalConnectionLines,
} from "./helpers/svgSelectionHelpers";
import {
  findComponentLine,
  findConnectionLine,
} from "./helpers/codeSelectionHelpers";
import { ComponentsEditor, ConnectionsEditor } from "./components";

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

function buildSchemeModel(
  componentsText: string,
  connectionsText: string,
  showCompIdInsteadLabel: boolean,
): { markup: string; index: SchemeSelectionIndex } {
  const { components, connectionsBlocks } = parseCode(
    componentsText,
    connectionsText,
  );
  const { svgElement, index } = buildSchemeSvg(components, connectionsBlocks, {
    showCompIdInsteadLabel,
  });
  return { markup: svgElement.outerHTML, index };
}

function selectLine(
  view: EditorView | null | undefined,
  line: number | null,
): void {
  if (!view || !line || line < 1) {
    return;
  }

  const docLine = view.state.doc.line(line);
  view.dispatch({
    selection: { anchor: docLine.from, head: docLine.to },
    effects: EditorView.scrollIntoView(docLine.from, { y: "center" }),
  });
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
  const viewerRef = useRef<SvgViewerHandle | null>(null);
  const componentsEditorRef = useRef<ReactCodeMirrorRef>(null);
  const connectionsEditorRef = useRef<ReactCodeMirrorRef>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const svgSelectedComponentRef = useRef<string | null>(null);
  const [viewportSize, setViewportSize] = useState({
    width: 1000,
    height: 800,
  });
  const [selectionIndex, setSelectionIndex] =
    useState<SchemeSelectionIndex | null>(null);

  // Selection from the two editors, used to highlight elements in the SVG.
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(
    null,
  );
  const [selectedConnection, setSelectedConnection] = useState<{
    from: string | null;
    to: string | null;
  }>({ from: null, to: null });

  const handleComponentsSelection = (componentId: string) => {
    setSelectedComponentId(componentId);
    setSelectedConnection({ from: null, to: null });

    // A selection that was just triggered by an SVG click should not recenter
    // the viewer. Only selections made directly in the editor center.
    if (svgSelectedComponentRef.current === componentId) {
      svgSelectedComponentRef.current = null;
      return;
    }

    const center = selectionIndex?.components[componentId];
    if (center) {
      viewerRef.current?.centerOn(center);
    }
  };

  const handleConnectionsSelection = (connection: {
    from: string | null;
    to: string | null;
  }) => {
    setSelectedConnection({ from: connection?.from, to: connection?.to });
    setSelectedComponentId(null);
  };

  const handleElementClick = (info: SvgElementClickInfo | null) => {
    if (!info) {
      setSelectedComponentId(null);
      setSelectedConnection({ from: null, to: null });
      return;
    }

    if (info.componentId) {
      setSelectedComponentId(info.componentId);
      setSelectedConnection({ from: null, to: null });

      const line = findComponentLine(componentsText, info.componentId);
      if (line && componentsEditorRef.current?.view) {
        svgSelectedComponentRef.current = info.componentId;
        selectLine(componentsEditorRef.current.view, line);
      }
      return;
    }

    if (
      info.connectionFrom &&
      info.connectionTo &&
      info.connectionFromPoint &&
      info.connectionToPoint
    ) {
      setSelectedComponentId(null);
      setSelectedConnection({
        from: info.connectionFrom,
        to: info.connectionTo,
      });

      const line = findConnectionLine(connectionsText, {
        from: info.connectionFrom,
        fromPoint: info.connectionFromPoint,
        to: info.connectionTo,
        toPoint: info.connectionToPoint,
      });
      selectLine(connectionsEditorRef.current?.view, line);
    }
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
    selectComponentConnections(
      schemeContainerRef.current,
      selectedComponentId,
      selectedConnection,
    );

    if (selectedConnection) {
      showFixForNotOrtogonalConnectionLines(
        schemeContainerRef.current,
        selectedConnection,
      );
    }
  }, [selectedComponentId, selectedConnection, svgMarkup]);

  const renderScheme = (
    components: string,
    connections: string,
    showCompIdInsteadLabel: boolean,
  ) => {
    try {
      const { markup, index } = buildSchemeModel(
        components,
        connections,
        showCompIdInsteadLabel,
      );
      setSvgMarkup(markup);
      setSelectionIndex(index);
      setError(null);
    } catch (e) {
      setSvgMarkup("");
      setSelectionIndex(null);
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

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const content = await file.text();
      const { components, connections } = parseSchemeCodeFile(content);

      setComponentsText(components);
      setConnectionsText(connections);
      saveStored(COMPONENTS_STORAGE_KEY, components);
      saveStored(CONNECTIONS_STORAGE_KEY, connections);
      setSelectedComponentId(null);
      setSelectedConnection({ from: null, to: null });
      renderScheme(components, connections, showCompIdInsteadLabel);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      event.target.value = "";
    }
  };

  // Apply on Ctrl+S / Cmd+S.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        handleOk();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleOk]);

  const handleshowCompIdInsteadLabelChange = (checked: boolean) => {
    setshowCompIdInsteadLabel(checked);
    renderScheme(componentsText, connectionsText, checked);
  };

  return (
    <div className="editor-shell">
      <ComponentsEditor
        ref={componentsEditorRef}
        componentsText={componentsText}
        onComponentsSelection={handleComponentsSelection}
        setComponentsText={setComponentsText}
      />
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
          <button
            type="button"
            onClick={() => downloadCode(componentsText, connectionsText)}
          >
            Download code
          </button>
          <button
            type="button"
            onClick={() => downloadSvg(svgMarkup)}
            disabled={!svgMarkup}
          >
            Download SVG
          </button>
          <button type="button" onClick={handleUploadClick}>
            Upload code
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,text/plain"
            onChange={handleFileChange}
            style={{ display: "none" }}
          />
        </div>

        {error && <p className="editor-error">{error}</p>}

        <div className="scheme" ref={schemeContainerRef}>
          {renderedSvg && (
            <SvgViewer1
              ref={viewerRef}
              className=""
              viewerWidth={viewportSize.width}
              viewerHeight={viewportSize.height}
              tool={TOOL_PAN}
              svgElement={renderedSvg as ReactElement}
              enableSelection
              onElementClick={handleElementClick}
              styles={{
                backgroundColor: "#fff",
                svgElement: { backgroundColor: "pink" },
              }}
            />
          )}
        </div>
      </div>

      <ConnectionsEditor
        ref={connectionsEditorRef}
        connectionsText={connectionsText}
        onConnectionsSelection={handleConnectionsSelection}
        onOkClick={handleOk}
        setConnectionsText={setConnectionsText}
      />
    </div>
  );
}

export default App;
