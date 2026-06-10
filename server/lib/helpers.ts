// ============================================================
//  Funções auxiliares usadas por várias rotas
// ============================================================
import { db } from "../db.js";
import { signToken } from "../auth.js";

// Monta o objeto de usuário que pode ir para o cliente (sem a senha!).
export function publicUser(u: any) {
  return {
    id: u.id, username: u.username, email: u.email, phone: u.phone, foto_url: u.foto_url,
    role: u.role, is_super: u.is_super ?? 0, setor: u.setor, username_changed: u.username_changed, data_cadastro: u.data_cadastro,
    bairro_residencia: u.bairro_residencia, endereco_residencia: u.endereco_residencia,
    residencia_lat: u.residencia_lat, residencia_lng: u.residencia_lng, residencia_data: u.residencia_data,
  };
}

// Gera o token JWT de login a partir de uma linha da tabela users.
export function tokenFor(u: any) {
  return signToken({ id: u.id, email: u.email, username: u.username, role: u.role, is_super: u.is_super ?? 0, setor: u.setor });
}

// Acrescenta a um problema a contagem de confirmações e se o usuário atual confirmou.
export function problemWithMeta(row: any, viewerId?: number) {
  const confirms = db.prepare("SELECT COUNT(*) AS n FROM problem_confirmations WHERE problema_id = ?").get(row.id) as { n: number };
  let confirmed = false;
  if (viewerId) {
    confirmed = !!db.prepare("SELECT 1 FROM problem_confirmations WHERE problema_id = ? AND usuario_id = ?").get(row.id, viewerId);
  }
  return { ...row, contagem_confirmacoes: confirms.n, confirmado_por_mim: confirmed };
}

// Data/hora atual em UTC no formato "YYYY-MM-DD HH:MM:SS" (igual ao datetime('now') do SQLite).
export function nowStr() { return new Date().toISOString().slice(0, 19).replace("T", " "); }

// Quantos dias se passaram desde uma data gravada (em UTC). Retorna null se inválida.
export function daysSince(iso?: string | null): number | null {
  if (!iso) return null;
  const t = new Date(String(iso).replace(" ", "T") + "Z").getTime();
  return isNaN(t) ? null : (Date.now() - t) / 86400000;
}
