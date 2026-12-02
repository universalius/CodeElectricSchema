export type ConnectionSelection = {
  from: string;
  fromPoint: string;
  to: string;
  toPoint: string;
};

/**
 * Returns the 1-based line number of the component statement in `text`, or
 * `null` when it can't be found. Mirrors how `ComponentsEditor` extracts an id
 * from a line (`firstToken.split("-")[0]`).
 */
export const findComponentLine = (
  text: string,
  componentId: string,
): number | null => {
  const lines = text.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith("//")) {
      continue;
    }

    const firstToken = line.split(/\s|;/)[0] ?? "";
    const id = firstToken.split("-")[0] ?? "";
    if (id === componentId) {
      return i + 1;
    }
  }

  return null;
};

/**
 * Returns the 1-based line number of the connection statement in `text`, or
 * `null` when it can't be found. Matches the full endpoint pair (including
 * point ids) so that `R1-1 > X` and `R1-2 > X` are distinguishable.
 */
export const findConnectionLine = (
  text: string,
  selection: ConnectionSelection,
): number | null => {
  const lines = text.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith("//") || line.startsWith("---")) {
      continue;
    }

    const parts = line.replace(/;$/, "").split(/\s+/).filter(Boolean);
    if (parts.length < 2) {
      continue;
    }

    const [fromId, fromPoint] = (parts[0] ?? "").split("-");
    const [toId, toPoint] = (parts[parts.length - 1] ?? "").split("-");

    if (
      fromId === selection.from &&
      fromPoint === selection.fromPoint &&
      toId === selection.to &&
      toPoint === selection.toPoint
    ) {
      return i + 1;
    }
  }

  return null;
};
