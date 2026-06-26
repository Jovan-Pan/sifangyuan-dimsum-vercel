import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "sfy-secret-key-2026";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "sifangyuan2026";

export function verifyPassword(password: string): boolean {
  return password === ADMIN_PASSWORD;
}

export function createToken(): string {
  return jwt.sign({ role: "admin", iat: Math.floor(Date.now() / 1000) }, JWT_SECRET, {
    expiresIn: "24h",
  });
}

export function verifyToken(token: string): boolean {
  try {
    jwt.verify(token, JWT_SECRET);
    return true;
  } catch {
    return false;
  }
}
