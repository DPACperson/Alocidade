// ============================================================
//  Segurança de login — proteção contra força bruta.
//  Estratégia leve e sem dependências:
//   1) Registra cada tentativa (sucesso/falha) na tabela login_attempts.
//   2) Conta as falhas recentes por e-mail+IP dentro de uma janela.
//   3) Bloqueia temporariamente após N falhas (lockout).
//  A contagem é feita no próprio SQLite (persiste reinícios do servidor).
// ============================================================
import { db } from "../db.js";

const MAX_FALHAS = 5;          // falhas permitidas dentro da janela
const JANELA_MIN = 15;         // janela de contagem (minutos)
const LOCKOUT_MIN = 15;        // tempo de bloqueio após estourar (minutos)

export function registrarTentativa(email: string, ip: string, sucesso: boolean) {
  try {
    db.prepare("INSERT INTO login_attempts (email, ip, sucesso) VALUES (?, ?, ?)")
      .run(String(email || "").toLowerCase(), ip, sucesso ? 1 : 0);
  } catch { /* nunca quebrar o login por causa do log */ }
}

// Retorna os segundos restantes de bloqueio (0 = liberado).
// Trava POR CONTA (e-mail): evita que um IP compartilhado (NAT da operadora,
// Wi-Fi público) bloqueie cidadãos diferentes. O IP fica só no log/auditoria.
export function segundosBloqueio(email: string, _ip: string): number {
  try {
    const row = db.prepare(
      `SELECT COUNT(*) AS falhas, MAX(data_hora) AS ultima
         FROM login_attempts
        WHERE sucesso = 0 AND email = ?
          AND data_hora >= datetime('now', ?)`,
    ).get(String(email || "").toLowerCase(), `-${JANELA_MIN} minutes`) as any;

    if (!row || row.falhas < MAX_FALHAS || !row.ultima) return 0;
    const ultima = new Date(String(row.ultima).replace(" ", "T") + "Z").getTime();
    const liberaEm = ultima + LOCKOUT_MIN * 60_000;
    return Math.max(0, Math.ceil((liberaEm - Date.now()) / 1000));
  } catch {
    return 0;
  }
}

// Após login bem-sucedido, zera o histórico de falhas daquele e-mail.
export function limparTentativas(email: string) {
  try {
    db.prepare("DELETE FROM login_attempts WHERE email = ? AND sucesso = 0")
      .run(String(email || "").toLowerCase());
  } catch { /* ignora */ }
}
