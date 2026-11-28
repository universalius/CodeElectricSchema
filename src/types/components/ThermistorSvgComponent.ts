import type { ElecComponentDefinition } from "../ElecComponentDefinition";
import type { Point } from "../geometry";
import svgString from "../../assets/thermistor.svg?raw";
import { BaseSvgComponent } from "./BaseSvgComponent";

export class ThermistorSvgComponent extends BaseSvgComponent {
  constructor(component: ElecComponentDefinition) {
    super(svgString, component);
  }

  // The thermistor symbol adds a diagonal non-linear indicator that extends
  // beyond the 60x20 body, so the viewBox (-1 -2 62 36) has extra margins.
  // Attach the terminals to the body edges at the body's vertical centre.
  override get points(): Record<string, Point> {
    const y = this.size.height / 2 - 2;
    return {
      "1": { x: 0, y },
      "2": { x: this.size.width - 2, y },
    };
  }
}
