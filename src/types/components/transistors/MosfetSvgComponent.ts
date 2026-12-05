import type { ElecComponentDefinition } from "../../ElecComponentDefinition";
import type { Point } from "../../geometry";
import svgString from "../../../assets/mosfet.svg?raw";
import { BaseSvgComponent } from "../BaseSvgComponent";

export class MosfetSvgComponent extends BaseSvgComponent {
  constructor(component: ElecComponentDefinition) {
    super(svgString, component);
  }

  // N-channel enhancement MOSFET (46x46). The three leads are:
  // 1 = gate (left), 2 = drain (top), 3 = source (bottom).
  //
  // Unlike the base class, `points` returns orientation-adjusted coordinates.
  // The `toOrientedPoint` override below makes sure `getPointCTM` and
  // `moveComponentToPoint` don't rotate these points a second time.
  override get points(): Record<string, Point> {
    return {
      "1": this.transformLocalPoint({ x: 4.6, y: 35 }),
      "2": this.transformLocalPoint({ x: 31, y: 2.5 }),
      "3": this.transformLocalPoint({ x: 31, y: 43.5 }),
    };
  }

  override toOrientedPoint(point: Point): Point {
    // `points` are already orientation-adjusted.
    return point;
  }
}
