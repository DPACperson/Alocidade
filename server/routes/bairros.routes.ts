// ============================================================
//  Rotas de PERFIS DE BAIRRO (Volta Redonda)
//  /api/bairros  e  /api/bairros/:nome
// ============================================================
import { Router } from "express";
import { db, BAIRROS_VR } from "../db.js";

export const bairrosRouter = Router();

// Consolida as estatísticas de um bairro (problemas, segurança, moradores, grupo).
function bairroStats(nome: string) {
  const meta = BAIRROS_VR.find((b) => b.nome === nome);
  const p = db.prepare("SELECT COUNT(*) total, SUM(CASE WHEN status='resolvido' THEN 1 ELSE 0 END) resolvidos FROM problems WHERE bairro=? AND deleted_at IS NULL").get(nome) as any;
  const s = db.prepare("SELECT COUNT(*) total, SUM(CASE gravidade WHEN 'alta' THEN 4 WHEN 'media' THEN 2 ELSE 1 END) score FROM safety_reports WHERE bairro=? AND deleted_at IS NULL").get(nome) as any;
  const moradores = (db.prepare("SELECT COUNT(*) n FROM users WHERE bairro_residencia=?").get(nome) as any).n;
  const grp = db.prepare("SELECT id FROM community_groups WHERE bairro=?").get(nome) as any;
  return {
    nome, lat: meta?.lat, lng: meta?.lng, regiao: meta?.regiao,
    problemas: p.total || 0, resolvidos: p.resolvidos || 0,
    taxa: p.total ? Math.round(((p.resolvidos || 0) / p.total) * 100) : 0,
    inseguranca: s.total || 0, inseguranca_score: s.score || 0, moradores, group_id: grp?.id ?? null,
  };
}

bairrosRouter.get("/api/bairros", (_req, res) => {
  res.json({ bairros: BAIRROS_VR.map((b) => bairroStats(b.nome)) });
});

bairrosRouter.get("/api/bairros/:nome", (req, res) => {
  const nome = req.params.nome;
  if (!BAIRROS_VR.some((b) => b.nome === nome)) return res.status(404).json({ error: "Bairro não encontrado" });
  const stats = bairroStats(nome);
  const problemas = db.prepare("SELECT p.*, (SELECT COUNT(*) FROM problem_confirmations c WHERE c.problema_id=p.id) AS contagem_confirmacoes FROM problems p WHERE p.bairro=? AND p.deleted_at IS NULL ORDER BY p.data_criacao DESC LIMIT 10").all(nome);
  const seguranca = db.prepare("SELECT id, bairro, tipo, descricao, gravidade, data_hora FROM safety_reports WHERE bairro=? AND deleted_at IS NULL ORDER BY data_hora DESC LIMIT 10").all(nome);
  const casos = db.prepare("SELECT id, titulo, data_hora FROM resolved_cases WHERE bairro=? ORDER BY data_hora DESC LIMIT 10").all(nome);
  res.json({ stats, problemas, seguranca, casos });
});
