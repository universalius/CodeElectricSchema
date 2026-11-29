import {
  HighlightStyle,
  LanguageSupport,
  StreamLanguage,
  syntaxHighlighting,
  type StreamParser,
} from "@codemirror/language";
import { tags } from "@lezer/highlight";

/**
 * Syntax highlighting for the Electrical Scheme DSL.
 *
 * The grammar is documented in `LANGUAGE_GUIDE.md` and implemented in
 * `src/helpers/parseCode.ts`. Components and connections are edited in two
 * separate inputs, so we export two CodeMirror 6 `StreamLanguage` modes.
 */

const elSchemeHighlightStyle = HighlightStyle.define([
  // Component type prefixes (R, RT, C, Vcc, LED, IC, Switch, …).
  { tag: tags.keyword, color: "#0033b3", fontWeight: "600" },
  // Labels (components) and endpoint component ids (connections).
  { tag: tags.string, color: "#067d17" },
  // Numeric suffixes, point ids and pixel lengths.
  { tag: tags.number, color: "#b35900" },
  // Direction tokens: > < ^ v.
  { tag: tags.operator, color: "#c41a16", fontWeight: "700" },
  // Orientations: hor, vert, rot-90/180/270/360.
  { tag: tags.atom, color: "#7a3e9d" },
  // Layout block separators: "--- >".
  { tag: tags.comment, color: "#8a8a8a", fontStyle: "italic" },
  // Separators: ";" and "-".
  { tag: tags.punctuation, color: "#5c5c5c" },
]);

interface ComponentsState {
  // 0 = component id, 1 = label, 2 = orientation.
  field: number;
  // Whether a token was emitted since the last whitespace boundary. Used to
  // advance the field counter exactly once per space-separated field.
  inField: boolean;
}

const componentsParser: StreamParser<ComponentsState> = {
  name: "el-scheme-components",
  startState: () => ({ field: 0, inField: false }),
  token(stream, state) {
    // Each line starts a new statement (the parser splits on ";").
    if (stream.sol()) {
      state.field = 0;
      state.inField = false;
    }

    // Whitespace separates the statement fields.
    if (stream.eatSpace()) {
      if (state.inField) {
        state.field += 1;
        state.inField = false;
      }
      return null;
    }

    // ";" terminates a statement and resets the field counter.
    if (stream.eat(";")) {
      state.field = 0;
      state.inField = false;
      return "punctuation";
    }

    state.inField = true;

    if (state.field === 0) {
      // Component id: type prefix, then number, plus dashes for IC pins
      // (e.g. "IC1-5-t"). Letters here are the component type prefix.
      if (stream.match(/^[A-Za-z]+/)) return "keyword";
      if (stream.match(/^\d+/)) return "number";
      if (stream.eat("-")) return "punctuation";
      stream.next();
      return null;
    }

    // Fields 1+ are the label (field 1) and orientation (field 2).
    if (stream.match(/^(?:rot-\d+|hor|vert)(?![A-Za-z0-9])/)) return "atom";
    if (stream.eat("-")) return "punctuation";
    if (stream.match(/^[A-Za-z]+/)) {
      return state.field === 1 ? "string" : "atom";
    }
    if (stream.match(/^\d+/)) return "string";

    stream.next();
    return null;
  },
};

interface ConnectionsState {
  // True while the current line is a layout block separator ("--- >").
  block: boolean;
}

const connectionsParser: StreamParser<ConnectionsState> = {
  name: "el-scheme-connections",
  startState: () => ({ block: false }),
  token(stream, state) {
    if (stream.sol()) {
      state.block = stream.string.startsWith("---");
    }

    // Style the whole block-separator line as a comment.
    if (state.block) {
      stream.skipToEnd();
      return "comment";
    }

    if (stream.eatSpace()) return null;
    if (stream.eat(";")) return "punctuation";

    // Endpoint component ids: "Vcc1", "R1", "IC1" in "Vcc1-2 > R1-1;".
    if (stream.match(/^[A-Za-z]+/)) return "string";
    if (stream.eat("-")) return "punctuation";
    // Point ids and pixel lengths are both plain numbers.
    if (stream.match(/^\d+/)) return "number";
    // Direction tokens: > < ^ v.
    if (stream.match(/^[<>^v]/)) return "operator";

    stream.next();
    return null;
  },
};

export const elSchemeComponents = new LanguageSupport(
  StreamLanguage.define(componentsParser),
  [syntaxHighlighting(elSchemeHighlightStyle)],
);

export const elSchemeConnections = new LanguageSupport(
  StreamLanguage.define(connectionsParser),
  [syntaxHighlighting(elSchemeHighlightStyle)],
);
