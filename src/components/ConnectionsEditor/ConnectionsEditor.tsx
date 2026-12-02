import { forwardRef } from "react";

import {
  autocompletion,
  CompletionContext,
  type CompletionResult,
} from "@codemirror/autocomplete";
import { elSchemeConnections } from "../../helpers/elSchemeLanguage";
import { EDITOR_BASIC_SETUP } from "../constants";
import CodeMirror, {
  type ReactCodeMirrorRef,
  type ViewUpdate,
} from "@uiw/react-codemirror";

const CONNECTIONS_EDITOR_EXTENSIONS = [elSchemeConnections];

export const ConnectionsEditor = forwardRef<
  ReactCodeMirrorRef,
  {
    connectionsText: string;
    setConnectionsText: (text: string) => void;
    onConnectionsSelection: (connection: {
      from: string | null;
      to: string | null;
    }) => void;
    onOkClick: () => void;
  }
>(({ connectionsText, setConnectionsText, onConnectionsSelection, onOkClick }, ref) => {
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

  function customCompletionSource(
    context: CompletionContext,
  ): CompletionResult | null {
    // Check text before the cursor
    const word = context.matchBefore(/[\w>-]*/);
    if (!word || (word.from === word.to && !context.explicit)) {
      return null;
    }

    // Example: If user typed "IC1-", suggest positions or pin IDs
    const currentLine = context.state.doc.lineAt(context.pos);
    const prevLine =
      currentLine.number > 1
        ? context.state.doc.line(currentLine.number - 1)
        : null;

    const lineText = currentLine.text.slice(0, context.pos).trim();

    const prevLineText = prevLine?.text.trim() ?? "";
    if (prevLineText && !lineText) {
      const parts = prevLineText.split(" ");
      const lastPart = parts[parts.length - 1];
      const [id] = lastPart.split("-");

      return {
        from: context.pos,
        options: [
          {
            label: `${id}-`,
            type: "variable",
          },
        ],
      };
    }

    console.log("lineText1", word, currentLine, context);

    return undefined;
    // {
    //   from: word.from,
    //   options: [
    //     { label: "R", type: "keyword", apply: "R1 R1;" },
    //     { label: "C", type: "keyword", apply: "C1 C1;" },
    //     { label: "LED", type: "keyword", apply: "LED1 LED1;" },
    //   ],
    // };
  }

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
          ref={ref}
          value={connectionsText}
          onChange={setConnectionsText}
          onUpdate={handleConnectionsSelection}
          extensions={[
            CONNECTIONS_EDITOR_EXTENSIONS,
            autocompletion({
              override: [customCompletionSource],
              activateOnTyping: true,
            }),
          ]}
          height="800px"
          basicSetup={EDITOR_BASIC_SETUP}
        />
      </div>
    </div>
    );
  },
);

ConnectionsEditor.displayName = "ConnectionsEditor";
