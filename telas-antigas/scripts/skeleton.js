/**
 * @schema 2.11
 * @input variant: enum("tabela", "cards", "quadro", "documento", "formulario") = "tabela"
 * @input rows: number = 5
 * @input columns: number = 4
 * @input dark: boolean = true
 * @input gap: number = 12
 */
const dark = pencil.input.dark;
const gap = pencil.input.gap;
const rows = Math.max(1, Math.floor(pencil.input.rows));
const cols = Math.max(1, Math.floor(pencil.input.columns));
const block = dark ? "#2A3032" : "#E1E5DF";
const surface = dark ? "#1E2326" : "#FFFFFF";
const page = dark ? "#0E1113" : "#F7F8F4";
const W = pencil.width;
const H = pencil.height;
const nodes = [];

function bar(name, x, y, w, h, parent) {
  nodes.push({ type: "frame", name, x, y, width: w, height: h, fill: block, cornerRadius: 5, ...(parent ? { parent } : {}) });
}

nodes.push({ type: "frame", name: "Skeleton fundo", x: 0, y: 0, width: W, height: H, fill: page, cornerRadius: 0 });

const headerH = 28;
const top = 16;
bar("Skeleton título", top, top, Math.min(W * 0.4, 320), headerH);

let y = top + headerH + gap + 6;

if (pencil.input.variant === "quadro") {
  const colW = (W - top * 2 - gap * (cols - 1)) / cols;
  for (let c = 0; c < cols; c++) {
    const cx = top + c * (colW + gap);
    bar("Skeleton coluna " + (c + 1), cx, y, colW, 14);
    for (let r = 0; r < Math.min(rows, 3); r++) {
      const cy = y + 26 + r * 76;
      nodes.push({ type: "frame", name: "Skeleton cartão " + (c + 1) + "-" + (r + 1), x: cx, y: cy, width: colW, height: 64, fill: surface, cornerRadius: 8 });
      bar("Skeleton linha " + (c + 1) + "-" + (r + 1), cx + 10, cy + 12, colW - 20, 12);
      bar("Skeleton valor " + (c + 1) + "-" + (r + 1), cx + 10, cy + 32, Math.max(32, colW * 0.35), 12);
    }
  }
} else if (pencil.input.variant === "cards") {
  const perRow = W > 700 ? 3 : 1;
  const cardW = (W - top * 2 - gap * (perRow - 1)) / perRow;
  const cardH = 168;
  for (let r = 0; r < Math.ceil(rows / perRow); r++) {
    for (let c = 0; c < perRow; c++) {
      if (r * perRow + c >= rows) break;
      const cx = top + c * (cardW + gap);
      const cy = y + r * (cardH + gap);
      nodes.push({ type: "frame", name: "Skeleton card " + (r * perRow + c + 1), x: cx, y: cy, width: cardW, height: cardH, fill: surface, cornerRadius: 10 });
      bar("Skeleton imagem " + (r * perRow + c + 1), cx + 12, cy + 12, cardW - 24, 78);
      bar("Skeleton linha " + (r * perRow + c + 1), cx + 12, cy + 102, cardW - 60, 14);
      bar("Skeleton texto " + (r * perRow + c + 1), cx + 12, cy + 126, cardW - 24, 11);
    }
  }
} else if (pencil.input.variant === "documento") {
  for (let r = 0; r < rows; r++) {
    const w = r % 3 === 2 ? W * 0.55 : W - top * 2;
    bar("Skeleton parágrafo " + (r + 1), top, y, w, 12);
    y += 12 + gap;
  }
} else if (pencil.input.variant === "formulario") {
  for (let r = 0; r < rows; r++) {
    bar("Skeleton rótulo " + (r + 1), top, y, 120, 11);
    nodes.push({ type: "frame", name: "Skeleton campo " + (r + 1), x: top, y: y + 20, width: W - top * 2, height: 40, fill: surface, stroke: block, strokeWidth: 1, cornerRadius: 8 });
    y += 20 + 40 + gap;
  }
} else {
  const rowH = 64;
  for (let r = 0; r < rows; r++) {
    const ry = y + r * (rowH + gap);
    nodes.push({ type: "frame", name: "Skeleton linha " + (r + 1), x: top, y: ry, width: W - top * 2, height: rowH, fill: surface, cornerRadius: 8 });
    bar("Skeleton miniatura " + (r + 1), top + 12, ry + 12, 48, 40);
    bar("Skeleton título " + (r + 1), top + 74, ry + 16, Math.min(W * 0.45, 260), 14);
    bar("Skeleton apoio " + (r + 1), top + 74, ry + 38, Math.min(W * 0.3, 180), 11);
  }
}

return nodes;
