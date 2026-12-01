import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";

export const ADMIN_SESSION_COOKIE = "kalango_ops_session";
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60;

const sessions = new Map<string, number>();

function expectedOpsToken() {
  const expected = process.env.OPS_TOKEN;
  if (!expected) {
    throw new ORPCError("FORBIDDEN", {
      message: "Painel desativado: OPS_TOKEN não está configurado no servidor.",
    });
  }
  return expected;
}

export function verifyOpsToken(token: string) {
  const expected = expectedOpsToken();
  const actualBytes = Buffer.from(token);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
    throw new ORPCError("UNAUTHORIZED", { message: "Senha inválida." });
  }
}

export function createOpsSession() {
  expectedOpsToken();
  const token = randomBytes(32).toString("base64url");
  sessions.set(createHash("sha256").update(token).digest("hex"), Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000);
  return token;
}

function cookieValue(headers: Headers) {
  const cookie = headers.get("cookie");
  if (!cookie) return null;
  const prefix = `${ADMIN_SESSION_COOKIE}=`;
  const item = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(prefix));
  return item?.slice(prefix.length) ?? null;
}

export function revokeOpsSession(headers: Headers) {
  const token = cookieValue(headers);
  if (token) sessions.delete(createHash("sha256").update(token).digest("hex"));
}

export function hasOpsSession(headers: Headers, now = Date.now()) {
  const token = cookieValue(headers);
  if (!token) return false;

  const hash = createHash("sha256").update(token).digest("hex");
  const expiresAt = sessions.get(hash);
  if (expiresAt === undefined) return false;
  if (expiresAt <= now) {
    sessions.delete(hash);
    return false;
  }
  return true;
}

function allowedOrigins() {
  const configured = [process.env.WEBSITE_URL, process.env.SITE_URL, process.env.VITE_SITE_URL]
    .filter((url): url is string => Boolean(url))
    .map((url) => new URL(url).origin);

  if (process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test") {
    configured.push("http://localhost:4200", "http://127.0.0.1:4200", "http://localhost");
  }
  return new Set(configured);
}

export function assertAdminOrigin(headers: Headers) {
  const origin = headers.get("origin");
  if (!origin || !allowedOrigins().has(origin)) {
    throw new ORPCError("FORBIDDEN", { message: "Origem não autorizada." });
  }
}

export function assertAdminRequest(headers: Headers) {
  assertAdminOrigin(headers);
  if (!process.env.OPS_TOKEN) {
    throw new ORPCError("FORBIDDEN", {
      message: "Painel desativado: OPS_TOKEN não está configurado no servidor.",
    });
  }
  if (!hasOpsSession(headers)) {
    throw new ORPCError("UNAUTHORIZED", { message: "Sessão expirada. Entre novamente." });
  }
}

export const adminProcedure = base.use(({ context, next }) => {
  assertAdminRequest(context.headers);
  return next();
});
