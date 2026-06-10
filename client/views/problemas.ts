// ============================================================
//  ABA: Problemas (lista + busca + filtros)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, filters, ui, problemCard, bindCards, openWizard, openDetail, setRealtimeHandler, type Problem } from "../core";

// Configuração dos dropdowns de filtro.
const DD = {
  sort: { ic: "sort", opts: [["recentes", "Mais Recentes"], ["prioridade", "Maior Prioridade"], ["confirmacoes", "Mais Confirmações"]] },
  categoria: { ic: "grid", opts: [["", "Todas Categorias"], ["buraco", "Buraco"], ["lampada", "Lâmpada Queimada"], ["lixo", "Lixo Acumulado"], ["calcada", "Calçada Danificada"], ["esgoto", "Esgoto"], ["outros", "Outros"]] },
  status: { ic: "bolt", opts: [["", "Todos Status"], ["reportado", "Reportado"], ["analise", "Em Análise"], ["andamento", "Em Andamento"], ["resolvido", "Resolvido"]] },
  prioridade: { ic: "flag", opts: [["", "Todas Prioridades"], ["urgente", "Urgente"], ["alta", "Alta"], ["media", "Média"], ["baixa", "Baixa"]] },
} as const;

function dropdown(key: keyof typeof DD) {
  const c = DD[key]; const cur = (filters as any)[key];
  const label = (c.opts as readonly (readonly [string, string])[]).find((o) => o[0] === cur)?.[1] ?? c.opts[0][1];
  return `<div class="dd" data-dd="${key}"><button class="dd-btn" type="button"><span class="dd-ico">${ic(c.ic, 16)}</span><span class="dd-label">${label}</span><span class="dd-chev">▾</span></button>
    <div class="dd-menu hidden">${(c.opts as readonly (readonly [string, string])[]).map(([v, l]) => `<div class="dd-opt ${v === cur ? "sel" : ""}" data-val="${v}">${l}${v === cur ? ' <span class="ck">' + ic("check", 14) + "</span>" : ""}</div>`).join("")}</div></div>`;
}

export async function viewProblemas() {
  app().innerHTML = shell(`
    <div class="page-head"><div><h1>Problemas</h1><div class="sub" id="count-sub">Carregando…</div></div>
      <button class="btn btn-primary btn-report" id="rep">+ Reportar</button></div>
    <div class="search-wrap"><span class="ico">${ic("search", 17)}</span><input id="f-q" placeholder="Buscar por título, endereço ou bairro" value="${esc(filters.q)}" /></div>
    <div class="filter-stack">${dropdown("sort")}${dropdown("categoria")}${dropdown("status")}${dropdown("prioridade")}</div>
    <button class="btn btn-secondary btn-sm" id="f-reset" style="margin-bottom:10px">${ic("close", 14)} Limpar filtros</button>
    <div id="list"></div>`);
  bindShell();
  $("#rep").onclick = () => openWizard();
  let t: any; $("#f-q").oninput = (e) => { filters.q = (e.target as HTMLInputElement).value; clearTimeout(t); t = setTimeout(loadProblemList, 250); };
  $("#f-reset").onclick = () => { filters.q = ""; filters.categoria = ""; filters.status = ""; filters.prioridade = ""; filters.sort = "recentes"; viewProblemas(); };
  bindDropdowns(() => loadProblemList());
  await loadProblemList();
  if (ui.pendingDetailId) { const id = ui.pendingDetailId; ui.pendingDetailId = null; openDetail(id); }
  setRealtimeHandler((ev) => { if (ev === "problem:new") loadProblemList(); });
}

function bindDropdowns(onChange: () => void) {
  document.querySelectorAll(".dd").forEach((dd) => {
    const btn = dd.querySelector(".dd-btn") as HTMLElement; const menu = dd.querySelector(".dd-menu") as HTMLElement;
    btn.onclick = (e) => { e.stopPropagation(); document.querySelectorAll(".dd-menu").forEach((m) => { if (m !== menu) m.classList.add("hidden"); }); menu.classList.toggle("hidden"); };
    menu.querySelectorAll(".dd-opt").forEach((opt) => (opt as HTMLElement).onclick = () => {
      const key = (dd as HTMLElement).dataset.dd as keyof typeof DD; (filters as any)[key] = (opt as HTMLElement).dataset.val;
      (dd.querySelector(".dd-label") as HTMLElement).textContent = (opt as HTMLElement).textContent!.trim();
      menu.classList.add("hidden"); onChange();
    });
  });
  document.addEventListener("click", () => document.querySelectorAll(".dd-menu").forEach((m) => m.classList.add("hidden")), { once: true });
}

async function loadProblemList() {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.categoria) params.set("categoria", filters.categoria);
  if (filters.status) params.set("status", filters.status);
  if (filters.prioridade) params.set("prioridade", filters.prioridade);
  if (filters.sort) params.set("sort", filters.sort);
  const r = await api<{ problems: Problem[] }>(`/problems?${params}`);
  const total = await api<any>("/stats").then((s) => s.total).catch(() => r.problems.length);
  const sub = document.getElementById("count-sub"); if (sub) sub.textContent = `${r.problems.length} de ${total} problemas`;
  const list = document.getElementById("list"); if (!list) return;
  list.innerHTML = r.problems.length ? r.problems.map(problemCard).join("") : `<div class="empty"><div class="big">${ic("search", 40)}</div>Nenhum problema encontrado</div>`;
  bindCards();
}
