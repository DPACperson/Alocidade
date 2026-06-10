// ============================================================
//  Rotas de PERFIS DE BAIRRO (Volta Redonda)
//  /api/bairros  e  /api/bairros/:nome
// ============================================================
import { Router } from "express";
import { all, get, h, BAIRROS_VR } from "../db.js";

export const bairrosRouter = Router();

// Consolida as estatísticas de um bairro (problemas, segurança, moradores, grupo).
async function bairroStats(nome: string) {
  const meta = BAIRROS_VR.find((b) => b.nome === nome);
  const p = await get("SELECT COUNT(*) total, SUM(CASE WHEN status='resolvido' THEN 1 ELSE 0 END) resolvidos FROM problems WHERE bairro=? AND deleted_at IS NULL", nome) as any;
  const s = await get("SELECT COUNT(*) total, SUM(CASE gravidade WHEN 'alta' THEN 4 WHEN 'media' THEN 2 ELSE 1 END) score FROM safety_reports WHERE bairro=? AND deleted_at IS NULL", nome) as any;
  const moradores = ((await get("SELECT COUNT(*) n FROM users WHERE bairro_residencia=?", nome)) as any).n;
  const grp = await get("SELECT id FROM community_groups WHERE bairro=?", nome) as any;
  return {
    nome, lat: meta?.lat, lng: meta?.lng, regiao: meta?.regiao,
    problemas: p.total || 0, resolvidos: p.resolvidos || 0,
    taxa: p.total ? Math.round(((p.resolvidos || 0) / p.total) * 100) : 0,
    inseguranca: s.total || 0, inseguranca_score: s.score || 0, moradores, group_id: grp?.id ?? null,
  };
}

bairrosRouter.get("/api/bairros", h(async (_req, res) => {
  res.json({ bairros: await Promise.all(BAIRROS_VR.map((b) => bairroStats(b.nome))) });
}));

bairrosRouter.get("/api/bairros/:nome", h(async (req, res) => {
  const nome = req.params.nome;
  if (!BAIRROS_VR.some((b) => b.nome === nome)) return res.status(404).json({ error: "Bairro não encontrado" });
  const stats = await bairroStats(nome);
  const problemas = await all("SELECT p.*, (SELECT COUNT(*) FROM problem_confirmations c WHERE c.problema_id=p.id) AS contagem_confirmacoes FROM problems p WHERE p.bairro=? AND p.deleted_at IS NULL ORDER BY p.data_criacao DESC LIMIT 10", nome);
  const seguranca = await all("SELECT id, bairro, tipo, descricao, gravidade, data_hora FROM safety_reports WHERE bairro=? AND deleted_at IS NULL ORDER BY data_hora DESC LIMIT 10", nome);
  const casos = await all("SELECT id, titulo, data_hora FROM resolved_cases WHERE bairro=? ORDER BY data_hora DESC LIMIT 10", nome);
  res.json({ stats, problemas, seguranca, casos });
}));
