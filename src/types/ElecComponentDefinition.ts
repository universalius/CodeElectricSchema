// R1 label-(t,l,r,b) orientation(hor/vert);
// RT1 label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);
// C1 label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);
// Vcc1 label-(t,l,r,b);
// Gnd1 label-(t,l,r,b);
// Switch1 label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);
// Terminal1 label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);
// D1 label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);
// F1 label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);
// PD1 label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);
// LED1 label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);
// Qm1 label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);
// Qn1 label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);
// Box1 label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);

//MCU label-(t,l,r,b) orientation(hor/vert, rot-90, rot-180, rot-270);
//Pin1 label-(t,l,r,b);

// R1-1 -/| length C1-1
// C1-2 - | - | - R2-1

export enum ComponentPosition {
  Top = "t",
  Left = "l",
  Right = "r",
  Bottom = "b",
  Inside = "i",
}

export type Label = {
  name: string;
  position?: ComponentPosition;
};

export enum Orientation {
  Horizontal = "hor",
  Vertical = "vert",
  Rot90 = "rot-90",
  Rot180 = "rot-180",
  Rot270 = "rot-270",
  Rot360 = "rot-360",
}

export enum ComponentType {
  R = "Resistor",
  RT = "Thermistor",
  C = "Capacitor",
  Vcc = "Vcc",
  Gnd = "Gnd",
  Switch = "Switch",
  Terminal = "Terminal",
  D = "Diode",
  F = "Fuse",
  PD = "Photodiode",
  LED = "LED",
  Qm = "Mosfet",
  Qn = "NpnTransistor",
  MCU = "Microcontroller",
  Pin = "Pin",
  Box = "Box",
  Dot = "Dot",
  IC = "IntegratedCircuit",
  Motor = "Motor",
  BT = "Battery",
}

export type Pin = {
  id: string;
  label?: string;
  position: ComponentPosition;
};

export type ElecComponentDefinition = {
  id: string;
  type: ComponentType;
  label?: Label;
  orientation?: Orientation;
  pins?: Array<Pin>;
};

export enum ConnectionOrientation {
  Right = ">",
  Left = "<",
  Up = "^",
  Down = "v",
}

export type ConnectionPoint = {
  componentId: string;
  pointId: string;
};

export type ConnectionLine = {
  orientation: ConnectionOrientation;
  length?: number;
};

export type Connection = {
  from: ConnectionPoint;
  to: ConnectionPoint;
  lines: ConnectionLine[];
};

export type ConnectionsBlock = {
  connections: Array<Connection>;
  position?: ConnectionOrientation;
};
