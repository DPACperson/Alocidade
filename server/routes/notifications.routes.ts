// ============================================================
//  Rotas de NOTIFICAÇÕES
//  Listar, marcar 1 como lida, marcar todas, apagar 1, apagar todas (ignorar)
// ============================================================
import { Router } from "express";
import { all, run, h } from "../db.js";
import { requireAuth, type AuthRequest } from "../auth.js";

export const notificationsRouter = Router();

// Listar minhas notificações (mais recentes primeiro) + quantas não lidas
notificationsRouter.get("/api/notifications", requireAuth, h(async (req: AuthRequest, res) => {
  const rows = await all("SELECT * FROM notifications WHERE usuario_id = ? ORDER BY data_hora DESC", req.user!.id);
  const naoLidas = rows.filter((n) => !n.lida).length;
  res.json({ notifications: rows, nao_lidas: naoLidas });
}));

// Marcar UMA como lida
notificationsRouter.post("/api/notifications/:id/read", requireAuth, h(async (req: AuthRequest, res) => {
  await run("UPDATE notifications SET lida = 1 WHERE id = ? AND usuario_id = ?", req.params.id, req.user!.id);
  res.json({ ok: true });
}));

// Marcar TODAS como lidas
notificationsRouter.post("/api/notifications/read-all", requireAuth, h(async (req: AuthRequest, res) => {
  await run("UPDATE notifications SET lida = 1 WHERE usuario_id = ?", req.user!.id);
  res.json({ ok: true });
}));

// Apagar UMA (ignorar)
notificationsRouter.delete("/api/notifications/:id", requireAuth, h(async (req: AuthRequest, res) => {
  await run("DELETE FROM notifications WHERE id = ? AND usuario_id = ?", req.params.id, req.user!.id);
  res.json({ ok: true });
}));

// Apagar TODAS (limpar / ignorar todas)
notificationsRouter.delete("/api/notifications", requireAuth, h(async (req: AuthRequest, res) => {
  await run("DELETE FROM notifications WHERE usuario_id = ?", req.user!.id);
  res.json({ ok: true });
}));
