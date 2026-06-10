// ============================================================
//  Rotas de PROBLEMAS (reportar, listar, detalhe, confirmar, atualizar)
//  /api/problems...
// ============================================================
import { Router } from "express";
import { db } from "../db.js";
import { SECRETARIA } from "../seed.js";
import { requireAuth, optionalAuth, requireStaff, type AuthRequest } from "../auth.js";
import { STATUS, PRIORIDADES, CATEGORIAS } from "../lib/constants.js";
import { problemWithMeta } from "../lib/helpers.js";
import { broadcast } from "../lib/sse.js";
import { logAudit } from "../lib/audit.js";

export const problemsRouter = Router();

// Listar com filtros (q, categoria, status, prioridade, sort, mine)
problemsRouter.get("/api/problems", optionalAuth, (req: AuthRequest, res) => {
  const { q, categoria, status, prioridade, sort, mine } = req.query as Record<string, string>;
  const where: string[] = ["p.deleted_at IS NULL"]; const params: any[] = [];
  if (q) { where.push("(titulo LIKE ? OR endereco LIKE ? OR bairro LIKE ?)"); const like = `%${q}%`; params.push(like, like, like); }
  if (categoria && CATEGORIAS.includes(categoria)) { where.push("categoria = ?"); params.push(categoria); }
  if (status && STATUS.includes(status)) { where.push("status = ?"); params.push(status); }
  if (prioridade && PRIORIDADES.includes(prioridade)) { where.push("prioridade = ?"); params.push(prioridade); }
  if (mine === "1" && req.user) { where.push("usuario_id = ?"); params.push(req.user.id); }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  let orderSql = "ORDER BY p.data_criacao DESC";
  if (sort === "antigos") orderSql = "ORDER BY p.data_criacao ASC";
  else if (sort === "confirmacoes") orderSql = "ORDER BY contagem_confirmacoes DESC";
  else if (sort === "prioridade") orderSql = "ORDER BY CASE p.prioridade WHEN 'urgente' THEN 4 WHEN 'alta' THEN 3 WHEN 'media' THEN 2 ELSE 1 END DESC, p.data_criacao DESC";

  const rows = db.prepare(`
    SELECT p.*, (SELECT COUNT(*) FROM problem_confirmations c WHERE c.problema_id = p.id) AS contagem_confirmacoes
    FROM problems p ${whereSql} ${orderSql}`).all(...params) as any[];
  const viewerId = req.user?.id;
  const data = rows.map((r) => ({
    ...r,
    confirmado_por_mim: viewerId ? !!db.prepare("SELECT 1 FROM problem_confirmations WHERE problema_id = ? AND usuario_id = ?").get(r.id, viewerId) : false,
  }));
  res.json({ problems: data });
});

// Detalhe + histórico oficial
problemsRouter.get("/api/problems/:id", optionalAuth, (req: AuthRequest, res) => {
  const row = db.prepare("SELECT * FROM problems WHERE id = ? AND deleted_at IS NULL").get(req.params.id) as any;
  if (!row) return res.status(404).json({ error: "Problema não encontrado" });
  const updates = db.prepare("SELECT * FROM problem_updates WHERE problema_id = ? ORDER BY data_hora ASC").all(row.id);
  res.json({ problem: problemWithMeta(row, req.user?.id), updates });
});

// Reportar
problemsRouter.post("/api/problems", requireAuth, (req: AuthRequest, res) => {
  const { titulo, descricao, categoria, prioridade, endereco, bairro, latitude, longitude, foto_url } = req.body ?? {};
  if (!titulo || !descricao || !endereco || !bairro) return res.status(400).json({ error: "Preencha título, descrição, endereço e bairro" });
  if (!CATEGORIAS.includes(categoria)) return res.status(400).json({ error: "Categoria inválida" });
  const prio = PRIORIDADES.includes(prioridade) ? prioridade : "media";
  const info = db.prepare(`INSERT INTO problems (titulo, descricao, categoria, status, prioridade, endereco, bairro, latitude, longitude, foto_url, email_relator, usuario_id)
    VALUES (?, ?, ?, 'reportado', ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(titulo, descricao, categoria, prio, endereco, bairro, latitude ?? null, longitude ?? null, foto_url ?? null, req.user!.email, req.user!.id);
  db.prepare("INSERT INTO problem_updates (problema_id, status_novo, descricao_acao, secretaria_responsavel) VALUES (?, 'reportado', 'Problema reportado por um cidadão.', ?)")
    .run(info.lastInsertRowid, SECRETARIA[categoria]);
  const row = db.prepare("SELECT * FROM problems WHERE id = ?").get(info.lastInsertRowid) as any;
  const full = problemWithMeta(row, req.user!.id);
  logAudit(req, "criar", "problema", row.id, `${categoria}: ${titulo}`);
  broadcast("problem:new", full);
  res.status(201).json({ problem: full });
});

// Excluir a PRÓPRIA denúncia (caso o cidadão tenha cometido um erro).
// Regra: só o autor do problema OU a prefeitura (admin) podem apagar.
// SOFT DELETE: marca deleted_at em vez de apagar — vai para a Lixeira e pode
// ser restaurado pela prefeitura. Histórico e confirmações são preservados.
problemsRouter.delete("/api/problems/:id", requireAuth, (req: AuthRequest, res) => {
  const pid = Number(req.params.id);
  const prob = db.prepare("SELECT * FROM problems WHERE id = ? AND deleted_at IS NULL").get(pid) as any;
  if (!prob) return res.status(404).json({ error: "Problema não encontrado" });
  const ehDono = prob.usuario_id === req.user!.id;
  const ehAdmin = req.user!.role === "admin";
  if (!ehDono && !ehAdmin) return res.status(403).json({ error: "Você só pode excluir as suas próprias denúncias." });
  db.prepare("UPDATE problems SET deleted_at = datetime('now') WHERE id = ?").run(pid);
  logAudit(req, "excluir", "problema", pid, prob.titulo);
  broadcast("problem:delete", { id: pid });
  res.json({ ok: true });
});

// Confirmar / desconfirmar (upvote) — único por usuário, não no próprio problema
problemsRouter.post("/api/problems/:id/confirm", requireAuth, (req: AuthRequest, res) => {
  const pid = Number(req.params.id);
  const prob = db.prepare("SELECT * FROM problems WHERE id = ? AND deleted_at IS NULL").get(pid) as any;
  if (!prob) return res.status(404).json({ error: "Problema não encontrado" });
  if (prob.usuario_id === req.user!.id) return res.status(400).json({ error: "Você não pode confirmar o próprio problema" });
  const existing = db.prepare("SELECT 1 FROM problem_confirmations WHERE problema_id = ? AND usuario_id = ?").get(pid, req.user!.id);
  if (existing) db.prepare("DELETE FROM problem_confirmations WHERE problema_id = ? AND usuario_id = ?").run(pid, req.user!.id);
  else db.prepare("INSERT INTO problem_confirmations (problema_id, usuario_id) VALUES (?, ?)").run(pid, req.user!.id);
  const n = (db.prepare("SELECT COUNT(*) AS n FROM problem_confirmations WHERE problema_id = ?").get(pid) as { n: number }).n;
  broadcast("problem:confirm", { id: pid, contagem_confirmacoes: n });
  res.json({ contagem_confirmacoes: n, confirmado_por_mim: !existing });
});

// Equipe oficial: avançar status + histórico. Secretaria só atua no seu setor.
problemsRouter.post("/api/problems/:id/updates", requireAuth, requireStaff, (req: AuthRequest, res) => {
  const pid = Number(req.params.id);
  const { status_novo, descricao_acao, secretaria_responsavel, prioridade } = req.body ?? {};
  if (!STATUS.includes(status_novo) || !descricao_acao) return res.status(400).json({ error: "Status e descrição obrigatórios" });
  const prob = db.prepare("SELECT * FROM problems WHERE id = ? AND deleted_at IS NULL").get(pid) as any;
  if (!prob) return res.status(404).json({ error: "Problema não encontrado" });
  if (req.user!.role === "secretaria" && req.user!.setor !== prob.categoria) {
    return res.status(403).json({ error: `Sua secretaria só atende problemas da categoria "${req.user!.setor}".` });
  }
  db.prepare("UPDATE problems SET status = ? WHERE id = ?").run(status_novo, pid);
  if (prioridade && req.user!.role === "admin" && PRIORIDADES.includes(prioridade)) {
    db.prepare("UPDATE problems SET prioridade = ? WHERE id = ?").run(prioridade, pid);
  }
  db.prepare("INSERT INTO problem_updates (problema_id, status_novo, descricao_acao, secretaria_responsavel) VALUES (?, ?, ?, ?)")
    .run(pid, status_novo, descricao_acao, secretaria_responsavel || req.user!.username || SECRETARIA[prob.categoria]);
  if (prob.usuario_id) {
    db.prepare("INSERT INTO notifications (usuario_id, problema_id, titulo, mensagem) VALUES (?, ?, ?, ?)")
      .run(prob.usuario_id, pid, "Atualização no seu problema", `"${prob.titulo}" agora está: ${status_novo}`);
  }
  logAudit(req, "editar", "problema", pid, `status → ${status_novo}`);
  broadcast("problem:update", { id: pid, status: status_novo });
  res.json({ ok: true });
});
