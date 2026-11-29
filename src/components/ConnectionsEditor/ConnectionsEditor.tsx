import { elSchemeConnections } from "../../helpers/elSchemeLanguage";
import { EDITOR_BASIC_SETUP } from "../constants";
import CodeMirror, { type ViewUpdate } from "@uiw/react-codemirror";

const CONNECTIONS_EDITOR_EXTENSIONS = [elSchemeConnections];

export const ConnectionsEditor = ({
  connectionsText,
  setConnectionsText,
  onConnectionsSelection,
  onOkClick,
}: {
  connectionsText: string;
  setConnectionsText: (text: string) => void;
  onConnectionsSelection: (connection: {
    from: string | null;
    to: string | null;
  }) => void;
  onOkClick: () => void;
}) => {
  const handleConnectionsSelection = (viewUpdate: ViewUpdate) => {
    if (!viewUpdate.selectionSet) {
      return;
    }

    const line = viewUpdate.state.doc
      .lineAt(viewUpdate.state.selection.main.head)
      .text.trim();
    if (!line || line.startsWith("---")) {
      return onConnectionsSelection({ from: null, to: null });
    }

    // "Vcc1-2 > R1-1;" -> from "Vcc1", to "R1".
    const parts = line.replace(/;$/, "").split(/\s+/).filter(Boolean);
    const from = parts[0]?.split("-")[0] ?? null;
    const to = parts[parts.length - 1]?.split("-")[0] ?? null;

    onConnectionsSelection({ from, to });
  };

  return (
    <div className="editor-field editor-field-side">
      <span>Connections</span>
      <button type="button" onClick={onOkClick}>
        Apply
      </button>
      <div className="connections-editor-row">
        <button
          type="button"
          className="editor-apply-vertical"
          onClick={onOkClick}
          title="Apply"
        >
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
};
