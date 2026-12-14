/** Pure game rules, kept apart from the screens so they can be tested. */

// ---- 2048 ------------------------------------------------------------------------------
export type Board = number[][];
export type Direction = "left" | "right" | "up" | "down";

export const emptyBoard = (): Board => Array.from({ length: 4 }, () => Array<number>(4).fill(0));

export function slideRow(row: number[]): { row: number[]; score: number } {
  const tiles = row.filter((v) => v !== 0);
  const out: number[] = [];
  let score = 0;
  for (let i = 0; i < tiles.length; i++) {
    const v = tiles[i]!;
    if (tiles[i + 1] === v) {
      out.push(v * 2);
      score += v * 2;
      i++;
    } else out.push(v);
  }
  while (out.length < row.length) out.push(0);
  return { row: out, score };
}

const rotate = (b: Board): Board => b[0]!.map((_, c) => b.map((row) => row[c]!).reverse());

export function move(
  board: Board,
  dir: Direction,
): { board: Board; score: number; moved: boolean } {
  // Rotate so that every direction becomes a slide to the left, then rotate back.
  const turns = { left: 0, down: 1, right: 2, up: 3 }[dir];
  let b = board.map((r) => [...r]);
  for (let i = 0; i < turns; i++) b = rotate(b);
  let score = 0;
  b = b.map((row) => {
    const r = slideRow(row);
    score += r.score;
    return r.row;
  });
  for (let i = 0; i < (4 - turns) % 4; i++) b = rotate(b);
  const moved = b.some((row, r) => row.some((v, c) => v !== board[r]![c]));
  return { board: b, score, moved };
}

export function addTile(board: Board, rng: () => number = Math.random): Board {
  const free: [number, number][] = [];
  board.forEach((row, r) => row.forEach((v, c) => v === 0 && free.push([r, c])));
  if (!free.length) return board;
  const [r, c] = free[Math.floor(rng() * free.length)]!;
  const next = board.map((row) => [...row]);
  next[r]![c] = rng() < 0.9 ? 2 : 4;
  return next;
}

export const hasMoves = (board: Board) =>
  (["left", "right", "up", "down"] as const).some((d) => move(board, d).moved);

// ---- Minesweeper -----------------------------------------------------------------------
export type Cell = { mine: boolean; open: boolean; flag: boolean; n: number };
export type Field = Cell[][];

export const blankField = (rows: number, cols: number): Field =>
  Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ mine: false, open: false, flag: false, n: 0 })),
  );

const neighbours = (rows: number, cols: number, r: number, c: number) => {
  const out: [number, number][] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++)
      if ((dr || dc) && r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols)
        out.push([r + dr, c + dc]);
  return out;
};

/** Mines are placed after the first click, never on or next to it. */
export function plantMines(
  rows: number,
  cols: number,
  mines: number,
  safe: [number, number],
  rng: () => number = Math.random,
): Field {
  const field = blankField(rows, cols);
  const forbidden = new Set([
    `${safe[0]},${safe[1]}`,
    ...neighbours(rows, cols, safe[0], safe[1]).map(([r, c]) => `${r},${c}`),
  ]);
  let placed = 0;
  while (placed < mines) {
    const r = Math.floor(rng() * rows);
    const c = Math.floor(rng() * cols);
    if (field[r]![c]!.mine || forbidden.has(`${r},${c}`)) continue;
    field[r]![c]!.mine = true;
    placed++;
  }
  field.forEach((row, r) =>
    row.forEach(
      (cell, c) =>
        (cell.n = neighbours(rows, cols, r, c).filter(([a, b]) => field[a]![b]!.mine).length),
    ),
  );
  return field;
}

export function reveal(field: Field, r0: number, c0: number): Field {
  const rows = field.length;
  const cols = field[0]!.length;
  const next = field.map((row) => row.map((cell) => ({ ...cell })));
  const stack: [number, number][] = [[r0, c0]];
  while (stack.length) {
    const [r, c] = stack.pop()!;
    const cell = next[r]![c]!;
    if (cell.open || cell.flag) continue;
    cell.open = true;
    if (cell.n === 0 && !cell.mine) neighbours(rows, cols, r, c).forEach((p) => stack.push(p));
  }
  return next;
}

export const hasWon = (field: Field) => field.every((row) => row.every((c) => c.mine || c.open));
