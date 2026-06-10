// ============================================================
//  Rotas de MENSAGENS DIRETAS (DM) — conversa privada 1‑a‑1
//   - Listar conversas (última mensagem + não lidas)
//   - Listar contatos (para iniciar uma conversa nova)
//   - Abrir uma conversa (histórico + marca as recebidas como lidas)
//   - Enviar mensagem
//  /api/messages...
// ============================================================
import { Router } from "express";
import { all, get, run, h } from "../db.js";
import { requireAuth, type AuthRequest } from "../auth.js";
import { assertClean } from "../lib/moderation.js";

export const messagesRouter = Router();

// Total de mensagens recebidas e ainda não lidas (alimenta o "badge" do menu).
messagesRouter.get("/api/messages/unread", requireAuth, h(async (req: AuthRequest, res) => {
  const n = ((await get("SELECT COUNT(*) n FROM direct_messages WHERE destinatario_id = ? AND lida = 0", req.user!.id)) as any).n;
  res.json({ nao_lidas: n });
}));

// Lista de conversas: para cada interlocutor, a última mensagem e quantas não lidas.
messagesRouter.get("/api/messages/conversations", requireAuth, h(async (req: AuthRequest, res) => {
  const me = req.user!.id;
  const rows = await all(`
    SELECT
      u.id AS user_id, u.username, u.foto_url, u.role,
      (SELECT conteudo  FROM direct_messages m WHERE (m.remetente_id=u.id AND m.destinatario_id=?) OR (m.remetente_id=? AND m.destinatario_id=u.id) ORDER BY m.data_hora DESC LIMIT 1) AS ultima,
      (SELECT data_hora FROM direct_messages m WHERE (m.remetente_id=u.id AND m.destinatario_id=?) OR (m.remetente_id=? AND m.destinatario_id=u.id) ORDER BY m.data_hora DESC LIMIT 1) AS data_hora,
      (SELECT COUNT(*)  FROM direct_messages m WHERE m.remetente_id=u.id AND m.destinatario_id=? AND m.lida=0) AS nao_lidas
    FROM users u
    WHERE u.id <> ? AND EXISTS (
      SELECT 1 FROM direct_messages m
      WHERE (m.remetente_id=u.id AND m.destinatario_id=?) OR (m.remetente_id=? AND m.destinatario_id=u.id)
    )
    ORDER BY data_hora DESC
  `, me, me, me, me, me, me, me, me);
  res.json({ conversations: rows });
}));

// Contatos disponíveis para iniciar uma conversa (todos menos eu).
messagesRouter.get("/api/messages/contacts", requireAuth, h(async (req: AuthRequest, res) => {
  const q = String((req.query.q as string) ?? "").trim();
  const where = q ? "AND (username ILIKE ? OR email ILIKE ?)" : "";
  const params = q ? [req.user!.id, `%${q}%`, `%${q}%`] : [req.user!.id];
  const rows = await all(
    `SELECT id, username, foto_url, role, setor FROM users WHERE id <> ? ${where} ORDER BY username ASC LIMIT 100`,
    ...params);
  res.json({ contacts: rows });
}));

// Histórico da conversa com :userId. Marca as mensagens recebidas como lidas.
messagesRouter.get("/api/messages/with/:userId", requireAuth, h(async (req: AuthRequest, res) => {
  const me = req.user!.id;
  const other = Number(req.params.userId);
  const peer = await get("SELECT id, username, foto_url, role, setor FROM users WHERE id = ?", other);
  if (!peer) return res.status(404).json({ error: "Usuário não encontrado" });

  const messages = await all(`
    SELECT * FROM direct_messages
    WHERE (remetente_id=? AND destinatario_id=?) OR (remetente_id=? AND destinatario_id=?)
    ORDER BY data_hora ASC`, me, other, other, me);

  await run("UPDATE direct_messages SET lida = 1 WHERE remetente_id = ? AND destinatario_id = ? AND lida = 0", other, me);
  res.json({ peer, messages });
}));

// Enviar uma mensagem para :userId.
messagesRouter.post("/api/messages/with/:userId", requireAuth, h(async (req: AuthRequest, res) => {
  const me = req.user!.id;
  const other = Number(req.params.userId);
  if (other === me) return res.status(400).json({ error: "Você não pode enviar mensagem para si mesmo." });
  const peer = await get("SELECT id, username FROM users WHERE id = ?", other);
  if (!peer) return res.status(404).json({ error: "Usuário não encontrado" });

  const conteudo = String(req.body?.conteudo ?? "").trim();
  if (!conteudo) return res.status(400).json({ error: "Escreva uma mensagem." });
  await assertClean(conteudo); // mesmo filtro de palavras banidas dos posts/denúncias

  const info = await run("INSERT INTO direct_messages (remetente_id, destinatario_id, conteudo) VALUES (?, ?, ?)", me, other, conteudo);

  // Notifica o destinatário (aparece no sino).
  await run("INSERT INTO notifications (usuario_id, titulo, mensagem) VALUES (?, ?, ?)",
    other, "Nova mensagem", `${req.user!.username}: ${conteudo.slice(0, 60)}`);

  const msg = await get("SELECT * FROM direct_messages WHERE id = ?", info.lastId);
  res.status(201).json({ message: msg });
}));
