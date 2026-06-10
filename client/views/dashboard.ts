// ============================================================
//  ABA: Dashboard (painel geral) — métricas, categorias e rankings
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, catInfo, catGlyph, pctBadge, problemCard, bindCards, openWizard, setRealtimeHandler, type Problem } from "../core";

export async function viewDashboard() {
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  const s = await api<any>("/stats");
  const maxCat = Math.max(1, ...s.por_categoria.map((c: any) => c.n));
  $("#screen").innerHTML = `
    <div class="page-head"><div><h1>Painel Geral</h1><div class="sub">Visão geral dos problemas da cidade</div></div>
      <button class="btn btn-primary btn-report" id="rep">+ Reportar</button></div>
    <div class="metrics">
      <div class="metric"><span class="ico" style="color:var(--primary)">${ic("list", 18)}</span><div class="num">${s.total}</div><div class="lbl">Total de Problemas</div></div>
      <div class="metric"><span class="ico" style="color:var(--st-reportado)">${ic("clock", 18)}</span><div class="num">${s.pendentes}</div><div class="lbl">Pendentes</div></div>
      <div class="metric"><span class="ico" style="color:var(--st-analise)">${ic("trend", 18)}</span><div class="num">${s.em_andamento}</div><div class="lbl">Em Andamento</div></div>
      <div class="metric"><span class="ico" style="color:var(--st-resolvido)">${ic("check", 18)}</span><div class="num">${s.resolvidos}</div><div class="lbl">Resolvidos</div></div>
    </div>
    <div class="panel">
      <div class="panel-title">Problemas por Categoria</div><div class="panel-sub">Clique numa barra para ver a quantidade</div>
      ${s.por_categoria.map((c: any) => { const info = catInfo(c.categoria); return `<div class="bar-row" data-n="${c.n}">
        <div class="bar-label"><span class="bl-cat">${catGlyph(c.categoria, 15)} ${info.nome}</span><span>${c.n}</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${(c.n / maxCat) * 100}%;background:${info.color}"></div></div></div>`; }).join("")}
    </div>
    <div class="panel">
      <div class="panel-title">${ic("pin", 16)} Ranking de Bairros</div><div class="panel-sub">Bairros com mais problemas reportados</div>
      ${s.ranking_bairros.map((b: any, i: number) => rankCompact(b, i)).join("")}
    </div>
    <div class="panel"><div class="panel-title">Últimos Reportes</div>${s.ultimos_reportes.map((p: Problem) => problemCard(p)).join("")}</div>`;
  $("#rep").onclick = () => openWizard();
  bindCards(); bindBarTooltips();
  setRealtimeHandler((ev) => { if (ev === "problem:new") viewDashboard(); });
}

function bindBarTooltips() {
  document.querySelectorAll(".bar-row").forEach((el) => (el as HTMLElement).onclick = () => {
    const open = (el as HTMLElement).dataset.open === "1";
    document.querySelectorAll(".bar-tip").forEach((t) => t.remove());
    document.querySelectorAll(".bar-row").forEach((r) => (r as HTMLElement).dataset.open = "0");
    if (open) return;
    (el as HTMLElement).dataset.open = "1";
    const tip = document.createElement("div"); tip.className = "bar-tip"; tip.textContent = `Quantidade: ${(el as HTMLElement).dataset.n} problemas`; el.appendChild(tip);
  });
}
function rankCompact(b: any, i: number) {
  return `<div class="rank-item">
    <div class="rank-pos ${i < 3 ? "gold" : ""}">${i + 1}</div>
    <div class="rank-name">${catGlyph(b.top_categoria, 14)} ${esc(b.bairro)}</div>
    <div class="rank-count">${b.total} problemas</div>${pctBadge(b.percentual)}</div>`;
}
