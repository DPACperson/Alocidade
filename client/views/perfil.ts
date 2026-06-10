// ============================================================
//  ABA: Perfil (dados do usuário, residência, meus reportes, editar perfil)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, state, setToken, toast, renderAuth, problemCard, bindCards, openResidencia, enableDragScroll, type Problem, type User } from "../core";
import { render } from "../nav";

let perfilFiltro = "todos";

export async function viewPerfil() {
  if (!state.user) { renderAuth("login"); return; }
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  const s = await api<any>("/me/stats"); const u = state.user;
  const avatar = u.foto_url ? `<div class="avatar"><img src="${u.foto_url}" /></div>` : `<div class="avatar">${esc(u.username[0]?.toUpperCase() || "?")}</div>`;
  $("#screen").innerHTML = `
    <div class="profile-head">${avatar}<div style="flex:1">
      <div style="font-size:18px;font-weight:600">${esc(u.username)}</div>
      <div style="color:var(--text-dim);font-size:13px">${esc(u.email)}</div>
      <div style="color:var(--text-dim);font-size:12px;margin-top:4px">${ic("home", 12)} ${u.bairro_residencia ? esc(u.bairro_residencia) : "Residência não informada"}</div>
      <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn btn-secondary" id="edit" style="padding:6px 12px;font-size:13px">Editar Perfil</button>
      <button class="btn btn-secondary" id="resid" style="padding:6px 12px;font-size:13px">${ic("home", 13)} Residência</button></div></div></div>
    <div class="metrics">
      <div class="metric"><span class="ico" style="color:var(--primary)">${ic("list", 18)}</span><div class="num">${s.total}</div><div class="lbl">Meus Problemas</div></div>
      <div class="metric"><span class="ico" style="color:var(--st-reportado)">${ic("clock", 18)}</span><div class="num">${s.pendentes}</div><div class="lbl">Pendentes</div></div>
      <div class="metric"><span class="ico" style="color:var(--st-analise)">${ic("trend", 18)}</span><div class="num">${s.em_andamento}</div><div class="lbl">Em Andamento</div></div>
      <div class="metric"><span class="ico" style="color:var(--st-resolvido)">${ic("check", 18)}</span><div class="num">${s.resolvidos}</div><div class="lbl">Resolvidos</div></div>
    </div>
    <div class="section-title">Meus Reportes (${s.total})</div>
    <div class="chip-tabs wrap">${[["todos", "Todos"], ["reportado", "Pendentes"], ["analise", "Em Análise"], ["andamento", "Em Andamento"], ["resolvido", "Resolvidos"]].map(([k, l]) => `<div class="chip ${perfilFiltro === k ? "active" : ""}" data-pf="${k}">${l}</div>`).join("")}</div>
    <div id="my-list"><div class="empty">Carregando…</div></div>`;
  $("#edit").onclick = openEditProfile;
  $("#resid").onclick = () => openResidencia(() => { state.view = "perfil"; render(); });
  document.querySelectorAll("[data-pf]").forEach((el) => (el as HTMLElement).onclick = () => { perfilFiltro = (el as HTMLElement).dataset.pf!; viewPerfil(); });
  await loadMyList();
}

async function loadMyList() {
  const params = new URLSearchParams({ mine: "1" }); if (perfilFiltro !== "todos") params.set("status", perfilFiltro);
  const r = await api<{ problems: Problem[] }>(`/problems?${params}`);
  const list = document.getElementById("my-list"); if (!list) return;
  list.innerHTML = r.problems.length ? r.problems.map(problemCard).join("") : `<div class="empty">Nenhum reporte aqui ainda</div>`;
  bindCards();
}

// Editar perfil em tela cheia (foto, nome — só pode mudar 1x — e e-mail).
function openEditProfile() {
  const u = state.user!; const nameLocked = !!u.username_changed; let foto = u.foto_url || null;
  const ov = document.createElement("div"); ov.className = "fullscreen";
  const draw = () => {
    const av = foto ? `<div class="avatar avatar-lg"><img src="${foto}" /></div>` : `<div class="avatar avatar-lg">${esc(u.username[0]?.toUpperCase() || "?")}</div>`;
    ov.innerHTML = `
      <div class="fs-header"><button class="icon-btn" id="fx">${ic("back", 20)}</button><div class="fs-title">Editar Perfil</div></div>
      <div class="fs-body" id="fs-body">
        <div class="fs-cap">FOTO DE PERFIL</div>
        <div class="fs-photo">${av}</div>
        <button class="btn btn-dark fs-alterar" id="alterar">${ic("upload", 16)} Alterar Foto</button>
        <input type="file" id="e-file" accept="image/*" hidden />
        <div class="fs-field"><div class="fs-cap">NOME</div>
          ${nameLocked ? `<div class="fs-val">${esc(u.username)}</div><div class="fs-hint">Coletado no cadastro — não pode ser alterado</div>` : `<input id="e-name" value="${esc(u.username)}" /><div class="fs-hint">Pode ser alterado apenas uma vez</div>`}</div>
        <div class="fs-field"><div class="fs-cap">E-MAIL</div><input id="e-email" type="email" value="${esc(u.email)}" /></div>
      </div>
      <div class="fs-footer"><button class="btn btn-dark" id="cancel" style="flex:1">Cancelar</button><button class="btn btn-white" id="save" style="flex:1">Salvar</button></div>`;
    enableDragScroll(ov.querySelector("#fs-body"));
    ov.querySelector("#fx")!.addEventListener("click", () => ov.remove());
    ov.querySelector("#cancel")!.addEventListener("click", () => ov.remove());
    const file = ov.querySelector("#e-file") as HTMLInputElement;
    ov.querySelector("#alterar")!.addEventListener("click", () => file.click());
    file.onchange = () => { const f = file.files?.[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { foto = rd.result as string; draw(); }; rd.readAsDataURL(f); };
    ov.querySelector("#save")!.addEventListener("click", async () => {
      const body: any = { email: (ov.querySelector("#e-email") as HTMLInputElement).value.trim(), foto_url: foto };
      if (!nameLocked) body.username = (ov.querySelector("#e-name") as HTMLInputElement).value.trim();
      try { const r = await api<{ token: string; user: User }>("/auth/me", { method: "PUT", body: JSON.stringify(body) }); setToken(r.token, r.user); ov.remove(); toast("Perfil atualizado"); viewPerfil(); } catch (e: any) { toast(e.message); }
    });
  };
  draw(); $("#phone").appendChild(ov);
}
