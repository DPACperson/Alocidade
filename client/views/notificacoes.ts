// ============================================================
//  ABA: Notificações
//   - marcar UMA como lida        (botão ✓ no item)
//   - marcar TODAS como lidas      (botão no topo)
//   - ignorar/remover UMA          (botão 🗑 no item)
//   - limpar TODAS                 (botão no topo)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, state, toast, fmtDateTime, openDetail } from "../core";
import { render } from "../nav";

export async function viewNotificacoes() {
  app().innerHTML = shell(`
    <div class="page-head" style="align-items:center"><div style="display:flex;align-items:center;gap:10px">
      <button class="icon-btn" id="n-back">${ic("back", 20)}</button><h1 style="display:flex;align-items:center;gap:8px">${ic("bell", 22)} Notificações</h1></div></div>
    <div id="n-actions"></div>
    <div id="n"></div>`);
  bindShell();
  document.getElementById("n-back")!.onclick = () => { state.view = "dashboard"; render(); };

  const n = document.getElementById("n")!;
  if (!state.user) { n.innerHTML = emptyNotif(); return; }
  await load();

  async function load() {
    const r = await api<{ notifications: any[]; nao_lidas: number }>("/notifications");
    state.notifCount = r.nao_lidas ?? 0;
    atualizaSino();

    const actions = document.getElementById("n-actions")!;
    actions.innerHTML = r.notifications.length ? `<div class="notif-actions">
      <button class="btn btn-secondary btn-sm" id="read-all" ${r.nao_lidas ? "" : "disabled"}>${ic("check", 14)} Marcar todas como lidas</button>
      <button class="btn btn-secondary btn-sm" id="clear-all">${ic("trash", 14)} Limpar todas</button></div>` : "";
    const ra = document.getElementById("read-all"); if (ra) ra.onclick = async () => { await api("/notifications/read-all", { method: "POST" }); toast("Todas marcadas como lidas"); await load(); };
    const ca = document.getElementById("clear-all"); if (ca) ca.onclick = async () => { await api("/notifications", { method: "DELETE" }); toast("Notificações removidas"); await load(); };

    n.innerHTML = r.notifications.length
      ? r.notifications.map((x) => `<div class="notif-item ${x.lida ? "" : "unread"}" data-id="${x.id}" data-pid="${x.problema_id ?? ""}">
          <div class="ni-main">
            <div class="t">${x.lida ? "" : '<span class="ni-dot"></span>'}${esc(x.titulo)}</div>
            <div class="m">${esc(x.mensagem)}</div>
            <div class="d">${fmtDateTime(x.data_hora)}</div>
          </div>
          <div class="ni-acts">
            ${x.lida ? "" : `<button class="icon-btn ni-read" data-read="${x.id}" title="Marcar como lida">${ic("check", 16)}</button>`}
            <button class="icon-btn ni-del" data-del="${x.id}" title="Ignorar / remover">${ic("trash", 16)}</button>
          </div></div>`).join("")
      : emptyNotif();

    // Abrir o problema relacionado (e marcar como lida) ao clicar no corpo da notificação.
    n.querySelectorAll(".ni-main").forEach((el) => (el as HTMLElement).onclick = async () => {
      const item = (el as HTMLElement).closest(".notif-item") as HTMLElement;
      const id = item.dataset.id!, pid = item.dataset.pid;
      await api(`/notifications/${id}/read`, { method: "POST" }).catch(() => {});
      if (pid) openDetail(Number(pid), () => load()); else load();
    });
    n.querySelectorAll("[data-read]").forEach((el) => (el as HTMLElement).onclick = async (e) => { e.stopPropagation(); await api(`/notifications/${(el as HTMLElement).dataset.read}/read`, { method: "POST" }); await load(); });
    n.querySelectorAll("[data-del]").forEach((el) => (el as HTMLElement).onclick = async (e) => { e.stopPropagation(); await api(`/notifications/${(el as HTMLElement).dataset.del}`, { method: "DELETE" }); await load(); });
  }
}

function emptyNotif() { return `<div class="empty"><div class="big">${ic("bell", 40)}</div><div style="font-weight:500;color:var(--text)">Nenhuma notificação ainda</div></div><div class="notif-empty-box">As notificações sobre seus problemas aparecerão aqui</div>`; }

// Mantém o "badge" vermelho do sino em sincronia com a contagem de não lidas.
function atualizaSino() {
  const wrap = document.querySelector(".bell-wrap"); if (!wrap) return;
  wrap.querySelector(".bell-badge")?.remove();
  if (state.notifCount > 0) { const b = document.createElement("span"); b.className = "bell-badge"; b.textContent = String(state.notifCount); wrap.appendChild(b); }
}
