import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { database } from "./database.ts";

const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: string,
  keyLength: number,
) => Promise<Buffer>;

export type StaffRole = "ADMIN" | "STAFF";
export type StaffUser = {
  id: number;
  fullName: string;
  email: string;
  role: StaffRole;
  isActive: boolean;
};

export const sessionCookieName = "wild_fig_session";
export const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("base64url");
  const derivedKey = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${derivedKey.toString("base64url")}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [algorithm, salt, encodedKey] = storedHash.split("$");
  if (algorithm !== "scrypt" || !salt || !encodedKey) return false;

  const expectedKey = Buffer.from(encodedKey, "base64url");
  const actualKey = await scrypt(password, salt, expectedKey.length);
  return expectedKey.length === actualKey.length && timingSafeEqual(expectedKey, actualKey);
}

export function newSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function readSessionCookie(request: Request): string | undefined {
  const header = request.headers.cookie;
  if (!header) return undefined;

  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0 || part.slice(0, separator).trim() !== sessionCookieName) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export const requireStaff: RequestHandler = (request: Request, response: Response, next: NextFunction) => {
  const token = readSessionCookie(request);
  if (!token) {
    response.status(401).json({ error: "Sign in to continue." });
    return;
  }

  const session = database.prepare(`
    SELECT s.id, s.full_name AS fullName, s.email, s.role, s.is_active AS isActive,
           ss.expires_at AS expiresAt
    FROM staff_sessions ss
    JOIN staff s ON s.id = ss.staff_id
    WHERE ss.token_hash = ?
  `).get(hashSessionToken(token)) as (Omit<StaffUser, "isActive"> & { isActive: number; expiresAt: number }) | undefined;

  if (!session || session.expiresAt <= Date.now() || !session.isActive) {
    database.prepare("DELETE FROM staff_sessions WHERE token_hash = ?").run(hashSessionToken(token));
    response.status(401).json({ error: "Your session has expired. Please sign in again." });
    return;
  }

  response.locals.staff = {
    id: session.id,
    fullName: session.fullName,
    email: session.email,
    role: session.role,
    isActive: Boolean(session.isActive),
  } satisfies StaffUser;
  next();
};

export const requireAdmin: RequestHandler = (_request, response, next) => {
  const staff = response.locals.staff as StaffUser | undefined;
  if (staff?.role !== "ADMIN") {
    response.status(403).json({ error: "Administrator access is required." });
    return;
  }
  next();
};

export function setSessionCookie(response: Response, token: string): void {
  response.cookie(sessionCookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api",
    maxAge: sessionDurationMs,
  });
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(sessionCookieName, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api",
  });
}
