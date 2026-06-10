// ============================================================
//  ABA: Segurança (rank de violência + denúncias de insegurança)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, state, toast, fmtDateTime, makeMap, renderAuth, fullScreen, bairroSelect } from "../core";
import { render } from "../nav";

// Tabelas de tradução usadas aqui e na aba Bairros (safetyCard é exportada).
export const SAFE_TIPO: Record<string, string> = { assalto: "Assalto", furto: "Furto", iluminacao: "Iluminação precária", trafico: "Tráfico", vandalismo: "Vandalismo", outro: "Outro" };
export const GRAV_LABEL: Record<string, string> = { baixa: "Baixa", media: "Média", alta: "Alta" };
export const GRAV_COLOR: Record<string, string> = { baixa: "var(--text-dim)", media: "var(--st-reportado)", alta: "var(--pr-urgente)" };
const NIVEL: Record<string, { lbl: string; col: string }> = { baixo: { lbl: "Calmo", col: "var(--st-resolvido)" }, medio: { lbl: "Atenção", col: "var(--st-reportado)" }, alto: { lbl: "Crítico", col: "var(--pr-urgente)" } };

export async function viewSeguranca() {
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  const [rank, rep] = await Promise.all([api<{ ranking: any[] }>("/safety/ranking"), api<{ reports: any[] }>("/safety/reports")]);
  $("#screen").innerHTML = `
    <div class="page-head"><div><h1>Segurança</h1><div class="sub">Rank de violência e denúncias por bairro</div></div>
      <button class="btn btn-primary btn-report" id="nova">+ Denunciar</button></div>
    <div class="info-box danger">${ic("shieldAlert", 16)} Denúncias servem para alertar a comunidade. Em emergência, ligue <b>190</b>.</div>
    <div id="sf-map" class="leaflet-box" style="height:200px;margin-bottom:14px"></div>
    <div class="section-title">${ic("shieldAlert", 15)} Rank de violência nos bairros</div>
    <div class="panel">${rank.ranking.length ? rank.ranking.map((b, i) => safetyRankRow(b, i)).join("") : `<div class="empty">Sem dados ainda</div>`}</div>
    <div class="section-title">Denúncias recentes (${rep.reports.length})</div>
    <div>${rep.reports.length ? rep.reports.map(safetyCard).join("") : `<div class="empty">Nenhuma denúncia</div>`}</div>`;
  $("#nova").onclick = () => openSafetyForm();
  makeMap($("#sf-map"), { zoom: 12 }).then((gm) => rep.reports.filter((r) => r.latitude).forEach((r) => gm.addMarker(r.latitude, r.longitude, r.gravidade === "alta" ? "#e74c3c" : r.gravidade === "media" ? "#f5a623" : "#7a869c")));
}

function safetyRankRow(b: any, i: number) {
  const n = NIVEL[b.nivel] || NIVEL.baixo;
  return `<div class="rank-item">
    <div class="rank-pos ${i < 3 ? "gold" : ""}">${i + 1}</div>
    <div class="rank-name">${esc(b.bairro)}<div class="bar-track" style="margin-top:6px"><div class="bar-fill" style="width:${b.indice}%;background:${n.col}"></div></div></div>
    <div class="safe-nivel" style="color:${n.col}">${b.total} casos<br/><b>${n.lbl}</b></div></div>`;
}

// Cartão de denúncia — exportado porque a aba Bairros também o usa.
export function safetyCard(r: any) {
  return `<div class="safe-card" style="--gc:${GRAV_COLOR[r.gravidade]}">
    <div class="safe-top"><span class="safe-tipo">${ic("shieldAlert", 13)} ${SAFE_TIPO[r.tipo] || r.tipo}</span><span class="grav" style="color:${GRAV_COLOR[r.gravidade]}">${GRAV_LABEL[r.gravidade]}</span></div>
    <div class="safe-desc">${esc(r.descricao)}</div>
    <div class="safe-meta">${ic("pin", 12)} ${esc(r.bairro)} · ${fmtDateTime(r.data_hora)} · ${r.username ? esc(r.username) : "anônimo"}</div></div>`;
}

function openSafetyForm() {
  if (!state.user) { renderAuth("login"); return; }
  let lat: number | null = null, lng: number | null = null;
  fullScreen("Nova Denúncia", (body, close) => {
    body.innerHTML = `
      <div class="info-box danger" style="margin-top:0">${ic("shieldAlert", 15)} Em caso de emergência ligue <b>190</b>. Aqui você alerta a vizinhança.</div>
      <div class="fs-field"><div class="fs-cap">BAIRRO</div>${bairroSelect("sf-bairro", state.user!.bairro_residencia || "")}</div>
      <div class="fs-field"><div class="fs-cap">TIPO</div><select id="sf-tipo">${Object.entries(SAFE_TIPO).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
      <div class="fs-field"><div class="fs-cap">GRAVIDADE</div><select id="sf-grav"><option value="baixa">Baixa</option><option value="media" selected>Média</option><option value="alta">Alta</option></select></div>
      <div class="fs-field"><div class="fs-cap">DESCRIÇÃO</div><textarea id="sf-desc" placeholder="O que aconteceu?"></textarea></div>
      <label class="check-row"><input type="checkbox" id="sf-anon" /> Denunciar de forma anônima</label>
      <button class="btn btn-secondary btn-block" id="sf-gps" style="margin:8px 0">${ic("locate", 15)} Usar minha localização</button>
      <div class="panel-sub" id="sf-coord">Sem localização marcada.</div>
      <button class="btn btn-primary btn-block" id="sf-save" style="margin-top:12px">Enviar Denúncia</button>`;
    body.querySelector("#sf-gps")!.addEventListener("click", () => navigator.geolocation?.getCurrentPosition((p) => { lat = p.coords.latitude; lng = p.coords.longitude; (body.querySelector("#sf-coord") as HTMLElement).textContent = `Local: ${lat.toFixed(4)}, ${lng.toFixed(4)}`; }, () => toast("Não foi possível obter localização")));
    body.querySelector("#sf-save")!.addEventListener("click", async () => {
      const bairro = (body.querySelector("#sf-bairro") as HTMLSelectElement).value;
      const descricao = (body.querySelector("#sf-desc") as HTMLTextAreaElement).value.trim();
      if (!bairro || !descricao) return toast("Preencha bairro e descrição");
      try {
        await api("/safety/reports", { method: "POST", body: JSON.stringify({ bairro, tipo: (body.querySelector("#sf-tipo") as HTMLSelectElement).value, gravidade: (body.querySelector("#sf-grav") as HTMLSelectElement).value, descricao, latitude: lat, longitude: lng, anonimo: (body.querySelector("#sf-anon") as HTMLInputElement).checked }) });
        toast("Denúncia enviada"); close(); state.view = "seguranca"; render();
      } catch (e: any) { toast(e.message); }
    });
  });
}
