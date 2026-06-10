// ============================================================
//  Rotas de SUPORTE — caixa de sugestões / ajuda / suporte
//  /api/support...
// ============================================================
import { Router } from "express";
import { db } from "../db.js";
import { requireAuth, requireAdmin, type AuthRequest } from "../auth.js";
import { assertClean } from "../lib/moderation.js";

export const supportRouter = Router();

// Admin vê todos os chamados; cidadão vê só os seus.
supportRouter.get("/api/support", requireAuth, (req: AuthRequest, res) => {
  const rows = req.user!.role === "admin"
    ? db.prepare("SELECT t.*, u.username FROM support_tickets t LEFT JOIN users u ON u.id=t.usuario_id ORDER BY t.status='aberto' DESC, t.data_hora DESC").all()
    : db.prepare("SELECT * FROM support_tickets WHERE usuario_id=? ORDER BY data_hora DESC").all(req.user!.id);
  res.json({ tickets: rows });
});

supportRouter.post("/api/support", requireAuth, (req: AuthRequest, res) => {
  const { tipo, assunto, mensagem } = req.body ?? {};
  if (!assunto || !mensagem) return res.status(400).json({ error: "Preencha assunto e mensagem." });
  assertClean(assunto, mensagem);
  const t = ["sugestao", "ajuda", "suporte", "bug"].includes(tipo) ? tipo : "sugestao";
  const info = db.prepare("INSERT INTO support_tickets (usuario_id, tipo, assunto, mensagem) VALUES (?,?,?,?)").run(req.user!.id, t, assunto, mensagem);
  res.status(201).json({ id: info.lastInsertRowid });
});

// Admin responde um chamado (e notifica o autor)
supportRouter.post("/api/support/:id/responder", requireAuth, requireAdmin, (req: AuthRequest, res) => {
  const { resposta, status } = req.body ?? {};
  const st = ["aberto", "respondido", "fechado"].includes(status) ? status : "respondido";
  db.prepare("UPDATE support_tickets SET resposta=COALESCE(?, resposta), status=? WHERE id=?").run(resposta ?? null, st, req.params.id);
  const t = db.prepare("SELECT * FROM support_tickets WHERE id=?").get(req.params.id) as any;
  if (t?.usuario_id && resposta) {
    db.prepare("INSERT INTO notifications (usuario_id, titulo, mensagem) VALUES (?,?,?)").run(t.usuario_id, "Resposta do suporte", `Seu chamado "${t.assunto}" foi respondido.`);
  }
  res.json({ ok: true });
});
