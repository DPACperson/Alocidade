// ============================================================
//  Rota do PORTAL DA TRANSPARÊNCIA — dados públicos consolidados
//  /api/transparencia
// ============================================================
import { Router } from "express";
import { db } from "../db.js";
import { SECRETARIA } from "../seed.js";
import { nowStr } from "../lib/helpers.js";

export const transparenciaRouter = Router();

transparenciaRouter.get("/api/transparencia", (_req, res) => {
  const total = (db.prepare("SELECT COUNT(*) n FROM problems WHERE deleted_at IS NULL").get() as any).n;
  const byStatus: Record<string, number> = {};
  for (const r of db.prepare("SELECT status, COUNT(*) n FROM problems WHERE deleted_at IS NULL GROUP BY status").all() as any[]) byStatus[r.status] = r.n;
  const resolvidos = byStatus["resolvido"] || 0;

  // Desempenho por secretaria (cada categoria pertence a uma secretaria responsável).
  const porCat = db.prepare("SELECT categoria, COUNT(*) total, SUM(CASE WHEN status='resolvido' THEN 1 ELSE 0 END) resolvidos FROM problems WHERE deleted_at IS NULL GROUP BY categoria").all() as any[];
  const tempos = db.prepare(`SELECT p.categoria, (julianday(u.data_hora)-julianday(p.data_criacao))*24.0 horas
    FROM problems p JOIN problem_updates u ON u.problema_id=p.id AND u.status_novo='resolvido' WHERE p.status='resolvido' AND p.deleted_at IS NULL`).all() as any[];
  const secMap: Record<string, { setor: string; total: number; resolvidos: number; horas: number }> = {};
  for (const c of porCat) {
    const setor = SECRETARIA[c.categoria] || "Serviços Urbanos";
    secMap[setor] ??= { setor, total: 0, resolvidos: 0, horas: 0 };
    secMap[setor].total += c.total; secMap[setor].resolvidos += c.resolvidos;
  }
  const secretarias = Object.values(secMap).map((s) => ({ ...s, taxa: s.total ? Math.round((s.resolvidos / s.total) * 100) : 0 })).sort((a, b) => b.total - a.total);

  const bairros = (db.prepare("SELECT bairro, COUNT(*) total, SUM(CASE WHEN status='resolvido' THEN 1 ELSE 0 END) resolvidos FROM problems WHERE deleted_at IS NULL GROUP BY bairro ORDER BY total DESC LIMIT 8").all() as any[])
    .map((b) => ({ ...b, taxa: b.total ? Math.round((b.resolvidos / b.total) * 100) : 0 }));

  const seg = db.prepare("SELECT COUNT(*) total, SUM(CASE gravidade WHEN 'alta' THEN 1 ELSE 0 END) graves FROM safety_reports WHERE deleted_at IS NULL").get() as any;
  const casos = db.prepare("SELECT COUNT(*) total, SUM(confirmado_dono) confirmados FROM resolved_cases").get() as any;
  const com = db.prepare("SELECT (SELECT COUNT(*) FROM community_groups) grupos, (SELECT COUNT(*) FROM group_members) membros, (SELECT COUNT(*) FROM community_posts) posts").get() as any;
  const sup = db.prepare("SELECT COUNT(*) total, SUM(CASE WHEN status='aberto' THEN 1 ELSE 0 END) abertos FROM support_tickets").get() as any;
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
});
