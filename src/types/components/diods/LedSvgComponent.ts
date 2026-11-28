import type { ElecComponentDefinition } from "../../ElecComponentDefinition";
import type { Point } from "../../geometry";
import svgString from "../../../assets/led.svg?raw";
import { BaseSvgComponent } from "../BaseSvgComponent";

export class LedSvgComponent extends BaseSvgComponent {
  constructor(component: ElecComponentDefinition) {
    super(svgString, component);
  }

  // The LED body is a 26x30 diode (like diode.svg) with emitted-light arrows
  // on the right, so the cathode bar sits at x = 26, not at the right edge.
  // point 1 = anode (triangle base, left edge), point 2 = cathode (bar).
  override get points(): Record<string, Point> {
    const y = this.size.height / 2 + 9;
    return {
      "1": { x: 0, y },
      "2": { x: this.size.width, y },
    };
  }
}
