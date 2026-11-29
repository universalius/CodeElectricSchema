import {
  type ElecComponentDefinition,
  type Connection,
  type ConnectionsBlock,
  type ConnectionPoint,
} from "../types/ElecComponentDefinition";
import { BaseSvgComponent, SVG_NS } from "../types/components/BaseSvgComponent";
import type { Box, Point } from "../types/geometry";
import {
  getLineEndPoint,
  moveComponentToPoint,
  getBlockTranslate,
  translateBox,
  getBlockBox,
  calcViewbox,
} from "./componentPositionHelpers";
import { createSvgContainer } from "./svgContainerFactory";
import { createLine } from "./svgElementsHelpers";

export const buildScheme = ({
  components,
  connections,
  showCompIdInsteadLabel = false,
}: {
  components: ElecComponentDefinition[];
  connections: Connection[];
  showCompIdInsteadLabel?: boolean;
}): {
  svgComponents: Array<BaseSvgComponent>;
  linesCoords: Array<Point[]>;
  connectionLines: Array<{
    from: ConnectionPoint;
    to: ConnectionPoint;
    linesCoords: Array<Point[]>;
  }>;
} => {
  const svgComponents: Array<BaseSvgComponent> = [];
  const linesCoords: Array<Point[]> = [];
  const connectionLines: Array<{
    from: ConnectionPoint;
    to: ConnectionPoint;
    linesCoords: Array<Point[]>;
  }> = [];

  for (const connection of connections) {
    const { from, to, lines } = connection;
    const fromCompDefinition = components.find(
      (c) => c.id === from.componentId,
    );
    const toCompDefinition = components.find((c) => c.id === to.componentId);

    const fromComponent =
      svgComponents.find((c) => c.compDefinition.id === from.componentId) ||
      createSvgContainer(fromCompDefinition, showCompIdInsteadLabel);
    const toComponent =
      svgComponents.find((c) => c.compDefinition.id === to.componentId) ||
      createSvgContainer(toCompDefinition, showCompIdInsteadLabel);

    if (!fromComponent.currentPosition) {
      svgComponents.push(fromComponent);
      fromComponent.currentPosition = { x: 0, y: 0 };
    }

    const fromPoint = fromComponent.points[from.pointId];
    const toPoint = toComponent.points[to.pointId];
    const connectionSegments: Array<Point[]> = [];
    const lastLineIndex = lines.length - 1;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      let point1: Point;
      let point2: Point;
      if (i === 0) {
        point1 = fromComponent.getPointCTM(fromPoint);
      } else {
        point1 = linesCoords[linesCoords.length - 1][1];
      }

      if (lastLineIndex === i && toComponent.currentPosition) {
        point2 = toComponent.getPointCTM(toPoint);
      } else {
        point2 = getLineEndPoint(point1, line);
      }

      const segment: Point[] = [point1, point2];
      linesCoords.push(segment);
      connectionSegments.push(segment);
    }

    connectionLines.push({ from, to, linesCoords: connectionSegments });

    if (!toComponent.currentPosition) {
      svgComponents.push(toComponent);
      const toPoint = toComponent.points[to.pointId];

      toComponent.currentPosition = moveComponentToPoint(
        toComponent,
        toPoint,
        linesCoords[linesCoords.length - 1][1],
      );
    }
  }

  return {
    svgComponents,
    linesCoords,
    connectionLines,
  };
};

export const buildSchemeSvg = (
  components: ElecComponentDefinition[],
  connectionsBlocks: ConnectionsBlock[],
  options: { showCompIdInsteadLabel?: boolean } = {},
): SVGSVGElement => {
  const svgElement = document.createElementNS(SVG_NS, "svg");
  svgElement.setAttribute("style", "color: black;");
  svgElement.setAttribute("xmlns", SVG_NS);

  let lastBlockBox: Box | null = null;
  const allBlockBoxes: Box[] = [];

  for (const connectionsBlock of connectionsBlocks) {
    const { svgComponents, linesCoords, connectionLines } = buildScheme({
      components,
      connections: connectionsBlock.connections,
      showCompIdInsteadLabel: options.showCompIdInsteadLabel,
    });

    const componentGroup = document.createElementNS(SVG_NS, "g");
    for (const svgComponent of svgComponents) {
      const baseSvg = svgComponent.svgComponent;
      baseSvg.setAttribute(
        "transform",
        `translate(${svgComponent.currentPosition.x}, ${svgComponent.currentPosition.y})`,
      );
      baseSvg.setAttribute("data-component-id", svgComponent.compDefinition.id);

      componentGroup.appendChild(baseSvg);
    }

    const linesGroup = document.createElementNS(SVG_NS, "g");
    for (const connectionLine of connectionLines) {
      const connectionGroup = document.createElementNS(SVG_NS, "g");
      connectionGroup.setAttribute(
        "data-connection-from",
        connectionLine.from.componentId,
      );
      connectionGroup.setAttribute(
        "data-connection-to",
        connectionLine.to.componentId,
      );

      for (const [point1, point2] of connectionLine.linesCoords) {
        connectionGroup.appendChild(createLine(point1, point2));
      }

      linesGroup.appendChild(connectionGroup);
    }

    const blockGroup = document.createElementNS(SVG_NS, "g");
    blockGroup.appendChild(componentGroup);
    blockGroup.appendChild(linesGroup);

    const blockBox = getBlockBox(svgComponents, linesCoords);
    let blockBoxInSvg = blockBox;

    const lastGroup = svgElement.lastElementChild;
    if (lastGroup && lastBlockBox && connectionsBlock.position) {
      const translate = getBlockTranslate(
        lastBlockBox,
        blockBox,
        connectionsBlock.position,
      );
      blockGroup.setAttribute(
        "transform",
        `translate(${translate.x}, ${translate.y})`,
      );
      blockBoxInSvg = translateBox(blockBox, translate);
    }

    allBlockBoxes.push(blockBoxInSvg);
    svgElement.appendChild(blockGroup);
    lastBlockBox = blockBoxInSvg;
  }

  const {
    point: { x, y },
    size: { width, height },
  } = calcViewbox(allBlockBoxes);

  svgElement.setAttribute("width", width.toString());
  svgElement.setAttribute("height", height.toString());
  svgElement.setAttribute("viewBox", `${x} ${y} ${width} ${height}`);

  return svgElement;
};
