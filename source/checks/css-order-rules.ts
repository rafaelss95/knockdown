import { isCssFile } from "#source/checks/file-kinds.ts";

const commentMarkLength = 2;
const maximumOrderPasses = 8;

type Piece = {
  custom: boolean;
  text: string;
};

export function customPropertyOrderProblems(filePath: string, text: string): readonly string[] {
  if (!isCssFile(filePath)) {
    return [];
  }
  if (sortCustomProperties(text) === text) {
    return [];
  }
  return [`${filePath} custom properties are not alphabetical`];
}

export function propertyOrderProblems(filePath: string, text: string): readonly string[] {
  if (!isCssFile(filePath)) {
    return [];
  }
  if (sortStyleOrder(text) === text) {
    return [];
  }
  return [`${filePath} properties are not in safe alphabetical order`];
}

export function sortCustomProperties(text: string): string {
  return scan(text, 0, text.length, false);
}

export function sortStyleOrder(text: string): string {
  let current = text;
  for (let pass = 0; pass < maximumOrderPasses; pass += 1) {
    const next = scan(current, 0, current.length, true);
    if (next === current) {
      return current;
    }
    current = next;
  }
  return current;
}

function scan(text: string, start: number, end: number, isSafe: boolean): string {
  const pieces: Piece[] = [];
  let cursor = start;
  while (cursor < end) {
    const gapStart = cursor;
    cursor = skipGap(text, cursor, end);
    if (cursor >= end) {
      pieces.push({ custom: false, text: text.slice(gapStart, cursor) });
      break;
    }
    const stop = readUntilBraceOrSemicolon(text, cursor, end);
    if (text.charAt(stop) === "{") {
      const close = matchingBrace(text, stop);
      const inner = scan(text, stop + 1, close, isSafe);
      pieces.push({
        custom: false,
        text: `${text.slice(gapStart, stop + 1)}${inner}}`,
      });
      cursor = close + 1;
      continue;
    }
    const declarationEnd = text.charAt(stop) === ";" ? stop + 1 : stop;
    pieces.push({ custom: false, text: text.slice(gapStart, cursor) });
    const declaration = text.slice(cursor, declarationEnd);
    pieces.push({ custom: propertyName(declaration).startsWith("--"), text: declaration });
    cursor = declarationEnd;
  }
  const customPieces = pieces.filter((piece) => piece.custom).map((piece) => piece.text);
  const sorted = [...customPieces].sort((left, right) => {
    const leftName = propertyName(left);
    const rightName = propertyName(right);
    if (leftName < rightName) {
      return -1;
    }
    if (leftName > rightName) {
      return 1;
    }
    return 0;
  });
  let order = 0;
  const customSorted = pieces.map((piece) => {
    if (!piece.custom) {
      return piece;
    }
    const next = sorted[order] ?? piece.text;
    order += 1;
    return { custom: true, text: next };
  });
  const ordered = isSafe ? sortSafePieces(customSorted) : customSorted;
  return ordered.map((piece) => piece.text).join("");
}

const shorthandLonghands: Readonly<Record<string, readonly string[]>> = {
  animation: ["animation-delay", "animation-name", "animation-play-state"],
  background: ["background-color"],
  border: [
    "border-bottom",
    "border-bottom-color",
    "border-color",
    "border-left",
    "border-right",
    "border-style",
    "border-top",
    "border-top-color",
  ],
  "border-bottom": ["border-bottom-color"],
  "border-radius": [],
  "border-top": ["border-top-color"],
  flex: ["flex-basis", "flex-direction", "flex-shrink", "flex-wrap"],
  font: [
    "font-family",
    "font-size",
    "font-style",
    "font-variant-numeric",
    "font-weight",
    "line-height",
  ],
  gap: ["column-gap", "row-gap"],
  inset: ["bottom", "left", "right", "top"],
  margin: ["margin-bottom", "margin-left", "margin-right", "margin-top"],
  overflow: ["overflow-x", "overflow-y"],
  padding: ["padding-bottom", "padding-inline", "padding-left", "padding-right", "padding-top"],
  "text-decoration": ["text-decoration-color", "text-decoration-line", "text-decoration-thickness"],
  transition: ["transition-delay"],
};

function sortSafePieces(pieces: readonly Piece[]): Piece[] {
  const indexes: number[] = [];
  pieces.forEach((piece, index) => {
    if (declarationName(piece.text).length > 0) {
      indexes.push(index);
    }
  });
  const next = pieces.map((piece) => ({ ...piece }));
  let segmentStart = 0;
  const flush = (segmentEnd: number): void => {
    const segment = indexes.slice(segmentStart, segmentEnd);
    const sorted = [...segment].sort((left, right) => {
      const leftName = declarationName(next[left]?.text ?? "");
      const rightName = declarationName(next[right]?.text ?? "");
      if (leftName < rightName) {
        return -1;
      }
      if (leftName > rightName) {
        return 1;
      }
      return 0;
    });
    const texts = sorted.map((index) => next[index]?.text ?? "");
    segment.forEach((index, order) => {
      const piece = next[index];
      if (piece != null) {
        piece.text = texts[order] ?? piece.text;
      }
    });
  };
  let previous: string[] = [];
  indexes.forEach((index, position) => {
    const name = declarationName(next[index]?.text ?? "");
    if (previous.some((earlier) => propertiesConflict(earlier, name))) {
      flush(position);
      segmentStart = position;
      previous = [name];
      return;
    }
    previous.push(name);
  });
  flush(indexes.length);
  return next;
}

function propertiesConflict(left: string, right: string): boolean {
  if (left === right) {
    return true;
  }
  return expandsTo(left).includes(right) || expandsTo(right).includes(left);
}

function expandsTo(name: string): readonly string[] {
  const found = new Set<string>();
  const pending = [...(shorthandLonghands[name] ?? [])];
  while (pending.length > 0) {
    const next = pending.pop();
    if (next == null || found.has(next)) {
      continue;
    }
    found.add(next);
    pending.push(...(shorthandLonghands[next] ?? []));
  }
  return [...found];
}

function declarationName(declaration: string): string {
  const custom = propertyName(declaration);
  if (custom.length > 0) {
    return custom;
  }
  const match = /^\s*(-?[a-z]+(?:-[a-z]+)*)\s*:/u.exec(declaration);
  if (match == null) {
    return "";
  }
  return match[1] ?? "";
}

function propertyName(declaration: string): string {
  const match = /^\s*(--[A-Za-z0-9_-]+)\s*:/u.exec(declaration);
  if (match == null) {
    return "";
  }
  return match[1] ?? "";
}

function matchingBrace(text: string, open: number): number {
  let depth = 0;
  let cursor = open;
  let quote = "";
  while (cursor < text.length) {
    const character = text.charAt(cursor);
    if (quote.length > 0) {
      if (character === "\\") {
        cursor += commentMarkLength;
        continue;
      }
      if (character === quote) {
        quote = "";
      }
      cursor += 1;
      continue;
    }
    if (text.startsWith("/*", cursor)) {
      const end = text.indexOf("*/", cursor + commentMarkLength);
      cursor = end === -1 ? text.length : end + commentMarkLength;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      cursor += 1;
      continue;
    }
    switch (character) {
      case "{": {
        depth += 1;
        break;
      }
      case "}": {
        depth -= 1;
        if (depth === 0) {
          return cursor;
        }
        break;
      }
    }
    cursor += 1;
  }
  return text.length - 1;
}

function readUntilBraceOrSemicolon(text: string, index: number, end: number): number {
  let cursor = index;
  let quote = "";
  let depth = 0;
  while (cursor < end) {
    const character = text.charAt(cursor);
    if (quote.length > 0) {
      if (character === "\\") {
        cursor += commentMarkLength;
        continue;
      }
      if (character === quote) {
        quote = "";
      }
      cursor += 1;
      continue;
    }
    if (text.startsWith("/*", cursor)) {
      const commentEnd = text.indexOf("*/", cursor + commentMarkLength);
      cursor = commentEnd === -1 ? end : commentEnd + commentMarkLength;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      cursor += 1;
      continue;
    }
    if (character === "(") {
      depth += 1;
    } else if (character === ")") {
      depth -= 1;
    } else if (depth === 0 && (character === "{" || character === ";" || character === "}")) {
      return cursor;
    }
    cursor += 1;
  }
  return cursor;
}

function skipGap(text: string, index: number, end: number): number {
  let cursor = index;
  while (cursor < end) {
    const character = text.charAt(cursor);
    if (character === " " || character === "\n" || character === "\t" || character === "\r") {
      cursor += 1;
      continue;
    }
    if (text.startsWith("/*", cursor)) {
      const commentEnd = text.indexOf("*/", cursor + commentMarkLength);
      cursor = commentEnd === -1 ? end : commentEnd + commentMarkLength;
      continue;
    }
    break;
  }
  return cursor;
}
