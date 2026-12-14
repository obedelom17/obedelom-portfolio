import { describe, expect, it } from "vitest";
import { evaluate, formatNumber, tryCalculate } from "@/lib/calc";
import {
  addTile,
  emptyBoard,
  hasMoves,
  move,
  plantMines,
  reveal,
  slideRow,
  hasWon,
  blankField,
} from "@/lib/games";
import { childrenOf, resolvePath, seedTree, uniqueName } from "@/lib/vfs";

describe("calculator", () => {
  it("follows operator precedence and handles functions", () => {
    expect(evaluate("2+3*4")).toBe(14);
    expect(evaluate("(2+3)*4")).toBe(20);
    expect(evaluate("2^3^2")).toBe(512);
    expect(evaluate("sqrt(16)+3!")).toBe(10);
    expect(evaluate("50%")).toBe(0.5);
    expect(evaluate("sin(90)", { degrees: true })).toBeCloseTo(1);
    expect(evaluate("2pi")).toBeCloseTo(Math.PI * 2);
  });
  it("rejects bad input instead of evaluating it", () => {
    expect(() => evaluate("2+")).toThrow();
    expect(() => evaluate("alert(1)")).toThrow();
    expect(tryCalculate("hello world")).toBeNull();
    expect(tryCalculate("12*12")).toBe("144");
    expect(formatNumber(0.1 + 0.2)).toBe("0.3");
  });
});

describe("2048", () => {
  it("merges each pair once", () => {
    expect(slideRow([2, 2, 2, 2]).row).toEqual([4, 4, 0, 0]);
    expect(slideRow([2, 2, 4, 0])).toEqual({ row: [4, 4, 0, 0], score: 4 });
    expect(slideRow([0, 2, 0, 2]).row).toEqual([4, 0, 0, 0]);
  });
  it("moves in every direction", () => {
    const b = emptyBoard();
    b[0]![0] = 2;
    b[0]![1] = 2;
    expect(move(b, "left").board[0]).toEqual([4, 0, 0, 0]);
    expect(move(b, "right").board[0]).toEqual([0, 0, 0, 4]);
    expect(move(b, "down").board[3]).toEqual([2, 2, 0, 0]);
    expect(move(b, "up").moved).toBe(false);
  });
  it("detects a stuck board and adds tiles", () => {
    const stuck = [
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ];
    expect(hasMoves(stuck)).toBe(false);
    expect(
      addTile(emptyBoard(), () => 0)
        .flat()
        .filter(Boolean),
    ).toEqual([2]);
  });
});

describe("minesweeper", () => {
  it("keeps the first click and its neighbours free of mines", () => {
    const f = plantMines(9, 9, 10, [4, 4]);
    expect(f.flat().filter((c) => c.mine)).toHaveLength(10);
    for (let r = 3; r <= 5; r++) for (let c = 3; c <= 5; c++) expect(f[r]![c]!.mine).toBe(false);
  });
  it("opens a connected empty area and wins when every safe cell is open", () => {
    const f = blankField(3, 3);
    expect(
      reveal(f, 1, 1)
        .flat()
        .every((c) => c.open),
    ).toBe(true);
    expect(hasWon(reveal(f, 0, 0))).toBe(true);
  });
});

describe("virtual file system", () => {
  it("resolves relative paths and avoids name clashes", () => {
    const tree = seedTree();
    expect(resolvePath(tree, "documents", "hello.js")?.id).toBe("hello");
    expect(resolvePath(tree, "documents", "../Pictures")?.id).toBe("pictures");
    expect(resolvePath(tree, "documents", "/Documents/Bienvenue.md")?.id).toBe("welcome");
    expect(resolvePath(tree, "documents", "nothing")).toBeNull();
    expect(uniqueName(tree, "documents", "hello.js")).toBe("hello (2).js");
    expect(childrenOf(tree, "documents").map((n) => n.name)).toContain("Idees.txt");
  });
});
