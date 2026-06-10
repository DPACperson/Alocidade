import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { logAudit } from "./lib/audit.js";

const JWT_SECRET = process.env.JWT_SECRET || "alo-cidade-dev-secret-change-me";
const JWT_EXPIRES = "7d";

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  role: string;          // cidadao | secretaria | admin
  is_super?: number;     // 1 = Super Admin (único que altera cargos críticos)
  setor?: string | null; // categoria atendida (secretaria)
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export function signToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

// Exige autenticação válida
export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token ausente" });
  }
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET) as AuthUser;
    next();
  } catch {
    return res.status(401).json({ error: "Token inválido ou expirado" });
  }
}

// Anexa o usuário se houver token, mas não bloqueia
export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    try {
      req.user = jwt.verify(header.slice(7), JWT_SECRET) as AuthUser;
    } catch {
      /* ignora token inválido */
    }
  }
  next();
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== "admin") {
    logAudit(req, "acesso_negado", "rota_admin", req.path, "tentou acessar área da prefeitura");
    return res.status(403).json({ error: "Acesso restrito à prefeitura" });
  }
  next();
}

// Super Admin — único que pode alterar cargos críticos (admins/super).
export function requireSuperAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== "admin" || !req.user?.is_super) {
    logAudit(req, "acesso_negado", "rota_superadmin", req.path, "tentou ação restrita ao Super Admin");
    return res.status(403).json({ error: "Ação restrita ao Super Administrador" });
  }
  next();
}

// Admin ou Secretaria (equipe oficial)
export function requireStaff(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== "admin" && req.user?.role !== "secretaria") {
    logAudit(req, "acesso_negado", "rota_staff", req.path, "tentou acessar área da equipe");
    return res.status(403).json({ error: "Acesso restrito à equipe oficial" });
  }
  next();
}
