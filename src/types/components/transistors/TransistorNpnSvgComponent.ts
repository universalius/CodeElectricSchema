import type { ElecComponentDefinition } from "../../ElecComponentDefinition";
import type { Point } from "../../geometry";
import svgString from "../../../assets/npn_transistor.svg?raw";
import { BaseSvgComponent } from "../BaseSvgComponent";

export class TransistorNpnSvgComponent extends BaseSvgComponent {
  constructor(component: ElecComponentDefinition) {
    super(svgString, component);
  }

  // NPN bipolar junction transistor (46x46). The three leads are:
  // 1 = base (left), 2 = collector (top), 3 = emitter (bottom).
  override get points(): Record<string, Point> {
    return {
      "1": { x: 1, y: 23 },
      "2": { x: 31, y: 2.5 },
      "3": { x: 31, y: 43.5 },
    };
  }
}
