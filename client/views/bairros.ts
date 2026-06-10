// ============================================================
//  ABA: Bairros (perfil de cada bairro de Volta Redonda)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, makeMap, fullScreen, problemCard, openDetail, type Problem } from "../core";
import { openGroup } from "./comunidade";
import { safetyCard } from "./seguranca";

export async function viewBairros() {
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  const { bairros } = await api<{ bairros: any[] }>("/bairros");
  $("#screen").innerHTML = `
    <div class="page-head"><div><h1>Bairros de Volta Redonda</h1><div class="sub">Perfil de cada bairro da cidade</div></div></div>
    <div class="bairro-grid">${bairros.map(bairroCard).join("")}</div>`;
  document.querySelectorAll("[data-bairro]").forEach((el) => (el as HTMLElement).onclick = () => openBairro((el as HTMLElement).dataset.bairro!));
}

function bairroCard(b: any) {
  return `<div class="bairro-card" data-bairro="${esc(b.nome)}">
    <div class="bk-head"><div class="bk-name">${esc(b.nome)}</div><span class="bk-regiao">${esc(b.regiao || "")}</span></div>
    <div class="bk-stats">
      <div><b>${b.problemas}</b><span>problemas</span></div>
      <div><b style="color:var(--st-resolvido)">${b.taxa}%</b><span>resolvidos</span></div>
      <div><b style="color:${b.inseguranca ? "var(--pr-urgente)" : "var(--text-dim)"}">${b.inseguranca}</b><span>denúncias</span></div>
      <div><b>${b.moradores}</b><span>moradores</span></div>
    </div></div>`;
}

async function openBairro(nome: string) {
  const d = await api<{ stats: any; problemas: Problem[]; seguranca: any[]; casos: any[] }>(`/bairros/${encodeURIComponent(nome)}`);
  fullScreen(nome, (body) => {
    body.innerHTML = `
      <div id="bp-map" class="leaflet-box" style="height:180px;margin-bottom:14px"></div>
      <div class="metrics">
        <div class="metric"><span class="ico" style="color:var(--primary)">${ic("list", 18)}</span><div class="num">${d.stats.problemas}</div><div class="lbl">Problemas</div></div>
        <div class="metric"><span class="ico" style="color:var(--st-resolvido)">${ic("check", 18)}</span><div class="num">${d.stats.taxa}%</div><div class="lbl">Resolvidos</div></div>
        <div class="metric"><span class="ico" style="color:var(--pr-urgente)">${ic("shieldAlert", 18)}</span><div class="num">${d.stats.inseguranca}</div><div class="lbl">Denúncias</div></div>
        <div class="metric"><span class="ico" style="color:var(--st-analise)">${ic("users", 18)}</span><div class="num">${d.stats.moradores}</div><div class="lbl">Moradores</div></div>
      </div>
      ${d.stats.group_id ? `<button class="btn btn-secondary btn-block" id="bp-grupo" style="margin-bottom:14px">${ic("users", 15)} Abrir grupo do bairro</button>` : ""}
      <div class="section-title">Problemas recentes</div>
      <div>${d.problemas.length ? d.problemas.map((p) => problemCard(p as any)).join("") : `<div class="empty">Nenhum</div>`}</div>
      <div class="section-title">Segurança</div>
      <div>${d.seguranca.length ? d.seguranca.map(safetyCard).join("") : `<div class="empty">Sem denúncias</div>`}</div>`;
    makeMap(body.querySelector("#bp-map") as HTMLElement, { center: { lat: d.stats.lat, lng: d.stats.lng }, zoom: 14 }).then((gm) => { gm.addMarker(d.stats.lat, d.stats.lng, "#f5a623"); d.problemas.filter((p) => p.latitude).forEach((p) => gm.addCatMarker(p, () => openDetail(p.id))); });
    body.querySelectorAll("[data-pid]").forEach((el) => (el as HTMLElement).onclick = () => openDetail(Number((el as HTMLElement).dataset.pid)));
    const gb = body.querySelector("#bp-grupo"); if (gb) gb.addEventListener("click", () => openGroup(d.stats.group_id));
  });
}
