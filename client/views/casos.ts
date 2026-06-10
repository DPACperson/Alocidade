// ============================================================
//  ABA: Casos Resolvidos (antes/depois + votação)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, state, toast, renderAuth, fullScreen, pickPhoto, bairroSelect, type Problem } from "../core";
import { render } from "../nav";

export async function viewCasos() {
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  const { cases } = await api<{ cases: any[] }>("/cases");
  $("#screen").innerHTML = `
    <div class="page-head"><div><h1>Casos Resolvidos</h1><div class="sub">Antes e depois das melhorias na cidade</div></div>
      <button class="btn btn-primary btn-report" id="novo">+ Publicar</button></div>
    <div id="cases">${cases.length ? cases.map(caseCard).join("") : `<div class="empty"><div class="big">${ic("checkCircle", 40)}</div>Nenhum caso publicado ainda</div>`}</div>`;
  $("#novo").onclick = () => openCaseForm();
  bindCaseActions();
}

function caseCard(c: any) {
  const total = c.votos_bem + c.votos_mal; const pct = total ? Math.round((c.votos_bem / total) * 100) : 0;
  // Só mostra o bloco antes/depois se houver pelo menos uma foto (sem placeholders vazios).
  let baBlock = "";
  if (c.foto_antes && c.foto_depois) {
    baBlock = `<div class="case-ba">
      <div class="ba-col"><span class="ba-tag">ANTES</span><img src="${c.foto_antes}"/></div>
      <div class="ba-col"><span class="ba-tag depois">DEPOIS</span><img src="${c.foto_depois}"/></div></div>`;
  } else if (c.foto_antes || c.foto_depois) {
    const solo = c.foto_depois || c.foto_antes; const tag = c.foto_depois ? "DEPOIS" : "ANTES";
    baBlock = `<div class="case-ba single"><div class="ba-col"><span class="ba-tag ${c.foto_depois ? "depois" : ""}">${tag}</span><img src="${solo}"/></div></div>`;
  }
  return `<div class="case-card">
    ${baBlock}
    <div class="case-body">
      <div class="case-title">${esc(c.titulo)}</div>
      <div class="case-meta">${ic("pin", 12)} ${esc(c.bairro)} · por ${esc(c.username)} <span class="src-badge ${c.resolvido_por}">${c.resolvido_por === "prefeitura" ? "Prefeitura" : "Cidadão"}</span>${c.confirmado_dono ? `<span class="src-badge ok">${ic("check", 11)} Confirmado pelo autor</span>` : ""}</div>
      ${c.descricao ? `<div class="case-desc">${esc(c.descricao)}</div>` : ""}
      <div class="vote-bar"><div class="vb-fill" style="width:${pct}%"></div></div>
      <div class="vote-row">
        <button class="vote-btn up ${c.meu_voto === 1 ? "on" : ""}" data-vote="1" data-cid="${c.id}">${ic("thumb", 14)} Bem feito (${c.votos_bem})</button>
        <button class="vote-btn down ${c.meu_voto === 0 ? "on" : ""}" data-vote="0" data-cid="${c.id}">${ic("thumb", 14)} Mal feito (${c.votos_mal})</button>
        ${c.sou_dono ? `<button class="btn btn-secondary btn-sm" data-owner="${c.id}">${c.confirmado_dono ? "Desfazer" : "Confirmar solução"}</button>` : ""}
      </div>
    </div></div>`;
}

function bindCaseActions() {
  document.querySelectorAll("[data-vote]").forEach((el) => (el as HTMLElement).onclick = async () => {
    if (!state.user) return renderAuth("login");
    try { await api(`/cases/${(el as HTMLElement).dataset.cid}/vote`, { method: "POST", body: JSON.stringify({ bem_feito: (el as HTMLElement).dataset.vote === "1" }) }); viewCasos(); } catch (e: any) { toast(e.message); }
  });
  document.querySelectorAll("[data-owner]").forEach((el) => (el as HTMLElement).onclick = async () => {
    try { await api(`/cases/${(el as HTMLElement).dataset.owner}/owner-confirm`, { method: "POST" }); toast("Atualizado"); viewCasos(); } catch (e: any) { toast(e.message); }
  });
}

function openCaseForm() {
  if (!state.user) { renderAuth("login"); return; }
  let antes: string | null = null, depois: string | null = null, problema_id: any = "";
  fullScreen("Publicar Caso Resolvido", (body, close) => {
    api<{ problems: Problem[] }>("/problems?mine=1").then((r) => {
      const meus = r.problems.filter((p) => p.status === "resolvido");
      body.innerHTML = `
        <div class="fs-field"><div class="fs-cap">TÍTULO</div><input id="cf-tit" placeholder="Ex: Buraco da Rua X foi tapado" /></div>
        <div class="fs-field"><div class="fs-cap">BAIRRO</div>${bairroSelect("cf-bairro", state.user!.bairro_residencia || "")}</div>
        ${meus.length ? `<div class="fs-field"><div class="fs-cap">VINCULAR A UM PROBLEMA SEU (opcional)</div><select id="cf-prob"><option value="">Nenhum</option>${meus.map((p) => `<option value="${p.id}">${esc(p.titulo)}</option>`).join("")}</select></div>` : ""}
        <div class="fs-field"><div class="fs-cap">DESCRIÇÃO</div><textarea id="cf-desc" placeholder="Conte como ficou…"></textarea></div>
        <div class="ba-pick">
          <label class="photo-drop sm" id="pick-antes"><div>${ic("camera", 22)}</div><div>Foto ANTES</div></label>
          <label class="photo-drop sm" id="pick-depois"><div>${ic("camera", 22)}</div><div>Foto DEPOIS</div></label>
        </div>
        <button class="btn btn-primary btn-block" id="cf-save" style="margin-top:14px">Publicar Caso</button>`;
      const pa = body.querySelector("#pick-antes") as HTMLElement, pd = body.querySelector("#pick-depois") as HTMLElement;
      pa.onclick = () => pickPhoto((d) => { antes = d; pa.innerHTML = `<img src="${d}"/>`; });
      pd.onclick = () => pickPhoto((d) => { depois = d; pd.innerHTML = `<img src="${d}"/>`; });
      body.querySelector("#cf-save")!.addEventListener("click", async () => {
        const titulo = (body.querySelector("#cf-tit") as HTMLInputElement).value.trim();
        const bairro = (body.querySelector("#cf-bairro") as HTMLSelectElement).value;
        const desc = (body.querySelector("#cf-desc") as HTMLTextAreaElement).value.trim();
        const ps = body.querySelector("#cf-prob") as HTMLSelectElement | null; problema_id = ps?.value || null;
        if (!titulo || !bairro) return toast("Preencha título e bairro");
        try { await api("/cases", { method: "POST", body: JSON.stringify({ titulo, bairro, descricao: desc, foto_antes: antes, foto_depois: depois, problema_id }) }); toast("Caso publicado!"); close(); state.view = "casos"; render(); } catch (e: any) { toast(e.message); }
      });
    });
  });
}
