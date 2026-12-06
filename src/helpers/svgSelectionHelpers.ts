import { SVG_NS } from "../types/components/BaseSvgComponent";
import type { Point, Size } from "../types/geometry";
import { createRect, createText } from "./svgElementsHelpers";

export const selectComponentConnections = (
  container: HTMLDivElement,
  selectedComponentId: string,
  selectedConnection: {
    from: string | null;
    to: string | null;
  },
) => {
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
};

export const showFixForNotOrtogonalConnectionLines = (
  container: HTMLDivElement,
  selectedConnection: {
    from: string | null;
    to: string | null;
  },
) => {
  const { from, to } = selectedConnection;
  if (from && to) {
    const lines = container.querySelectorAll<SVGLineElement>(
      `[data-connection-from="${from}"][data-connection-to="${to}"] line:not([stroke="transparent"])`,
    );

    const existingGroup = container.querySelector<SVGRectElement>(
      `[data-not-ortogonal-connection="true"]`,
    );
    if (existingGroup) {
      existingGroup.remove();
    }

    if (lines.length === 1) {
      const line = lines[0];
      const size = {
        width: getLineLength(line, "x"),
        height: getLineLength(line, "y"),
      };

      if (size.width !== 0 && size.height !== 0) {
        const lineCoords = getLineCoordinates(line);
        const point = {
          x: Math.min(lineCoords.point1.x, lineCoords.point2.x),
          y: Math.min(lineCoords.point1.y, lineCoords.point2.y),
        };

        const notOrtogonalConnectionGroup = createNotOrtogonalConnectionGroup(
          point,
          { width: Math.abs(size.width), height: Math.abs(size.height) },
        );
        line.parentElement?.insertBefore(notOrtogonalConnectionGroup, line);
      }

      return;
    }

    if (lines.length > 1) {
      const lastLine = lines[lines.length - 1];
      const beforeLastLine = lines[lines.length - 2];

      const size1 = {
        width: getLineLength(beforeLastLine, "x"),
        height: getLineLength(beforeLastLine, "y"),
      };

      const size2 = {
        width: getLineLength(lastLine, "x"),
        height: getLineLength(lastLine, "y"),
      };

      if (!areLinesPerpendicular(size1, size2)) {
        const line1Coords = getLineCoordinates(beforeLastLine);
        const line2Coords = getLineCoordinates(lastLine);

        const minX = Math.min(line1Coords.point2.x, line2Coords.point2.x);
        const minY = Math.min(line1Coords.point2.y, line2Coords.point2.y);
        const point = { x: minX, y: minY };
        const horSize = Math.abs(size2.width);
        const vertSize = Math.abs(size2.height);

        const notOrtogonalConnectionGroup = createNotOrtogonalConnectionGroup(
          point,
          { width: horSize, height: vertSize },
        );
        beforeLastLine.parentElement?.insertBefore(
          notOrtogonalConnectionGroup,
          beforeLastLine,
        );
      }

      return;
    }
  }
};

/**
 * Returns true if two SVG line elements are perpendicular (dot product is 0).
 */
const areLinesPerpendicular = (size1: Size, size2: Size): boolean => {
  const dotProduct = size1.width * size2.width + size1.height * size2.height;
  return Math.abs(dotProduct) < 1e-4;
};

const getLineLength = (line: SVGLineElement, coord: "x" | "y"): number => {
  return (
    parseFloat(line.getAttribute(`${coord}2`)) -
    parseFloat(line.getAttribute(`${coord}1`))
  );
};

const getLineCoordinates = (
  line: SVGLineElement,
): {
  point1: Point;
  point2: Point;
} => {
  return {
    point1: {
      x: parseFloat(line.getAttribute("x1") || "0"),
      y: parseFloat(line.getAttribute("y1") || "0"),
    },
    point2: {
      x: parseFloat(line.getAttribute("x2") || "0"),
      y: parseFloat(line.getAttribute("y2") || "0"),
    },
  };
};

const createNotOrtogonalConnectionGroup = (
  point: Point,
  size: Size,
): SVGGElement => {
  const notOrtogonalConnectionGroup = document.createElementNS(SVG_NS, "g");
  notOrtogonalConnectionGroup.setAttribute(
    "data-not-ortogonal-connection",
    "true",
  );

  const { width, height } = size;
  const rect = createRect(point, size);
  rect.setAttribute("stroke", "red");
  rect.setAttribute("stroke-dasharray", "5 5");

  const horText = createText(
    {
      x: point.x + width / 2,
      y: point.y + 4,
    },
    width.toString(),
    {
      fontSize: "12px",
      textAnchor: "middle",
      dominantBaseline: "hanging",
    },
  );
  horText.setAttribute("fill", "red");

  const vertText = createText(
    {
      x: point.x + 4,
      y: point.y + height / 2,
    },
    height.toString(),
    {
      fontSize: "12px",
      textAnchor: "start",
      dominantBaseline: "central",
    },
  );
  vertText.setAttribute("fill", "red");

  notOrtogonalConnectionGroup.appendChild(rect);
  notOrtogonalConnectionGroup.appendChild(horText);
  notOrtogonalConnectionGroup.appendChild(vertText);

  return notOrtogonalConnectionGroup;
};
