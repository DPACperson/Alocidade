// ============================================================
//  ABA: Mapa (Google Maps/Leaflet, tempo real, preview ao clicar no pino)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, CAT, catInfo, catIcon, statusBadge, prioBadge, makeMap, openWizard, openDetail, toast, filters, ui, state, setRealtimeHandler, type GeoMap, type Problem } from "../core";
import { render } from "../nav";

let mapInstance: GeoMap | null = null;
let mapCount = 0;

// Chamado pelo router ao sair da aba Mapa, para liberar o mapa da memória.
export function teardownMap() { if (mapInstance) { mapInstance.destroy(); mapInstance = null; } }

export async function viewMapa() {
  app().innerHTML = shell(`
    <div class="page-head"><div><h1>Mapa de Volta Redonda</h1><div class="sub" id="map-sub">Carregando…</div></div>
      <button class="btn btn-primary btn-report" id="rep">+ Reportar</button></div>
    <div class="map-wrap"><div id="big-map" class="leaflet-box leaflet-big"></div>
      <button class="map-exit" id="map-x" title="Sair do mapa">${ic("close", 20)}</button></div>
    <div class="map-legend">${Object.entries(CAT).map(([k, c]) => `<span class="leg"><i style="background:${c.color}"></i>${c.nome}</span>`).join("")}</div>`);
  bindShell();
  $("#rep").onclick = () => openWizard();
  $("#map-x").onclick = () => { state.view = "dashboard"; render(); };

  const r = await api<{ problems: Problem[] }>("/problems");
  const withGeo = r.problems.filter((p) => p.latitude && p.longitude);
  mapCount = withGeo.length;
  $("#map-sub").textContent = `${mapCount} problemas mapeados`;
  mapInstance = await makeMap($("#big-map"), { zoom: 13 });
  withGeo.forEach((p) => mapInstance!.addCatMarker(p, () => mapPreview(p)));
  setRealtimeHandler((ev, data) => {
    if (ev === "problem:new" && data?.latitude && mapInstance) {
      mapInstance.addCatMarker(data, () => mapPreview(data)); mapCount++;
      const sub = document.getElementById("map-sub"); if (sub) sub.textContent = `${mapCount} problemas mapeados`;
      toast("📍 Novo problema reportado no mapa");
    }
  });
}

// Cartão de preview que abre ao clicar num pino.
function mapPreview(p: Problem) {
  const sheet = document.createElement("div"); sheet.className = "preview-overlay";
  sheet.innerHTML = `<div class="preview-card">
    <div class="pv-head">${catIcon(p.categoria, 30)}<div style="flex:1"><div class="card-title">${esc(p.titulo)}</div><div class="card-subtitle">${esc(catInfo(p.categoria).nome)}</div></div><button class="icon-btn" id="pv-x">${ic("close", 18)}</button></div>
    <div class="pv-badges">${statusBadge(p.status)} ${prioBadge(p.prioridade)} <span class="confirm-count">${ic("thumb", 13)} ${p.contagem_confirmacoes}</span></div>
    <div class="pv-desc">${esc(p.descricao)}</div>
    <div class="pv-meta">${ic("pin", 13)} ${esc(p.endereco)} — ${esc(p.bairro)}</div>
    <div class="pv-actions"><button class="btn btn-secondary" id="pv-close" style="flex:1">Fechar</button><button class="btn btn-primary" id="pv-go" style="flex:1.4">Ir ao problema ${ic("arrowRight", 15)}</button></div>
  </div>`;
  const close = () => sheet.remove();
  sheet.querySelector("#pv-x")!.addEventListener("click", close);
  sheet.querySelector("#pv-close")!.addEventListener("click", close);
  sheet.querySelector("#pv-go")!.addEventListener("click", () => { close(); ui.pendingDetailId = p.id; filters.q = p.titulo; filters.categoria = ""; filters.status = ""; filters.prioridade = ""; state.view = "problemas"; render(); });
  sheet.addEventListener("click", (e) => { if (e.target === sheet) close(); });
  $("#phone").appendChild(sheet);
}
