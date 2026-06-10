// ============================================================
//  Rotas de ADMINISTRAÇÃO (Prefeitura) — /api/admin/...
//   - Listar usuários e alterar cargos (com hierarquia de permissões)
//   - Lixeira: ver / restaurar / excluir definitivamente (Soft Delete)
//   - Auditoria: histórico de ações sensíveis
//
//  Hierarquia: cidadao < secretaria < admin < admin+Super.
//   • Admin comum: gerencia apenas cidadao <-> secretaria.
//   • Cargos CRÍTICOS (promover/rebaixar admin ou Super) → só Super Admin.
//   • Excluir DEFINITIVAMENTE da lixeira → só Super Admin.
// ============================================================
import { Router } from "express";
import { db } from "../db.js";
import { requireAuth, requireAdmin, requireSuperAdmin, type AuthRequest } from "../auth.js";
import { CATEGORIAS } from "../lib/constants.js";
import { logAudit } from "../lib/audit.js";

export const adminRouter = Router();

const ROLES = ["cidadao", "secretaria", "admin"];

// Listar usuários (painel de administração)
adminRouter.get("/api/admin/users", requireAuth, requireAdmin, (req: AuthRequest, res) => {
  const q = String((req.query.q as string) ?? "").trim();
  const where = q ? "WHERE username LIKE ? OR email LIKE ?" : "";
  const params = q ? [`%${q}%`, `%${q}%`] : [];
  const rows = db.prepare(
    `SELECT id, username, email, role, is_super, setor, foto_url, data_cadastro
       FROM users ${where} ORDER BY is_super DESC, (role='admin') DESC, username ASC LIMIT 200`,
  ).all(...params);
  res.json({ users: rows });
});

// Alterar o cargo (role) de um usuário — com hierarquia de permissões.
adminRouter.post("/api/admin/users/:id/role", requireAuth, requireAdmin, (req: AuthRequest, res) => {
  const uid = Number(req.params.id);
  const { role, setor } = req.body ?? {};
  if (!ROLES.includes(role)) return res.status(400).json({ error: "Cargo inválido (use cidadao, secretaria ou admin)." });

  const alvo = db.prepare("SELECT * FROM users WHERE id = ?").get(uid) as any;
  if (!alvo) return res.status(404).json({ error: "Usuário não encontrado" });

  // Um cargo é CRÍTICO se mexe num admin/Super (atual ou destino). Só o Super pode.
  const critico = alvo.role === "admin" || alvo.is_super || role === "admin";
  if (critico && !req.user!.is_super) {
    logAudit(req, "acesso_negado", "usuario", uid, "admin comum tentou alterar cargo crítico");
    return res.status(403).json({ error: "Apenas o Super Administrador pode alterar cargos da prefeitura." });
  }

  // Ninguém pode rebaixar o Super Admin por aqui (cargo protegido).
  if (alvo.is_super && role !== "admin") {
    return res.status(403).json({ error: "O Super Administrador não pode ser rebaixado." });
  }

  // Não permitir ficar sem nenhum admin no sistema.
  if (alvo.role === "admin" && role !== "admin") {
    const totalAdmins = (db.prepare("SELECT COUNT(*) n FROM users WHERE role='admin'").get() as any).n;
    if (totalAdmins <= 1) return res.status(400).json({ error: "Não é possível remover o único administrador restante." });
  }

  const novoSetor = role === "secretaria" ? (CATEGORIAS.includes(setor) ? setor : null) : null;
  if (role === "secretaria" && !novoSetor) return res.status(400).json({ error: "Escolha o setor (categoria) que a secretaria irá atender." });

  db.prepare("UPDATE users SET role = ?, setor = ? WHERE id = ?").run(role, novoSetor, uid);

  const msgRole = role === "admin" ? "Administrador (Prefeitura)" : role === "secretaria" ? `Secretaria de ${novoSetor}` : "Cidadão";
  db.prepare("INSERT INTO notifications (usuario_id, titulo, mensagem) VALUES (?, ?, ?)")
    .run(uid, "Seu acesso foi atualizado", `Seu perfil agora é: ${msgRole}.`);
  logAudit(req, "alterar_cargo", "usuario", uid, `${alvo.role} → ${role}${novoSetor ? " (" + novoSetor + ")" : ""}`);

  res.json({ ok: true, role, setor: novoSetor });
});

// ---------------- LIXEIRA (Soft Delete) ----------------

// Listar itens excluídos (na lixeira)
adminRouter.get("/api/admin/trash", requireAuth, requireAdmin, (_req, res) => {
  const problemas = db.prepare(
    `SELECT id, titulo, categoria, bairro, deleted_at FROM problems
      WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC LIMIT 200`,
  ).all();
  const denuncias = db.prepare(
    `SELECT id, tipo, bairro, gravidade, deleted_at FROM safety_reports
      WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC LIMIT 200`,
  ).all();
  res.json({ problemas, denuncias });
});

// Restaurar (admin) — devolve o item para a operação
adminRouter.post("/api/admin/trash/:tipo/:id/restore", requireAuth, requireAdmin, (req: AuthRequest, res) => {
  const tabela = req.params.tipo === "problema" ? "problems" : req.params.tipo === "denuncia" ? "safety_reports" : null;
  if (!tabela) return res.status(400).json({ error: "Tipo inválido" });
  const info = db.prepare(`UPDATE ${tabela} SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL`).run(Number(req.params.id));
  if (!info.changes) return res.status(404).json({ error: "Item não está na lixeira" });
  logAudit(req, "restaurar", req.params.tipo, req.params.id, null);
  res.json({ ok: true });
});

// Excluir DEFINITIVAMENTE (só Super Admin) — irreversível
adminRouter.delete("/api/admin/trash/:tipo/:id", requireAuth, requireSuperAdmin, (req: AuthRequest, res) => {
  const tabela = req.params.tipo === "problema" ? "problems" : req.params.tipo === "denuncia" ? "safety_reports" : null;
  if (!tabela) return res.status(400).json({ error: "Tipo inválido" });
  const info = db.prepare(`DELETE FROM ${tabela} WHERE id = ? AND deleted_at IS NOT NULL`).run(Number(req.params.id));
  if (!info.changes) return res.status(404).json({ error: "Item não está na lixeira" });
  logAudit(req, "excluir_definitivo", req.params.tipo, req.params.id, null);
  res.json({ ok: true });
});

// ---------------- AUDITORIA ----------------

// Histórico de ações sensíveis (filtro opcional por ação)
adminRouter.get("/api/admin/audit", requireAuth, requireAdmin, (req: AuthRequest, res) => {
  const acao = String((req.query.acao as string) ?? "").trim();
  const where = acao ? "WHERE acao = ?" : "";
  const params = acao ? [acao] : [];
  const logs = db.prepare(
    `SELECT id, usuario_nome, acao, entidade, entidade_id, detalhes, ip, data_hora
       FROM audit_logs ${where} ORDER BY data_hora DESC LIMIT 200`,
  ).all(...params);
  res.json({ logs });
});
