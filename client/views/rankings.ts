// ============================================================
//  ABA: Rankings (bairros e categorias mais afetados, com troféus)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, catInfo, catGlyph, catIcon, pctBadge } from "../core";

const TROPHY_COLOR = ["#FFD24A", "#C6CDD8", "#D08B4F"];
function trophy(i: number, size = 24) { return `<span class="tphy" style="color:${TROPHY_COLOR[i] || "var(--text-dim)"}">${ic("trophy", size)}</span>`; }

export async function viewRankings() {
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  const s = await api<any>("/stats");
  $("#screen").innerHTML = `
    <div class="page-head"><div><h1>Rankings</h1><div class="sub">Acompanhe os bairros e categorias mais afetados</div></div></div>
    <div class="panel"><div class="panel-title">${ic("pin", 16)} Ranking por Bairro</div>
      ${s.ranking_bairros.map((b: any, i: number) => `
        <div class="rank2">
          <div class="rank2-pos">${i < 3 ? trophy(i, 26) : `<span class="rank-num">${i + 1}</span>`}</div>
          <div class="rank2-main"><div class="rank2-name">${esc(b.bairro)} <span class="rank2-cat">${catGlyph(b.top_categoria, 14)}</span></div>
            <div class="rank2-stats"><span>${ic("alert", 13)} ${b.total} problemas</span><span>${ic("checkCircle", 13)} ${b.resolvidos} resolvidos</span></div>
            <div class="bar-track" style="margin-top:6px"><div class="bar-fill" style="width:${b.percentual}%;background:var(--st-resolvido)"></div></div></div>
          ${pctBadge(b.percentual)}</div>`).join("")}
    </div>
    <div class="panel"><div class="panel-title">${ic("bars", 16)} Ranking por Categoria</div>
      ${s.ranking_categorias.map((c: any) => { const info = catInfo(c.categoria); return `
        <div class="rank2">
          <div class="rank2-pos">${catIcon(c.categoria, 36)}</div>
          <div class="rank2-main"><div class="rank2-name">${info.nome}</div>
            <div class="rank2-stats"><span>${c.total} ocorrências</span><span>${ic("checkCircle", 13)} ${c.resolvidos} resolvidos</span></div>
            <div class="bar-track" style="margin-top:6px"><div class="bar-fill" style="width:${c.percentual}%;background:${info.color}"></div></div></div>
          <span class="pct ${c.percentual >= 50 ? "pct-up" : "pct-down"}">${c.percentual}%</span></div>`; }).join("")}
    </div>`;
}
