// ============================================================
//  ABA: Prefeitura (fila de atendimento da equipe oficial)
// ============================================================
import { app, shell, bindShell, $, api, esc, isStaff, state, problemCard, bindCards, setRealtimeHandler, type Problem } from "../core";

export async function viewPrefeitura() {
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  if (!isStaff()) { $("#screen").innerHTML = `<div class="empty">Acesso restrito à equipe oficial.</div>`; return; }
  const params = new URLSearchParams(); if (state.user!.role === "secretaria") params.set("categoria", state.user!.setor!);
  const r = await api<{ problems: Problem[] }>(`/problems?${params}`);
  const pend = r.problems.filter((p) => p.status !== "resolvido");
  $("#screen").innerHTML = `
    <div class="page-head"><div><h1>Prefeitura</h1><div class="sub">${state.user!.role === "admin" ? "Gestão de todos os problemas" : "Setor: " + esc(state.user!.setor!)}</div></div></div>
    <div class="section-title">Fila de atendimento (${pend.length})</div>
    ${pend.length ? pend.map(problemCard).join("") : `<div class="empty">Nada pendente 🎉</div>`}`;
  bindCards();
  setRealtimeHandler((ev) => { if (ev === "problem:new" || ev === "problem:update") viewPrefeitura(); });
}
