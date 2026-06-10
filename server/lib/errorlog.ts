// ============================================================
//  Anti-erro — grava falhas (do servidor ou do app) na tabela error_logs
// ============================================================
import { db } from "../db.js";

export function logError(origem: string, contexto: string, mensagem: string, stack?: string | null, usuario_id?: number | null) {
  try {
    db.prepare("INSERT INTO error_logs (origem, contexto, mensagem, stack, usuario_id) VALUES (?,?,?,?,?)")
      .run(origem, contexto || null, mensagem, stack ?? null, usuario_id ?? null);
  } catch { /* nunca deixar o logger derrubar a resposta */ }
}
