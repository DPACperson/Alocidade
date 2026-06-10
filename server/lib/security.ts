// ============================================================
//  Segurança de login — proteção contra força bruta.
//  Estratégia leve e sem dependências:
//   1) Registra cada tentativa (sucesso/falha) na tabela login_attempts.
//   2) Conta as falhas recentes por e-mail dentro de uma janela.
//   3) Bloqueia temporariamente após N falhas (lockout).
//  A contagem é feita no próprio banco (persiste reinícios do servidor).
// ============================================================
import { get, run } from "../db.js";

const MAX_FALHAS = 5;          // falhas permitidas dentro da janela
const JANELA_MIN = 15;         // janela de contagem (minutos)
const LOCKOUT_MIN = 15;        // tempo de bloqueio após estourar (minutos)

export function registrarTentativa(email: string, ip: string, sucesso: boolean) {
  run("INSERT INTO login_attempts (email, ip, sucesso) VALUES (?, ?, ?)",
    String(email || "").toLowerCase(), ip, sucesso ? 1 : 0)
    .catch(() => { /* nunca quebrar o login por causa do log */ });
}

// Retorna os segundos restantes de bloqueio (0 = liberado).
// Trava POR CONTA (e-mail): evita que um IP compartilhado (NAT da operadora,
// Wi-Fi público) bloqueie cidadãos diferentes. O IP fica só no log/auditoria.
export async function segundosBloqueio(email: string, _ip: string): Promise<number> {
  try {
    const row = await get(
      `SELECT COUNT(*) AS falhas, MAX(data_hora) AS ultima
         FROM login_attempts
        WHERE sucesso = 0 AND email = ?
          AND data_hora >= to_char(now() AT TIME ZONE 'utc' - make_interval(mins => ?), 'YYYY-MM-DD HH24:MI:SS')`,
      String(email || "").toLowerCase(), JANELA_MIN) as any;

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
  run("DELETE FROM login_attempts WHERE email = ? AND sucesso = 0", String(email || "").toLowerCase())
    .catch(() => { /* ignora */ });
}
