import type { ElecComponentDefinition } from "../../ElecComponentDefinition";
import svgString from "../../../assets/fuse.svg?raw";
import { BaseSvgComponent } from "../BaseSvgComponent";

export class FuseSvgComponent extends BaseSvgComponent {
  constructor(component: ElecComponentDefinition) {
    super(svgString, component);
  }
}
