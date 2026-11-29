import { COMPONENTS_EDITOR_EXTENSIONS, EDITOR_BASIC_SETUP } from "../constants";
import CodeMirror, { type ViewUpdate } from "@uiw/react-codemirror";

export const ComponentsEditor = ({
  componentsText,
  setComponentsText,
  onComponentsSelection,
}: {
  componentsText: string;
  setComponentsText: (text: string) => void;
  onComponentsSelection: (id: string) => void;
}) => {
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

  return (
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
  );
};
