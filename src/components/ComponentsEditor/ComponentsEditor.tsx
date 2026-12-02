import { forwardRef } from "react";

import {
  CompletionContext,
  type CompletionResult,
  autocompletion,
} from "@codemirror/autocomplete";
import { incrementNumbers } from "../../helpers/parseCode";
import { COMPONENTS_EDITOR_EXTENSIONS, EDITOR_BASIC_SETUP } from "../constants";
import CodeMirror, {
  type ReactCodeMirrorRef,
  type ViewUpdate,
} from "@uiw/react-codemirror";

export const ComponentsEditor = forwardRef<
  ReactCodeMirrorRef,
  {
    componentsText: string;
    setComponentsText: (text: string) => void;
    onComponentsSelection: (id: string) => void;
  }
>(({ componentsText, setComponentsText, onComponentsSelection }, ref) => {
  const handleComponentsSelection = (viewUpdate: ViewUpdate) => {
    if (!viewUpdate.selectionSet) {
      return;
    }

    const line = viewUpdate.state.doc.lineAt(
      viewUpdate.state.selection.main.head,
    ).text;
    // "IC1-5-t 5;" -> "IC1", "R1 R1;" -> "R1".
    const componentId = line.trim().split(/\s|;/)[0]?.split("-")[0] ?? null;
    onComponentsSelection(componentId);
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

    const lineText = currentLine.text.slice(0, context.pos);
    // if (lineText.endsWith("-")) {
    //   return {
    //     from: context.pos,
    //     options: [
    //       { label: "t", type: "type", detail: "Top side" },
    //       { label: "b", type: "type", detail: "Bottom side" },
    //       { label: "l", type: "type", detail: "Left side" },
    //       { label: "r", type: "type", detail: "Right side" },
    //     ],
    //   };
    // }

    const prevLineText = prevLine?.text.trim() ?? "";
    if (prevLineText && !lineText.trim()) {
      const nextLineSuggestion = incrementNumbers(prevLineText);
      return {
        from: context.pos,
        options: [
          {
            label: nextLineSuggestion,
            type: "variable",
          },
        ],
      };
    }

    console.log("lineText", word, currentLine, context);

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
    <div className="editor-field editor-field-side editor-components">
      <span>Components</span>
      <CodeMirror
        ref={ref}
        value={componentsText}
        onChange={setComponentsText}
        onUpdate={handleComponentsSelection}
        extensions={[
          COMPONENTS_EDITOR_EXTENSIONS,
          autocompletion({
            override: [customCompletionSource],
            activateOnTyping: true,
          }),
        ]}
        height="850px"
        basicSetup={EDITOR_BASIC_SETUP}
      />
    </div>
    );
  },
);

ComponentsEditor.displayName = "ComponentsEditor";
