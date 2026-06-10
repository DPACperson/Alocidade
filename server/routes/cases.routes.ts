// ============================================================
//  Rotas de CASOS RESOLVIDOS — antes/depois + votação
//  /api/cases...
// ============================================================
import { Router } from "express";
import { db } from "../db.js";
import { requireAuth, optionalAuth, type AuthRequest } from "../auth.js";
import { assertClean } from "../lib/moderation.js";

export const casesRouter = Router();

// Acrescenta contagem de votos, voto do usuário e se ele é o dono do problema.
function caseWithMeta(row: any, viewerId?: number) {
  const bem = (db.prepare("SELECT COUNT(*) n FROM case_votes WHERE case_id=? AND bem_feito=1").get(row.id) as any).n;
  const mal = (db.prepare("SELECT COUNT(*) n FROM case_votes WHERE case_id=? AND bem_feito=0").get(row.id) as any).n;
  let meu_voto: number | null = null;
  if (viewerId) { const v = db.prepare("SELECT bem_feito FROM case_votes WHERE case_id=? AND usuario_id=?").get(row.id, viewerId) as any; meu_voto = v ? v.bem_feito : null; }
  const dono = row.problema_id ? db.prepare("SELECT usuario_id FROM problems WHERE id=?").get(row.problema_id) as any : null;
  const dono_id = dono ? dono.usuario_id : row.usuario_id;
  return { ...row, votos_bem: bem, votos_mal: mal, meu_voto, sou_dono: viewerId === dono_id };
}

casesRouter.get("/api/cases", optionalAuth, (req: AuthRequest, res) => {
  const { bairro } = req.query as Record<string, string>;
  const where = bairro ? "WHERE c.bairro=?" : "";
  const rows = db.prepare(`SELECT c.*, u.username, u.foto_url FROM resolved_cases c JOIN users u ON u.id=c.usuario_id ${where} ORDER BY c.data_hora DESC`).all(...(bairro ? [bairro] : [])) as any[];
  res.json({ cases: rows.map((r) => caseWithMeta(r, req.user?.id)) });
});

casesRouter.post("/api/cases", requireAuth, (req: AuthRequest, res) => {
  const { problema_id, titulo, bairro, descricao, foto_antes, foto_depois } = req.body ?? {};
  if (!titulo || !bairro) return res.status(400).json({ error: "Informe título e bairro." });
  assertClean(titulo, descricao);
  const resolvido_por = req.user!.role === "admin" || req.user!.role === "secretaria" ? "prefeitura" : "cidadao";
  let pid: number | null = null;
  if (problema_id) { const prob = db.prepare("SELECT * FROM problems WHERE id=?").get(problema_id) as any; if (prob) pid = prob.id; }
  const info = db.prepare(`INSERT INTO resolved_cases (problema_id, usuario_id, titulo, bairro, descricao, foto_antes, foto_depois, resolvido_por)
    VALUES (?,?,?,?,?,?,?,?)`).run(pid, req.user!.id, titulo, bairro, descricao ?? null, foto_antes ?? null, foto_depois ?? null, resolvido_por);
  res.status(201).json({ id: info.lastInsertRowid });
});

casesRouter.post("/api/cases/:id/vote", requireAuth, (req: AuthRequest, res) => {
  const cid = Number(req.params.id);
  const bem = req.body?.bem_feito ? 1 : 0;
  const cur = db.prepare("SELECT bem_feito FROM case_votes WHERE case_id=? AND usuario_id=?").get(cid, req.user!.id) as any;
  if (cur && cur.bem_feito === bem) db.prepare("DELETE FROM case_votes WHERE case_id=? AND usuario_id=?").run(cid, req.user!.id);
  else db.prepare("INSERT INTO case_votes (case_id, usuario_id, bem_feito) VALUES (?,?,?) ON CONFLICT(case_id,usuario_id) DO UPDATE SET bem_feito=excluded.bem_feito").run(cid, req.user!.id, bem);
  const row = db.prepare("SELECT * FROM resolved_cases WHERE id=?").get(cid) as any;
  res.json(caseWithMeta(row, req.user!.id));
});

// O dono do problema confirma que foi de fato solucionado (apenas problemas dele)
casesRouter.post("/api/cases/:id/owner-confirm", requireAuth, (req: AuthRequest, res) => {
  const c = db.prepare("SELECT * FROM resolved_cases WHERE id=?").get(req.params.id) as any;
  if (!c) return res.status(404).json({ error: "Caso não encontrado" });
  let donoId = c.usuario_id;
  if (c.problema_id) { const prob = db.prepare("SELECT usuario_id FROM problems WHERE id=?").get(c.problema_id) as any; if (prob) donoId = prob.usuario_id; }
  if (req.user!.id !== donoId) return res.status(403).json({ error: "Só quem reportou o problema pode confirmar a solução." });
  const novo = c.confirmado_dono ? 0 : 1;
  db.prepare("UPDATE resolved_cases SET confirmado_dono=? WHERE id=?").run(novo, c.id);
  res.json({ confirmado_dono: novo });
});
