// ============================================================
//  ABA: Estatísticas Públicas (transparência simples dos dados)
// ============================================================
import { app, shell, bindShell, $, api, ic, catInfo, catGlyph, STATUS_LABEL, STATUS_COLOR } from "../core";

export async function viewEstatisticas() {
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  const s = await api<any>("/stats"); const dist = s.distribuicao_status;
  const maxStatus = Math.max(1, ...Object.values(dist).map((n: any) => n));
  const maxTempo = Math.max(1, ...s.tempo_por_categoria.map((t: any) => t.horas));
  $("#screen").innerHTML = `
    <div class="page-head"><div><h1>Estatísticas Públicas</h1><div class="sub">Transparência nos dados da cidade</div></div></div>
    <div class="stat-list">
      <div class="stat-row"><div><div class="stat-lbl">Total de Problemas</div><div class="stat-num">${s.total}</div></div><div class="stat-ico" style="color:var(--primary)">${ic("list", 20)}</div></div>
      <div class="stat-row"><div><div class="stat-lbl">Taxa de Resolução</div><div class="stat-num">${s.taxa_resolucao}% <span class="pct-up" style="font-size:13px">↗</span></div></div><div class="stat-ico" style="color:var(--st-resolvido)">${ic("trend", 20)}</div></div>
      <div class="stat-row"><div><div class="stat-lbl">Tempo Médio de Resolução</div><div class="stat-num">${s.tempo_medio_horas}h</div></div><div class="stat-ico" style="color:var(--st-analise)">${ic("clock", 20)}</div></div>
      <div class="stat-row"><div><div class="stat-lbl">Pendentes</div><div class="stat-num">${s.pendentes}</div></div><div class="stat-ico" style="color:var(--st-andamento)">${ic("clock", 20)}</div></div>
    </div>
    <div class="panel"><div class="panel-title">Distribuição por Status</div>
      ${["reportado", "analise", "andamento", "resolvido"].map((st) => `<div class="bar-row"><div class="bar-label"><span>${STATUS_LABEL[st]}</span><span>${dist[st]}</span></div><div class="bar-track"><div class="bar-fill" style="width:${dist[st] / maxStatus * 100}%;background:${STATUS_COLOR[st]}"></div></div></div>`).join("")}</div>
    <div class="panel"><div class="panel-title">Tempo Médio de Resolução por Categoria</div>
      ${s.tempo_por_categoria.map((t: any) => { const c = catInfo(t.categoria); return `<div class="bar-row"><div class="bar-label"><span class="bl-cat">${catGlyph(t.categoria, 15)} ${c.nome}</span><span>${t.horas}h</span></div><div class="bar-track"><div class="bar-fill" style="width:${t.horas / maxTempo * 100}%;background:${c.color}"></div></div></div>`; }).join("")}</div>`;
}
