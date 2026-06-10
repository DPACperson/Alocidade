// ============================================================
//  Rotas de ESTATÍSTICAS (dashboard, rankings, estatísticas, perfil)
//  /api/stats  e  /api/me/stats
// ============================================================
import { Router } from "express";
import { db } from "../db.js";
import { requireAuth, type AuthRequest } from "../auth.js";

export const statsRouter = Router();

// Métricas gerais da cidade (usado pelo Dashboard, Estatísticas e Rankings)
statsRouter.get("/api/stats", (_req, res) => {
  const total = (db.prepare("SELECT COUNT(*) AS n FROM problems WHERE deleted_at IS NULL").get() as any).n;
  const statusMap: Record<string, number> = {};
  for (const s of db.prepare("SELECT status, COUNT(*) AS n FROM problems WHERE deleted_at IS NULL GROUP BY status").all() as any[]) statusMap[s.status] = s.n;

  const byCategoria = db.prepare(`SELECT categoria, COUNT(*) AS n, SUM(CASE WHEN status = 'resolvido' THEN 1 ELSE 0 END) AS resolvidos
    FROM problems WHERE deleted_at IS NULL GROUP BY categoria ORDER BY n DESC`).all() as any[];
  const ranking_categorias = byCategoria.map((c) => ({ categoria: c.categoria, total: c.n, resolvidos: c.resolvidos, percentual: c.n ? Math.round((c.resolvidos / c.n) * 100) : 0 }));

  const bairros = db.prepare(`SELECT bairro, COUNT(*) AS total, SUM(CASE WHEN status = 'resolvido' THEN 1 ELSE 0 END) AS resolvidos
    FROM problems WHERE deleted_at IS NULL GROUP BY bairro ORDER BY total DESC`).all() as any[];
  const ranking_bairros = bairros.map((b) => {
    const topCat = db.prepare("SELECT categoria FROM problems WHERE bairro = ? AND deleted_at IS NULL GROUP BY categoria ORDER BY COUNT(*) DESC LIMIT 1").get(b.bairro) as any;
    return { bairro: b.bairro, total: b.total, resolvidos: b.resolvidos, percentual: b.total ? Math.round((b.resolvidos / b.total) * 100) : 0, top_categoria: topCat?.categoria ?? "outros" };
  });

  const resolTimes = db.prepare(`SELECT p.categoria AS categoria, (julianday(u.data_hora) - julianday(p.data_criacao)) * 24.0 AS horas
    FROM problems p JOIN problem_updates u ON u.problema_id = p.id AND u.status_novo = 'resolvido' WHERE p.status = 'resolvido' AND p.deleted_at IS NULL`).all() as any[];
  const tempoGlobal = resolTimes.length ? resolTimes.reduce((a, r) => a + Math.max(0, r.horas), 0) / resolTimes.length : 0;
  const tempoCatMap: Record<string, { soma: number; n: number }> = {};
  for (const r of resolTimes) { tempoCatMap[r.categoria] ??= { soma: 0, n: 0 }; tempoCatMap[r.categoria].soma += Math.max(0, r.horas); tempoCatMap[r.categoria].n++; }
  const tempo_por_categoria = byCategoria.map((c) => ({ categoria: c.categoria, horas: tempoCatMap[c.categoria] ? Math.round(tempoCatMap[c.categoria].soma / tempoCatMap[c.categoria].n) : 0, resolvidos: c.resolvidos }));

  const ultimos = db.prepare(`SELECT p.*, (SELECT COUNT(*) FROM problem_confirmations c WHERE c.problema_id = p.id) AS contagem_confirmacoes
    FROM problems p WHERE p.deleted_at IS NULL ORDER BY p.data_criacao DESC LIMIT 5`).all();

  res.json({
    total,
    pendentes: (statusMap["reportado"] || 0) + (statusMap["analise"] || 0),
    em_andamento: statusMap["andamento"] || 0,
    resolvidos: statusMap["resolvido"] || 0,
    taxa_resolucao: total ? Math.round(((statusMap["resolvido"] || 0) / total) * 100) : 0,
    tempo_medio_horas: Math.round(tempoGlobal),
    distribuicao_status: { reportado: statusMap["reportado"] || 0, analise: statusMap["analise"] || 0, andamento: statusMap["andamento"] || 0, resolvido: statusMap["resolvido"] || 0 },
    por_categoria: byCategoria, ranking_categorias, ranking_bairros, tempo_por_categoria, ultimos_reportes: ultimos,
  });
});

// Estatísticas pessoais (aba Perfil)
statsRouter.get("/api/me/stats", requireAuth, (req: AuthRequest, res) => {
  const uid = req.user!.id;
  const m: Record<string, number> = {};
  for (const r of db.prepare("SELECT status, COUNT(*) AS n FROM problems WHERE usuario_id = ? AND deleted_at IS NULL GROUP BY status").all(uid) as any[]) m[r.status] = r.n;
  const total = (db.prepare("SELECT COUNT(*) AS n FROM problems WHERE usuario_id = ? AND deleted_at IS NULL").get(uid) as any).n;
  res.json({ total, pendentes: (m["reportado"] || 0) + (m["analise"] || 0), em_andamento: m["andamento"] || 0, resolvidos: m["resolvido"] || 0 });
});
