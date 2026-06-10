// ============================================================
//  Rota do PORTAL DA TRANSPARÊNCIA — dados públicos consolidados
//  /api/transparencia
// ============================================================
import { Router } from "express";
import { all, get, h } from "../db.js";
import { SECRETARIA } from "../seed.js";
import { nowStr } from "../lib/helpers.js";

export const transparenciaRouter = Router();

transparenciaRouter.get("/api/transparencia", h(async (_req, res) => {
  const total = ((await get("SELECT COUNT(*) n FROM problems WHERE deleted_at IS NULL")) as any).n;
  const byStatus: Record<string, number> = {};
  for (const r of await all("SELECT status, COUNT(*) n FROM problems WHERE deleted_at IS NULL GROUP BY status")) byStatus[r.status] = r.n;
  const resolvidos = byStatus["resolvido"] || 0;

  // Desempenho por secretaria (cada categoria pertence a uma secretaria responsável).
  const porCat = await all("SELECT categoria, COUNT(*) total, SUM(CASE WHEN status='resolvido' THEN 1 ELSE 0 END) resolvidos FROM problems WHERE deleted_at IS NULL GROUP BY categoria");
  const tempos = await all(`SELECT p.categoria,
      EXTRACT(EPOCH FROM (u.data_hora::timestamp - p.data_criacao::timestamp)) / 3600.0 AS horas
    FROM problems p JOIN problem_updates u ON u.problema_id=p.id AND u.status_novo='resolvido'
    WHERE p.status='resolvido' AND p.deleted_at IS NULL`);
  const secMap: Record<string, { setor: string; total: number; resolvidos: number; horas: number }> = {};
  for (const c of porCat) {
    const setor = SECRETARIA[c.categoria] || "Serviços Urbanos";
    secMap[setor] ??= { setor, total: 0, resolvidos: 0, horas: 0 };
    secMap[setor].total += c.total; secMap[setor].resolvidos += c.resolvidos;
  }
  const secretarias = Object.values(secMap).map((s) => ({ ...s, taxa: s.total ? Math.round((s.resolvidos / s.total) * 100) : 0 })).sort((a, b) => b.total - a.total);

  const bairros = (await all("SELECT bairro, COUNT(*) total, SUM(CASE WHEN status='resolvido' THEN 1 ELSE 0 END) resolvidos FROM problems WHERE deleted_at IS NULL GROUP BY bairro ORDER BY total DESC LIMIT 8"))
    .map((b) => ({ ...b, taxa: b.total ? Math.round((b.resolvidos / b.total) * 100) : 0 }));

  const seg = await get("SELECT COUNT(*) total, SUM(CASE gravidade WHEN 'alta' THEN 1 ELSE 0 END) graves FROM safety_reports WHERE deleted_at IS NULL") as any;
  const casos = await get("SELECT COUNT(*) total, SUM(confirmado_dono) confirmados FROM resolved_cases") as any;
  const com = await get("SELECT (SELECT COUNT(*) FROM community_groups) grupos, (SELECT COUNT(*) FROM group_members) membros, (SELECT COUNT(*) FROM community_posts) posts") as any;
  const sup = await get("SELECT COUNT(*) total, SUM(CASE WHEN status='aberto' THEN 1 ELSE 0 END) abertos FROM support_tickets") as any;
  const tempoGlobal = tempos.length ? Math.round(tempos.reduce((a, r) => a + Math.max(0, r.horas), 0) / tempos.length) : 0;

  res.json({
    atualizado_em: nowStr(),
    problemas: { total, resolvidos, pendentes: total - resolvidos, taxa: total ? Math.round((resolvidos / total) * 100) : 0, tempo_medio_horas: tempoGlobal, por_status: byStatus },
    secretarias, bairros,
    seguranca: { total: seg.total || 0, graves: seg.graves || 0 },
    casos: { total: casos.total || 0, confirmados: casos.confirmados || 0 },
    comunidade: { grupos: com.grupos || 0, membros: com.membros || 0, posts: com.posts || 0 },
    suporte: { total: sup.total || 0, abertos: sup.abertos || 0 },
  });
}));
