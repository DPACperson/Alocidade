// ============================================================
//  Rotas de SUPORTE — caixa de sugestões / ajuda / suporte
//  /api/support...
// ============================================================
import { Router } from "express";
import { all, get, run, h } from "../db.js";
import { requireAuth, requireAdmin, type AuthRequest } from "../auth.js";
import { assertClean } from "../lib/moderation.js";

export const supportRouter = Router();

// Admin vê todos os chamados; cidadão vê só os seus.
supportRouter.get("/api/support", requireAuth, h(async (req: AuthRequest, res) => {
  const rows = req.user!.role === "admin"
    ? await all("SELECT t.*, u.username FROM support_tickets t LEFT JOIN users u ON u.id=t.usuario_id ORDER BY (t.status='aberto') DESC, t.data_hora DESC")
    : await all("SELECT * FROM support_tickets WHERE usuario_id=? ORDER BY data_hora DESC", req.user!.id);
  res.json({ tickets: rows });
}));

supportRouter.post("/api/support", requireAuth, h(async (req: AuthRequest, res) => {
  const { tipo, assunto, mensagem } = req.body ?? {};
  if (!assunto || !mensagem) return res.status(400).json({ error: "Preencha assunto e mensagem." });
  await assertClean(assunto, mensagem);
  const t = ["sugestao", "ajuda", "suporte", "bug"].includes(tipo) ? tipo : "sugestao";
  const info = await run("INSERT INTO support_tickets (usuario_id, tipo, assunto, mensagem) VALUES (?,?,?,?)", req.user!.id, t, assunto, mensagem);
  res.status(201).json({ id: info.lastId });
}));

// Admin responde um chamado (e notifica o autor)
supportRouter.post("/api/support/:id/responder", requireAuth, requireAdmin, h(async (req: AuthRequest, res) => {
  const { resposta, status } = req.body ?? {};
  const st = ["aberto", "respondido", "fechado"].includes(status) ? status : "respondido";
  await run("UPDATE support_tickets SET resposta=COALESCE(?, resposta), status=? WHERE id=?", resposta ?? null, st, req.params.id);
  const t = await get("SELECT * FROM support_tickets WHERE id=?", req.params.id);
  if (t?.usuario_id && resposta) {
    await run("INSERT INTO notifications (usuario_id, titulo, mensagem) VALUES (?,?,?)", t.usuario_id, "Resposta do suporte", `Seu chamado "${t.assunto}" foi respondido.`);
  }
  res.json({ ok: true });
}));
