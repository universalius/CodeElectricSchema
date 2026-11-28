import { type ElecComponentDefinition } from "../ElecComponentDefinition";

import { BoxSvgComponent } from "./BoxSvgComponent";

export class IntegratedCircuitSvgComponent extends BoxSvgComponent {
  constructor(component: ElecComponentDefinition) {
    super(component);
  }
}
