import {
  ComponentType,
  ConnectionOrientation,
  ComponentPosition,
  Orientation,
  type ElecComponentDefinition,
  type Connection,
  type ConnectionLine,
  type Label,
  type ConnectionsBlock,
} from "../types/ElecComponentDefinition";

/**
 * Splits a string containing text and numbers into an array of text and numeric segments.
 * E.g., "R1" => ["R", "1"], "Switch12" => ["Switch", "12"]
 */
export const splitTextAndNumbers = (input: string): string[] => {
  return input.match(/[a-zA-Z]+|\d+/g) ?? [];
};

export const parseCode = (
  definitionsText: string,
  connectionsText: string,
): {
  components: ElecComponentDefinition[];
  connectionsBlocks: ConnectionsBlock[];
} => {
  const components = parseComponents(definitionsText);
  const connectionsBlocks = parseConnections(connectionsText);
  return { components, connectionsBlocks };
};

export const parseComponents = (text: string): ElecComponentDefinition[] => {
  const lines = text
    .split(";")
    .map((line) => line.trim().replace(";", ""))
    .filter((line) => line !== "" && !line.startsWith("//"));

  const components: ElecComponentDefinition[] = [];

  for (const line of lines) {
    const [idStr, labelStr, orientationStr] = line.split(" ");
    const id = idStr;
    const type = parseComponentType(idStr);

    if (parseAndSetPins(idStr, labelStr, type, components)) {
      continue;
    }

    const component: ElecComponentDefinition = {
      id,
      type,
      label: labelStr ? parseLabel(labelStr) : undefined,
      orientation: orientationStr ? (orientationStr as Orientation) : undefined,
      pins: [],
    };

    components.push(component);
  }
  return components;
};

export const parseConnections = (text: string): ConnectionsBlock[] => {
  const textLines = text
    .split(";\n")
    .map((line) => line.trim().replace(";", ""))
    .filter((line) => line !== "" && !line.startsWith("//"));

  const connectionsBlocks: Array<ConnectionsBlock> = [];

  let connections: Connection[] = [];
  let blockPosition: ConnectionOrientation;
  for (const textLine of textLines) {
    if (textLine.startsWith("---")) {
      connectionsBlocks.push({
        connections,
        position: blockPosition,
      });
      blockPosition = getBlockPosition(textLine);
      connections = [];
      continue;
    }

    const parts = textLine.split(" ");
    const [fromId, fromPoint] = parts[0].split("-");
    const [toId, toPoint] = parts[parts.length - 1].split("-");

    const lineParts = parts.slice(1, parts.length - 1);

    const connection: Connection = {
      from: {
        componentId: fromId,
        pointId: fromPoint,
      },
      to: {
        componentId: toId,
        pointId: toPoint,
      },
      lines: parseConnectionLines(lineParts),
    };

    connections.push(connection);
  }

  if (connections.length) {
    connectionsBlocks.push({
      connections,
      position: blockPosition,
    });
  }

  return connectionsBlocks;
};

const parseComponentType = (typeStr: string): ComponentType => {
  const [name] = splitTextAndNumbers(typeStr);
  switch (name) {
    case "R":
      return ComponentType.R;
    case "RT":
      return ComponentType.RT;
    case "C":
      return ComponentType.C;
    case "Vcc":
      return ComponentType.Vcc;
    case "Gnd":
      return ComponentType.Gnd;
    case "Switch":
      return ComponentType.Switch;
    case "Terminal":
      return ComponentType.Terminal;
    case "D":
      return ComponentType.D;
    case "F":
      return ComponentType.F;
    case "PD":
      return ComponentType.PD;
    case "LED":
      return ComponentType.LED;
    case "Qm":
      return ComponentType.Qm;
    case "Qn":
      return ComponentType.Qn;
    case "MCU":
      return ComponentType.MCU;
    case "Pin":
      return ComponentType.Pin;
    case "Box":
      return ComponentType.Box;
    case "Dot":
      return ComponentType.Dot;
    case "IC":
      return ComponentType.IC;
    case "M":
      return ComponentType.Motor;
    case "BT":
      return ComponentType.BT;
    default:
      throw new Error(`Unknown component type: ${typeStr}`);
  }
};

const parseLabel = (labelStr: string): Label => {
  const label = labelStr?.trim();
  if (label === "-") {
    return {
      name: "-",
    };
  }

  const [name, position] = label.split("-");
  return {
    name,
    position: position ? (position as ComponentPosition) : undefined,
  };
};

const parseAndSetPins = (
  idStr: string,
  labelStr: string,
  type: ComponentType,
  components: ElecComponentDefinition[],
): boolean => {
  if ([ComponentType.IC, ComponentType.Box].includes(type)) {
    const idParts = idStr.split("-");
    if (idParts.length) {
      const [compId, pinId, position] = idParts;
      const icComponent = components.find((c) => c.id === compId);
      if (icComponent) {
        icComponent.pins.push({
          id: pinId,
          label: labelStr,
          position: position ? (position as ComponentPosition) : undefined,
        });

        return true;
      }
    }
  }

  return false;
};

const isConnectionOrientation = (value: string): boolean => {
  return Object.values(ConnectionOrientation).includes(
    value as ConnectionOrientation,
  );
};

const parseConnectionLines = (parts: string[]): ConnectionLine[] => {
  if (parts.length === 0) {
    throw new Error("Connection line string is empty");
  }

  if (parts.length === 1) {
    return [
      {
        orientation: parts[0] as ConnectionOrientation,
      },
    ];
  }

  const lines: ConnectionLine[] = [];
  for (let i = 0; i < parts.length; i++) {
    const orientation = parts[i] as ConnectionOrientation;
    if (!isConnectionOrientation(orientation)) {
      throw new Error(`Invalid connection orientation: ${orientation}`);
    }

    const nextIndex = i + 1;
    if (nextIndex == parts.length) {
      lines.push({
        orientation,
      });
      break;
    }

    const nextPart = parts[nextIndex];
    if (isConnectionOrientation(nextPart)) {
      lines.push({
        orientation,
      });
    } else {
      const length = parseInt(nextPart);
      console.log("Next part is length:", nextPart, parts, i);
      lines.push({
        orientation,
        length,
      });
      i++; // Skip the next part since it's a length
    }
  }

  return lines;
};

const getBlockPosition = (text: string): ConnectionOrientation => {
  if (text.includes(ConnectionOrientation.Up)) return ConnectionOrientation.Up;

  if (text.includes(ConnectionOrientation.Down))
    return ConnectionOrientation.Down;

  if (text.includes(ConnectionOrientation.Left))
    return ConnectionOrientation.Left;

  if (text.includes(ConnectionOrientation.Right))
    return ConnectionOrientation.Right;

  return undefined;
};

/**
 * Increments every number found in a string by one and recombines it.
 * E.g., "R1 R1;" => "R2 R2;", "Switch1" => "Switch2"
 */
export const incrementNumbers = (input: string): string => {
  return input.replace(/\d+/g, (match) => String(parseInt(match, 10) + 1));
};
