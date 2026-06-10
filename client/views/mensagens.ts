// ============================================================
//  ABA: Mensagens (DM) — conversas privadas 1‑a‑1 entre usuários.
//   - Lista de conversas (com última mensagem e não lidas)
//   - "Nova conversa" → escolhe um contato
//   - Tela de conversa (histórico + enviar)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, state, toast, renderAuth, fmtDateTime, miniAvatar, fullScreen, enableDragScroll } from "../core";

interface Conversa { user_id: number; username: string; foto_url?: string; role: string; ultima?: string; data_hora?: string; nao_lidas: number; }
interface Contato { id: number; username: string; foto_url?: string; role: string; setor?: string | null; }
interface DM { id: number; remetente_id: number; destinatario_id: number; conteudo: string; lida: number; data_hora: string; }

export async function viewMensagens() {
  if (!state.user) { renderAuth("login"); return; }
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  const { conversations } = await api<{ conversations: Conversa[] }>("/messages/conversations");
  $("#screen").innerHTML = `
    <div class="page-head"><div><h1>Mensagens</h1><div class="sub">Converse com a prefeitura e outros cidadãos</div></div>
      <button class="btn btn-primary btn-sm" id="nova">${ic("send", 14)} Nova conversa</button></div>
    <div id="conv-list">${
      conversations.length
        ? conversations.map(convRow).join("")
        : `<div class="empty">Nenhuma conversa ainda. Toque em "Nova conversa" para começar.</div>`
    }</div>`;
  $("#nova").onclick = openContacts;
  document.querySelectorAll("[data-conv]").forEach((el) => (el as HTMLElement).onclick = () => {
    const id = Number((el as HTMLElement).dataset.conv!);
    const nome = (el as HTMLElement).dataset.nome!;
    openChat(id, nome);
  });
}

function convRow(c: Conversa) {
  return `<div class="conv-item" data-conv="${c.user_id}" data-nome="${esc(c.username)}">
    ${miniAvatar(c)}
    <div class="conv-mid">
      <div class="conv-top"><b>${esc(c.username)}</b>${c.role === "admin" ? `<span class="papel adm">${ic("shield", 11)} Prefeitura</span>` : ""}</div>
      <div class="conv-last">${esc(c.ultima || "")}</div>
    </div>
    <div class="conv-right">
      <div class="conv-date">${c.data_hora ? fmtDateTime(c.data_hora) : ""}</div>
      ${c.nao_lidas > 0 ? `<span class="conv-badge">${c.nao_lidas}</span>` : ""}
    </div>
  </div>`;
}

// Escolher um contato para iniciar uma conversa nova.
function openContacts() {
  fullScreen("Nova conversa", (body) => {
    body.innerHTML = `
      <div class="composer" style="margin-bottom:10px"><input id="ct-q" placeholder="Buscar pessoa…" /></div>
      <div id="ct-list"><div class="empty">Carregando…</div></div>`;
    const load = async (q = "") => {
      const { contacts } = await api<{ contacts: Contato[] }>(`/messages/contacts${q ? `?q=${encodeURIComponent(q)}` : ""}`);
      const list = body.querySelector("#ct-list")!;
      list.innerHTML = contacts.length ? contacts.map((u) => `<div class="conv-item" data-ct="${u.id}" data-nome="${esc(u.username)}">
        ${miniAvatar(u)}<div class="conv-mid"><div class="conv-top"><b>${esc(u.username)}</b>${u.role === "admin" ? `<span class="papel adm">${ic("shield", 11)} Prefeitura</span>` : u.role === "secretaria" ? `<span class="papel exemplar">${ic("building", 11)} Secretaria</span>` : ""}</div></div></div>`).join("") : `<div class="empty">Ninguém encontrado</div>`;
      list.querySelectorAll("[data-ct]").forEach((el) => (el as HTMLElement).onclick = () => {
        (body.closest(".fullscreen") as HTMLElement).remove();
        openChat(Number((el as HTMLElement).dataset.ct!), (el as HTMLElement).dataset.nome!);
      });
    };
    const q = body.querySelector("#ct-q") as HTMLInputElement;
    let t: any; q.oninput = () => { clearTimeout(t); t = setTimeout(() => load(q.value.trim()), 250); };
    load();
  });
}

// Tela de conversa com um usuário.
function openChat(userId: number, nome: string) {
  const { body, close } = fullScreen(nome, () => {});
  body.classList.add("chat-body");
  body.innerHTML = `<div class="chat-thread" id="thread"><div class="empty">Carregando…</div></div>
    <div class="chat-composer"><input id="msg-input" placeholder="Escreva uma mensagem…" autocomplete="off" />
      <button class="icon-btn send" id="msg-send">${ic("send", 18)}</button></div>`;
  const thread = body.querySelector("#thread") as HTMLElement;
  enableDragScroll(thread);

  const load = async () => {
    const { messages } = await api<{ peer: any; messages: DM[] }>(`/messages/with/${userId}`);
    thread.innerHTML = messages.length
      ? messages.map((m) => `<div class="bubble ${m.remetente_id === state.user!.id ? "mine" : "theirs"}">
          <div class="bub-txt">${esc(m.conteudo)}</div><div class="bub-time">${fmtDateTime(m.data_hora)}</div></div>`).join("")
      : `<div class="empty">Nenhuma mensagem ainda. Diga olá! 👋</div>`;
    thread.scrollTop = thread.scrollHeight;
  };

  const input = body.querySelector("#msg-input") as HTMLInputElement;
  const send = async () => {
    const conteudo = input.value.trim(); if (!conteudo) return;
    input.value = "";
    try { await api(`/messages/with/${userId}`, { method: "POST", body: JSON.stringify({ conteudo }) }); await load(); }
    catch (e: any) { toast(e.message); input.value = conteudo; }
  };
  (body.querySelector("#msg-send") as HTMLElement).onclick = send;
  input.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); send(); } };
  load();
  void close;
}
