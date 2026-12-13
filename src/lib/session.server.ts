import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";

const COOKIE = "admin_session";
const MAX_AGE = 60 * 60 * 24 * 7;

function secret(): string {
  const value = process.env["SESSION_SECRET"];
  if (!value || value.length < 16) throw new Error("SESSION_SECRET is missing or too short");
  return value;
}

const sign = (payload: string) =>
  createHmac("sha256", secret()).update(payload).digest("base64url");

const sha = (value: string) => createHash("sha256").update(value).digest();

/** Constant-time comparison of the submitted password with ADMIN_PASSWORD. */
export function checkPassword(candidate: string): boolean {
  const expected = process.env["ADMIN_PASSWORD"];
  if (!expected) return false;
  return timingSafeEqual(sha(candidate), sha(expected));
}

export function startSession(): void {
  const expires = String(Date.now() + MAX_AGE * 1000);
  setCookie(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export function endSession(): void {
  deleteCookie(COOKIE, { path: "/" });
}

export function isAdmin(): boolean {
  const raw = getCookie(COOKIE);
  if (!raw) return false;
  const [expires = "", mac = ""] = raw.split(".");
  const expected = Buffer.from(sign(expires));
  const given = Buffer.from(mac);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
  return Number(expires) > Date.now();
}
