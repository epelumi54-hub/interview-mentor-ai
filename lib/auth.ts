import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";

export const SESSION_COOKIE = "imai_session";
export const ADMIN_COOKIE = "imai_admin";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 days

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 8) {
    throw new Error(
      "SESSION_SECRET is missing or too short. Set it in your .env file (see .env.example)."
    );
  }
  return secret;
}

function sign(value: string): string {
  return crypto.createHmac("sha256", getSecret()).update(value).digest("hex");
}

function timingSafeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// --- Passwords ---

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// --- Session tokens: "<userId>.<expiryEpoch>.<signature>" ---

export function createSessionToken(userId: string): string {
  const expiry = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const payload = `${userId}.${expiry}`;
  const signature = sign(payload);
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expiryStr, signature] = parts;
  const payload = `${userId}.${expiryStr}`;
  const expected = sign(payload);
  if (!timingSafeEqual(signature, expected)) return null;
  const expiry = Number(expiryStr);
  if (!Number.isFinite(expiry) || Date.now() > expiry) return null;
  return userId;
}

export function getUserIdFromRequest(req: NextRequest): string | null {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};

// --- Admin gate: separate signed cookie, checked against ADMIN_PASSWORD ---

export function createAdminToken(): string {
  const expiry = Date.now() + 60 * 60 * 8 * 1000; // 8 hours
  const payload = `admin.${expiry}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyAdminToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [tag, expiryStr, signature] = parts;
  if (tag !== "admin") return false;
  const payload = `${tag}.${expiryStr}`;
  const expected = sign(payload);
  if (!timingSafeEqual(signature, expected)) return false;
  return Date.now() <= Number(expiryStr);
}

export function isAdminRequest(req: NextRequest): boolean {
  return verifyAdminToken(req.cookies.get(ADMIN_COOKIE)?.value);
}

// --- CSRF mitigation ---
// Session/admin cookies are SameSite=Lax, which already blocks the cookie
// from being sent on cross-site form submissions and simple navigations.
// As a second layer, every state-changing request from our own frontend
// sends this custom header -- plain cross-site HTML forms cannot add
// custom headers or a JSON content-type without JavaScript, so requiring
// it rules out classic CSRF form attacks.
const SAME_ORIGIN_HEADER = "x-imai-client";

export function requireSameOrigin(req: NextRequest): boolean {
  return req.headers.get(SAME_ORIGIN_HEADER) === "1";
}
