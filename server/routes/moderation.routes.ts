// ============================================================
//  Rotas de MODERAÇÃO
//   - Palavras banidas  → SOMENTE admin
//   - Listar posts para moderar → prefeitura/equipe (admin + secretaria)
//   - Log de erros (anti-erro) → admin
// ============================================================
import { Router } from "express";
import { db } from "../db.js";
import { requireAuth, requireAdmin, requireStaff, optionalAuth, type AuthRequest } from "../auth.js";
import { logError } from "../lib/errorlog.js";

export const moderationRouter = Router();

// ---- Palavras banidas (somente ADM) ----
moderationRouter.get("/api/banned-words", requireAuth, requireAdmin, (_req, res) => {
  res.json({ words: db.prepare("SELECT b.*, u.username FROM banned_words b LEFT JOIN users u ON u.id=b.criado_por ORDER BY b.palavra").all() });
});
moderationRouter.post("/api/banned-words", requireAuth, requireAdmin, (req: AuthRequest, res) => {
  const palavra = String(req.body?.palavra ?? "").trim().toLowerCase();
  if (!palavra) return res.status(400).json({ error: "Informe a palavra" });
  try { db.prepare("INSERT INTO banned_words (palavra, criado_por) VALUES (?,?)").run(palavra, req.user!.id); }
  catch { return res.status(409).json({ error: "Palavra já cadastrada" }); }
  res.status(201).json({ ok: true });
});
moderationRouter.delete("/api/banned-words/:id", requireAuth, requireAdmin, (req, res) => {
  db.prepare("DELETE FROM banned_words WHERE id=?").run(req.params.id);
  res.json({ ok: true });
});

// ---- Posts para moderação (prefeitura + equipes) ----
moderationRouter.get("/api/admin/posts", requireAuth, requireStaff, (_req, res) => {
  const rows = db.prepare(`SELECT p.*, u.username, g.nome AS grupo,
      (SELECT COUNT(*) FROM post_comments c WHERE c.post_id=p.id) AS comentarios,
      (SELECT COUNT(*) FROM post_likes l WHERE l.post_id=p.id) AS likes
    FROM community_posts p JOIN users u ON u.id=p.usuario_id JOIN community_groups g ON g.id=p.group_id
    ORDER BY p.data_hora DESC LIMIT 100`).all();
  res.json({ posts: rows });
});

// ---- Log de erros (anti-erro / recall) ----
// Qualquer cliente pode reportar uma falha; só o admin lê e resolve.
moderationRouter.post("/api/errors", optionalAuth, (req: AuthRequest, res) => {
  const { contexto, mensagem, stack } = req.body ?? {};
  if (mensagem) logError("client", contexto ?? "", String(mensagem), stack ?? null, req.user?.id);
  res.status(201).json({ ok: true });
});
moderationRouter.get("/api/errors", requireAuth, requireAdmin, (_req, res) => {
  res.json({ errors: db.prepare("SELECT * FROM error_logs ORDER BY resolvido ASC, data_hora DESC LIMIT 200").all() });
});
moderationRouter.post("/api/errors/:id/resolver", requireAuth, requireAdmin, (req, res) => {
  db.prepare("UPDATE error_logs SET resolvido=1 WHERE id=?").run(req.params.id);
  res.json({ ok: true });
});
// Marca todos os erros pendentes como resolvidos de uma vez (limpeza rápida do painel).
moderationRouter.post("/api/errors/resolver-todos", requireAuth, requireAdmin, (_req, res) => {
  const info = db.prepare("UPDATE error_logs SET resolvido=1 WHERE resolvido=0").run();
  res.json({ ok: true, resolvidos: Number(info.changes) });
});
