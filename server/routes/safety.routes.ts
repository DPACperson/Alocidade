// ============================================================
//  Rotas de SEGURANÇA — denúncias de insegurança + rank de violência
//  /api/safety/...
// ============================================================
import { Router } from "express";
import { all, get, run, h, BAIRROS_VR } from "../db.js";
import { requireAuth, optionalAuth, type AuthRequest } from "../auth.js";
import { assertClean } from "../lib/moderation.js";
import { logAudit } from "../lib/audit.js";

export const safetyRouter = Router();

// Listar denúncias (respeitando o anonimato de quem pediu)
safetyRouter.get("/api/safety/reports", optionalAuth, h(async (req: AuthRequest, res) => {
  const { bairro } = req.query as Record<string, string>;
  const where = bairro ? "WHERE s.deleted_at IS NULL AND s.bairro=?" : "WHERE s.deleted_at IS NULL";
  const rows = await all(`SELECT s.*, u.username FROM safety_reports s LEFT JOIN users u ON u.id=s.usuario_id ${where} ORDER BY s.data_hora DESC`, ...(bairro ? [bairro] : []));
  res.json({ reports: rows.map((r) => ({ ...r, username: r.anonimo ? null : r.username })) });
}));

// Criar denúncia (passa pelo filtro de palavras banidas)
safetyRouter.post("/api/safety/reports", requireAuth, h(async (req: AuthRequest, res) => {
  const { bairro, tipo, descricao, gravidade, latitude, longitude, anonimo } = req.body ?? {};
  if (!bairro || !tipo || !descricao) return res.status(400).json({ error: "Preencha bairro, tipo e descrição." });
  if (!BAIRROS_VR.some((b) => b.nome === bairro)) return res.status(400).json({ error: "Bairro fora de Volta Redonda" });
  await assertClean(descricao);
  const grav = ["baixa", "media", "alta"].includes(gravidade) ? gravidade : "media";
  const info = await run(`INSERT INTO safety_reports (usuario_id, bairro, tipo, descricao, gravidade, latitude, longitude, anonimo)
    VALUES (?,?,?,?,?,?,?,?)`, req.user!.id, bairro, tipo, descricao, grav, latitude ?? null, longitude ?? null, anonimo ? 1 : 0);
  logAudit(req, "criar", "denuncia_seguranca", info.lastId, `${tipo} em ${bairro}`);
  res.status(201).json({ id: info.lastId });
}));

// Excluir a PRÓPRIA denúncia de insegurança (erro/arrependimento) — autor ou admin.
safetyRouter.delete("/api/safety/reports/:id", requireAuth, h(async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const rep = await get("SELECT * FROM safety_reports WHERE id = ? AND deleted_at IS NULL", id);
  if (!rep) return res.status(404).json({ error: "Denúncia não encontrada" });
  if (rep.usuario_id !== req.user!.id && req.user!.role !== "admin") {
    return res.status(403).json({ error: "Você só pode excluir as suas próprias denúncias." });
  }
  await run("UPDATE safety_reports SET deleted_at = now_utc() WHERE id = ?", id);
  logAudit(req, "excluir", "denuncia_seguranca", id, rep.tipo);
  res.json({ ok: true });
}));

// Rank de violência por bairro (pontuação ponderada pela gravidade)
safetyRouter.get("/api/safety/ranking", h(async (_req, res) => {
  const rows = await all(`SELECT bairro, COUNT(*) total,
      SUM(CASE gravidade WHEN 'alta' THEN 4 WHEN 'media' THEN 2 ELSE 1 END) AS score,
      SUM(CASE WHEN gravidade='alta' THEN 1 ELSE 0 END) AS graves
    FROM safety_reports WHERE deleted_at IS NULL GROUP BY bairro ORDER BY score DESC`);
  const maxScore = Math.max(1, ...rows.map((r) => r.score));
  res.json({
    ranking: rows.map((r) => ({ ...r, indice: Math.round((r.score / maxScore) * 100), nivel: r.score >= maxScore * 0.66 ? "alto" : r.score >= maxScore * 0.33 ? "medio" : "baixo" })),
  });
}));
