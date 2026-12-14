/** A small, safe maths parser (no eval): used by the calculator, Spotlight and the terminal. */
export type CalcOptions = { degrees?: boolean };

const FUNCTIONS: Record<string, (x: number, deg: boolean) => number> = {
  sin: (x, d) => Math.sin(d ? (x * Math.PI) / 180 : x),
  cos: (x, d) => Math.cos(d ? (x * Math.PI) / 180 : x),
  tan: (x, d) => Math.tan(d ? (x * Math.PI) / 180 : x),
  asin: (x, d) => (d ? (Math.asin(x) * 180) / Math.PI : Math.asin(x)),
  acos: (x, d) => (d ? (Math.acos(x) * 180) / Math.PI : Math.acos(x)),
  atan: (x, d) => (d ? (Math.atan(x) * 180) / Math.PI : Math.atan(x)),
  log: (x) => Math.log10(x),
  ln: (x) => Math.log(x),
  sqrt: (x) => Math.sqrt(x),
  cbrt: (x) => Math.cbrt(x),
  abs: (x) => Math.abs(x),
  exp: (x) => Math.exp(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  round: (x) => Math.round(x),
};
const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E, tau: Math.PI * 2 };

type Token =
  { type: "num"; value: number } | { type: "id"; value: string } | { type: "op"; value: string };

function tokenize(input: string): Token[] {
  const src = input
    .toLowerCase()
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/π/g, "pi")
    .replace(/√/g, "sqrt")
    .replace(/,/g, ".")
    .replace(/\s+/g, "");
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i] ?? "";
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j] ?? "")) j++;
      const value = Number(src.slice(i, j));
      if (Number.isNaN(value)) throw new Error("Invalid number");
      tokens.push({ type: "num", value });
      i = j;
    } else if (/[a-z]/.test(ch)) {
      let j = i;
      while (j < src.length && /[a-z]/.test(src[j] ?? "")) j++;
      tokens.push({ type: "id", value: src.slice(i, j) });
      i = j;
    } else if ("+-*/^()!%".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
    } else throw new Error(`Unexpected "${ch}"`);
  }
  return tokens;
}

export function evaluate(input: string, options: CalcOptions = {}): number {
  const deg = options.degrees ?? false;
  const tokens = tokenize(input);
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = (v: string) => {
    const tk = peek();
    return tk?.type === "op" && tk.value === v;
  };

  const expr = (): number => {
    let left = term();
    while (isOp("+") || isOp("-")) {
      const op = (tokens[pos++] as { value: string }).value;
      const right = term();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };
  const term = (): number => {
    let left = power();
    for (;;) {
      if (isOp("*") || isOp("/")) {
        const op = (tokens[pos++] as { value: string }).value;
        const right = power();
        left = op === "*" ? left * right : left / right;
      } else if (peek()?.type === "id" || isOp("(") || peek()?.type === "num") {
        left *= power(); // implicit multiplication: 2pi, 3(4+1)
      } else return left;
    }
  };
  const power = (): number => {
    const base = unary();
    if (isOp("^")) {
      pos++;
      return Math.pow(base, power());
    }
    return base;
  };
  const unary = (): number => {
    if (isOp("-")) {
      pos++;
      return -unary();
    }
    if (isOp("+")) {
      pos++;
      return unary();
    }
    return postfix();
  };
  const postfix = (): number => {
    let value = primary();
    for (;;) {
      if (isOp("!")) {
        pos++;
        if (value < 0 || !Number.isInteger(value) || value > 170)
          throw new Error("Invalid factorial");
        let f = 1;
        for (let k = 2; k <= value; k++) f *= k;
        value = f;
      } else if (isOp("%")) {
        pos++;
        value /= 100;
      } else return value;
    }
  };
  const primary = (): number => {
    const tk = tokens[pos++];
    if (!tk) throw new Error("Unexpected end");
    if (tk.type === "num") return tk.value;
    if (tk.type === "op" && tk.value === "(") {
      const value = expr();
      if (!isOp(")")) throw new Error("Missing )");
      pos++;
      return value;
    }
    if (tk.type === "id") {
      const constant = CONSTANTS[tk.value];
      if (constant !== undefined) return constant;
      const fn = FUNCTIONS[tk.value];
      if (!fn) throw new Error(`Unknown "${tk.value}"`);
      const arg = isOp("(") ? primary() : unary();
      return fn(arg, deg);
    }
    throw new Error("Unexpected token");
  };

  const result = expr();
  if (pos < tokens.length) throw new Error("Unexpected token");
  return result;
}

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "Erreur";
  if (Math.abs(n) >= 1e15 || (Math.abs(n) < 1e-9 && n !== 0))
    return n.toExponential(8).replace(/\.?0+e/, "e");
  return String(Number(n.toPrecision(12)));
}

/** Evaluates only when the text looks like arithmetic, so ordinary searches are never mistaken for sums. */
export function tryCalculate(text: string): string | null {
  if (
    !/[0-9]/.test(text) ||
    !/[-+*/^%!×÷()]|sqrt|sin|cos|tan|log|ln|pi/i.test(text) ||
    /^[0-9.\s]+$/.test(text)
  )
    return null;
  try {
    return formatNumber(evaluate(text));
  } catch {
    return null;
  }
}
