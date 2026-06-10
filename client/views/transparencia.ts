// ============================================================
//  ABA: Portal da Transparência (dados públicos consolidados)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, fmtDateTime, pctBadge } from "../core";

export async function viewTransparencia() {
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  const t = await api<any>("/transparencia");
  const maxSec = Math.max(1, ...t.secretarias.map((s: any) => s.total));
  $("#screen").innerHTML = `
    <div class="page-head"><div><h1>Portal da Transparência</h1><div class="sub">Dados abertos de Volta Redonda</div></div></div>
    <div class="transp-banner">${ic("building", 18)}<div>Informação pública e atualizada sobre a atuação na cidade. <span>Atualizado em ${fmtDateTime(t.atualizado_em)}</span></div></div>
    <div class="metrics">
      <div class="metric"><span class="ico" style="color:var(--primary)">${ic("list", 18)}</span><div class="num">${t.problemas.total}</div><div class="lbl">Demandas registradas</div></div>
      <div class="metric"><span class="ico" style="color:var(--st-resolvido)">${ic("check", 18)}</span><div class="num">${t.problemas.taxa}%</div><div class="lbl">Taxa de resolução</div></div>
      <div class="metric"><span class="ico" style="color:var(--st-analise)">${ic("clock", 18)}</span><div class="num">${t.problemas.tempo_medio_horas}h</div><div class="lbl">Tempo médio</div></div>
      <div class="metric"><span class="ico" style="color:var(--st-reportado)">${ic("alert", 18)}</span><div class="num">${t.problemas.pendentes}</div><div class="lbl">Em aberto</div></div>
    </div>
    <div class="panel"><div class="panel-title">${ic("building", 15)} Desempenho por secretaria</div><div class="panel-sub">Demandas atendidas por cada setor responsável</div>
      ${t.secretarias.map((s: any) => `<div class="transp-sec"><div class="ts-head"><span>${esc(s.setor)}</span><span class="ts-taxa" style="color:${s.taxa >= 50 ? "var(--st-resolvido)" : "var(--st-reportado)"}">${s.taxa}% resolvido</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${(s.total / maxSec) * 100}%;background:var(--accent)"></div></div>
        <div class="ts-meta">${s.resolvidos}/${s.total} resolvidos · ${s.total - s.resolvidos} pendentes</div></div>`).join("")}
    </div>
    <div class="panel"><div class="panel-title">${ic("pin", 15)} Bairros mais demandantes</div>
      ${t.bairros.map((b: any, i: number) => `<div class="rank-item"><div class="rank-pos ${i < 3 ? "gold" : ""}">${i + 1}</div><div class="rank-name">${esc(b.bairro)}</div><div class="rank-count">${b.total} demandas</div>${pctBadge(b.taxa)}</div>`).join("")}
    </div>
    <div class="transp-grid">
      <div class="transp-cell"><div class="tc-ic" style="color:var(--pr-urgente)">${ic("shieldAlert", 20)}</div><div class="tc-num">${t.seguranca.total}</div><div class="tc-lbl">Denúncias de segurança<br/><span>${t.seguranca.graves} graves</span></div></div>
      <div class="transp-cell"><div class="tc-ic" style="color:var(--st-resolvido)">${ic("checkCircle", 20)}</div><div class="tc-num">${t.casos.total}</div><div class="tc-lbl">Casos resolvidos<br/><span>${t.casos.confirmados} confirmados</span></div></div>
      <div class="transp-cell"><div class="tc-ic" style="color:var(--accent)">${ic("users", 20)}</div><div class="tc-num">${t.comunidade.membros}</div><div class="tc-lbl">Membros na comunidade<br/><span>${t.comunidade.posts} publicações</span></div></div>
      <div class="transp-cell"><div class="tc-ic" style="color:var(--st-analise)">${ic("life", 20)}</div><div class="tc-num">${t.suporte.total}</div><div class="tc-lbl">Chamados de suporte<br/><span>${t.suporte.abertos} abertos</span></div></div>
    </div>
    <div class="transp-foot">${ic("alert", 13)} Dados gerados automaticamente a partir dos registros cidadãos e oficiais da plataforma.</div>`;
}
