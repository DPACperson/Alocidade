// ============================================================
//  Auditoria — registra ações sensíveis na tabela audit_logs.
//  Uma linha = uma ação (login, logout, criação, edição, exclusão,
//  troca de cargo, acesso negado…). Nunca derruba a resposta:
//  o INSERT roda em segundo plano ("fire and forget").
// ============================================================
import { run } from "../db.js";
import type { AuthRequest } from "../auth.js";

export type AuditAction =
  | "login" | "login_falho" | "logout" | "acesso_negado"
  | "criar" | "editar" | "excluir" | "restaurar" | "excluir_definitivo"
  | "alterar_cargo";

// IP do cliente respeitando proxies (Capacitor/produção atrás de proxy).
export function clientIp(req: AuthRequest): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd) return fwd.split(",")[0].trim();
  return req.socket?.remoteAddress || "desconhecido";
}

export function logAudit(
  req: AuthRequest | null,
  acao: AuditAction,
  entidade: string,
  entidadeId?: number | bigint | string | null,
  detalhes?: string | null,
) {
  run(
    `INSERT INTO audit_logs (usuario_id, usuario_nome, acao, entidade, entidade_id, detalhes, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    req?.user?.id ?? null,
    req?.user?.username ?? null,
    acao,
    entidade,
    entidadeId != null ? String(entidadeId) : null,
    detalhes ?? null,
    req ? clientIp(req) : null,
  ).catch(() => { /* auditoria nunca pode quebrar a aplicação */ });
}
