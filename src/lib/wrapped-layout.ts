// Where each article's block sits in every scene of the Wrapped player. Pure geometry, no DOM.
export type Spot = { x: number; y: number; size: number; tone: 'on' | 'mid' | 'off' };
export type Stage = { width: number; height: number };

// Fills a box with n squares, as large as fit (up to max), left to right from the top.
export function pack(n: number, box: { x: number; y: number; w: number; h: number }, max: number, tone: Spot['tone']): Spot[] {
  if (n === 0) return [];
  let cell = Math.min(max, Math.sqrt((box.w * box.h) / n));
  while (cell > 2 && Math.ceil(n / Math.floor(box.w / cell)) * cell > box.h) cell -= 0.25;
  const cols = Math.max(1, Math.floor(box.w / cell));
  return Array.from({ length: n }, (_, i) => ({ x: box.x + (i % cols) * cell, y: box.y + Math.floor(i / cols) * cell, size: cell * 0.84, tone }));
}

// Places grid cells (in cell units) centred on the stage. Blocks beyond the shape stack on earlier cells.
function shape(cells: [number, number][], n: number, { width, height }: Stage): Spot[] {
  const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const cols = Math.max(...xs) - minX + 1, rows = Math.max(...ys) - minY + 1;
  const cell = Math.min(width / cols, height / rows);
  const left = (width - cols * cell) / 2, top = (height - rows * cell) / 2;
  return Array.from({ length: n }, (_, i) => {
    const [cx, cy] = cells[i % cells.length];
    return { x: left + (cx - minX) * cell, y: top + (cy - minY) * cell, size: cell * 0.84, tone: 'on' };
  });
}

const digits: Record<string, string[]> = {
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
};
function yearCells(stacked: boolean): [number, number][] {
  const cells: [number, number][] = [];
  '2026'.split('').forEach((digit, d) => {
    const dx = stacked ? (d % 2) * 6 : d * 6, dy = stacked ? Math.floor(d / 2) * 8 : 0;
    digits[digit].forEach((row, y) => row.split('').forEach((bit, x) => {
      if (bit === '1') for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) cells.push([(dx + x) * 2 + sx, (dy + y) * 2 + sy]);
    }));
  });
  return cells;
}
export const year = (n: number, stage: Stage) => shape(yearCells(stage.height > stage.width * 0.62), n, stage);

// The <·> mark from public/brand/mark.svg, drawn with as many cells as there are blocks.
function markCells(n: number): [number, number][] {
  const chevrons = [[[25, 19], [12.5, 32], [25, 45]], [[39, 19], [51.5, 32], [39, 45]]];
  const distance = (px: number, py: number, [ax, ay]: number[], [bx, by]: number[]) => {
    const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay));
  };
  let best: [number, number][] = [];
  for (let unit = 2.4; unit > 0.8; unit -= 0.02) {
    const cells: [number, number][] = [];
    const half = Math.ceil(24 / unit);
    for (let gy = -half; gy <= half; gy++) for (let gx = -half; gx <= half; gx++) {
      const px = 32 + gx * unit, py = 32 + gy * unit;
      const inside = Math.hypot(px - 32, py - 32) <= 4.6
        || chevrons.some(([a, b, c]) => Math.min(distance(px, py, a, b), distance(px, py, b, c)) <= 2.6);
      if (inside) cells.push([gx, gy]);
    }
    if (cells.length > n) break;
    best = cells;
  }
  return best;
}
export const mark = (n: number, stage: Stage) => shape(markCells(n), n, stage);

// One large tile per issue; every article of an issue waits on the same spot.
export function tileGrid(count: number, { width, height }: Stage) {
  const cols = width > height * 1.9 ? 8 : width > height * 1.1 ? 6 : 4;
  const rows = Math.ceil(count / cols);
  const cell = Math.min(width / cols, height / rows);
  const left = (width - cols * cell) / 2, top = (height - rows * cell) / 2;
  return Array.from({ length: count }, (_, i) => ({ x: left + (i % cols) * cell, y: top + Math.floor(i / cols) * cell, size: cell * 0.86 }));
}

export const axisHeight = 26;
// One column per issue, one block per article.
export function columnGrid(counts: number[], { width, height }: Stage) {
  const cell = Math.min(width / counts.length, (height - axisHeight) / Math.max(...counts));
  const left = (width - counts.length * cell) / 2;
  return { cell, left, at: (column: number, row: number) => ({ x: left + column * cell, y: height - axisHeight - (row + 1) * cell, size: cell * 0.84 }) };
}

export const floor = (n: number, { width, height }: Stage, tone: Spot['tone'] = 'off') => {
  const h = Math.min(52, height * 0.13);
  return pack(n, { x: 0, y: height - h, w: width, h }, 14, tone);
};
