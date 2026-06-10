// ============================================================
//  Rotas de PROBLEMAS (reportar, listar, detalhe, confirmar, atualizar)
//  /api/problems...
// ============================================================
import { Router } from "express";
import { all, get, run, h } from "../db.js";
import { SECRETARIA } from "../seed.js";
import { requireAuth, optionalAuth, requireStaff, type AuthRequest } from "../auth.js";
import { STATUS, PRIORIDADES, CATEGORIAS } from "../lib/constants.js";
import { problemWithMeta } from "../lib/helpers.js";
import { broadcast } from "../lib/sse.js";
import { logAudit } from "../lib/audit.js";

export const problemsRouter = Router();

// Listar com filtros (q, categoria, status, prioridade, sort, mine)
problemsRouter.get("/api/problems", optionalAuth, h(async (req: AuthRequest, res) => {
  const { q, categoria, status, prioridade, sort, mine } = req.query as Record<string, string>;
  const where: string[] = ["p.deleted_at IS NULL"]; const params: any[] = [];
  if (q) { where.push("(titulo ILIKE ? OR endereco ILIKE ? OR bairro ILIKE ?)"); const like = `%${q}%`; params.push(like, like, like); }
  if (categoria && CATEGORIAS.includes(categoria)) { where.push("categoria = ?"); params.push(categoria); }
  if (status && STATUS.includes(status)) { where.push("status = ?"); params.push(status); }
  if (prioridade && PRIORIDADES.includes(prioridade)) { where.push("prioridade = ?"); params.push(prioridade); }
  if (mine === "1" && req.user) { where.push("usuario_id = ?"); params.push(req.user.id); }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  let orderSql = "ORDER BY p.data_criacao DESC";
  if (sort === "antigos") orderSql = "ORDER BY p.data_criacao ASC";
  else if (sort === "confirmacoes") orderSql = "ORDER BY contagem_confirmacoes DESC";
  else if (sort === "prioridade") orderSql = "ORDER BY CASE p.prioridade WHEN 'urgente' THEN 4 WHEN 'alta' THEN 3 WHEN 'media' THEN 2 ELSE 1 END DESC, p.data_criacao DESC";

  const rows = await all(`
    SELECT p.*, (SELECT COUNT(*) FROM problem_confirmations c WHERE c.problema_id = p.id) AS contagem_confirmacoes
    FROM problems p ${whereSql} ${orderSql}`, ...params);
  const viewerId = req.user?.id;
  // Quais destes problemas o usuário atual já confirmou (uma consulta só).
  let confirmados = new Set<number>();
  if (viewerId && rows.length) {
    const ids = rows.map((r) => r.id);
    const cs = await all("SELECT problema_id FROM problem_confirmations WHERE usuario_id = ? AND problema_id = ANY(?)", viewerId, ids);
    confirmados = new Set(cs.map((c) => c.problema_id));
  }
  res.json({ problems: rows.map((r) => ({ ...r, confirmado_por_mim: confirmados.has(r.id) })) });
}));

// Detalhe + histórico oficial
problemsRouter.get("/api/problems/:id", optionalAuth, h(async (req: AuthRequest, res) => {
  const row = await get("SELECT * FROM problems WHERE id = ? AND deleted_at IS NULL", req.params.id);
  if (!row) return res.status(404).json({ error: "Problema não encontrado" });
  const updates = await all("SELECT * FROM problem_updates WHERE problema_id = ? ORDER BY data_hora ASC", row.id);
  res.json({ problem: await problemWithMeta(row, req.user?.id), updates });
}));

// Reportar
problemsRouter.post("/api/problems", requireAuth, h(async (req: AuthRequest, res) => {
  const { titulo, descricao, categoria, prioridade, endereco, bairro, latitude, longitude, foto_url } = req.body ?? {};
  if (!titulo || !descricao || !endereco || !bairro) return res.status(400).json({ error: "Preencha título, descrição, endereço e bairro" });
  if (!CATEGORIAS.includes(categoria)) return res.status(400).json({ error: "Categoria inválida" });
  const prio = PRIORIDADES.includes(prioridade) ? prioridade : "media";
  const info = await run(`INSERT INTO problems (titulo, descricao, categoria, status, prioridade, endereco, bairro, latitude, longitude, foto_url, email_relator, usuario_id)
    VALUES (?, ?, ?, 'reportado', ?, ?, ?, ?, ?, ?, ?, ?)`,
    titulo, descricao, categoria, prio, endereco, bairro, latitude ?? null, longitude ?? null, foto_url ?? null, req.user!.email, req.user!.id);
  await run("INSERT INTO problem_updates (problema_id, status_novo, descricao_acao, secretaria_responsavel) VALUES (?, 'reportado', 'Problema reportado por um cidadão.', ?)",
    info.lastId, SECRETARIA[categoria]);
  const row = await get("SELECT * FROM problems WHERE id = ?", info.lastId);
  const full = await problemWithMeta(row, req.user!.id);
  logAudit(req, "criar", "problema", row.id, `${categoria}: ${titulo}`);
  broadcast("problem:new", full);
  res.status(201).json({ problem: full });
}));

// Excluir a PRÓPRIA denúncia (caso o cidadão tenha cometido um erro).
// Regra: só o autor do problema OU a prefeitura (admin) podem apagar.
// SOFT DELETE: marca deleted_at em vez de apagar — vai para a Lixeira e pode
// ser restaurado pela prefeitura. Histórico e confirmações são preservados.
problemsRouter.delete("/api/problems/:id", requireAuth, h(async (req: AuthRequest, res) => {
  const pid = Number(req.params.id);
  const prob = await get("SELECT * FROM problems WHERE id = ? AND deleted_at IS NULL", pid);
  if (!prob) return res.status(404).json({ error: "Problema não encontrado" });
  const ehDono = prob.usuario_id === req.user!.id;
  const ehAdmin = req.user!.role === "admin";
  if (!ehDono && !ehAdmin) return res.status(403).json({ error: "Você só pode excluir as suas próprias denúncias." });
  await run("UPDATE problems SET deleted_at = now_utc() WHERE id = ?", pid);
  logAudit(req, "excluir", "problema", pid, prob.titulo);
  broadcast("problem:delete", { id: pid });
  res.json({ ok: true });
}));

// Confirmar / desconfirmar (upvote) — único por usuário, não no próprio problema
problemsRouter.post("/api/problems/:id/confirm", requireAuth, h(async (req: AuthRequest, res) => {
  const pid = Number(req.params.id);
  const prob = await get("SELECT * FROM problems WHERE id = ? AND deleted_at IS NULL", pid);
  if (!prob) return res.status(404).json({ error: "Problema não encontrado" });
  if (prob.usuario_id === req.user!.id) return res.status(400).json({ error: "Você não pode confirmar o próprio problema" });
  const existing = await get("SELECT 1 FROM problem_confirmations WHERE problema_id = ? AND usuario_id = ?", pid, req.user!.id);
  if (existing) await run("DELETE FROM problem_confirmations WHERE problema_id = ? AND usuario_id = ?", pid, req.user!.id);
  else await run("INSERT INTO problem_confirmations (problema_id, usuario_id) VALUES (?, ?)", pid, req.user!.id);
  const n = ((await get("SELECT COUNT(*) AS n FROM problem_confirmations WHERE problema_id = ?", pid)) as { n: number }).n;
  broadcast("problem:confirm", { id: pid, contagem_confirmacoes: n });
  res.json({ contagem_confirmacoes: n, confirmado_por_mim: !existing });
}));

// Equipe oficial: avançar status + histórico. Secretaria só atua no seu setor.
problemsRouter.post("/api/problems/:id/updates", requireAuth, requireStaff, h(async (req: AuthRequest, res) => {
  const pid = Number(req.params.id);
  const { status_novo, descricao_acao, secretaria_responsavel, prioridade } = req.body ?? {};
  if (!STATUS.includes(status_novo) || !descricao_acao) return res.status(400).json({ error: "Status e descrição obrigatórios" });
  const prob = await get("SELECT * FROM problems WHERE id = ? AND deleted_at IS NULL", pid);
  if (!prob) return res.status(404).json({ error: "Problema não encontrado" });
  if (req.user!.role === "secretaria" && req.user!.setor !== prob.categoria) {
    return res.status(403).json({ error: `Sua secretaria só atende problemas da categoria "${req.user!.setor}".` });
  }
  await run("UPDATE problems SET status = ? WHERE id = ?", status_novo, pid);
  if (prioridade && req.user!.role === "admin" && PRIORIDADES.includes(prioridade)) {
    await run("UPDATE problems SET prioridade = ? WHERE id = ?", prioridade, pid);
  }
  await run("INSERT INTO problem_updates (problema_id, status_novo, descricao_acao, secretaria_responsavel) VALUES (?, ?, ?, ?)",
    pid, status_novo, descricao_acao, secretaria_responsavel || req.user!.username || SECRETARIA[prob.categoria]);
  if (prob.usuario_id) {
    await run("INSERT INTO notifications (usuario_id, problema_id, titulo, mensagem) VALUES (?, ?, ?, ?)",
      prob.usuario_id, pid, "Atualização no seu problema", `"${prob.titulo}" agora está: ${status_novo}`);
  }
  logAudit(req, "editar", "problema", pid, `status → ${status_novo}`);
  broadcast("problem:update", { id: pid, status: status_novo });
  res.json({ ok: true });
}));
