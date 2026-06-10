// ============================================================
//  ABA: Moderação (equipe/prefeitura) — posts, palavras banidas, chamados, erros
//   - Posts: prefeitura + secretaria podem apagar
//   - Palavras banidas / Chamados / Erros: somente admin
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, state, toast, isStaff, fmtDateTime, CAT } from "../core";

export async function viewModeracao() {
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  if (!isStaff()) { $("#screen").innerHTML = `<div class="empty">Acesso restrito à equipe oficial.</div>`; return; }
  const isAdmin = state.user?.role === "admin";
  const tabsDef: [string, string][] = isAdmin
    ? [["posts", "Posts"], ["grupos", "Grupos"], ["usuarios", "Usuários"], ["lixeira", "Lixeira"], ["auditoria", "Auditoria"], ["palavras", "Palavras banidas"], ["chamados", "Chamados"], ["erros", "Erros"]]
    : [["posts", "Posts"]];
  let tab: string = "posts";
  const draw = async () => {
    $("#screen").innerHTML = `
      <div class="page-head"><div><h1>Moderação</h1><div class="sub">${isAdmin ? "Painel do administrador" : "Equipe de moderação · " + esc(state.user!.setor || "")}</div></div></div>
      <div class="tabs">${tabsDef.map(([k, l]) => `<div class="tab ${tab === k ? "active" : ""}" data-t="${k}">${l}</div>`).join("")}</div>
      <div id="mod"></div>`;
    document.querySelectorAll("[data-t]").forEach((el) => (el as HTMLElement).onclick = () => { tab = (el as HTMLElement).dataset.t!; draw(); });
    const mod = document.getElementById("mod")!;
    if (tab === "posts") {
      const { posts } = await api<{ posts: any[] }>("/admin/posts");
      mod.innerHTML = `<div class="info-box">${ic("trash", 15)} Apague posts que violem as regras. Disponível para prefeitura e equipes de moderação.</div>
        ${posts.length ? posts.map((p) => `<div class="modpost"><div class="mp-top"><b>${esc(p.username)}</b> <span class="mp-grp">em ${esc(p.grupo)}</span><span class="mp-date">${fmtDateTime(p.data_hora)}</span></div>
          <div class="mp-body">${esc(p.conteudo)}</div>${p.foto_url ? `<img class="post-img" src="${p.foto_url}"/>` : ""}
          <div class="mp-foot"><span>${ic("heart", 12)} ${p.likes} · ${ic("chat", 12)} ${p.comentarios}</span><button class="btn btn-secondary btn-sm" data-delpost="${p.id}">${ic("trash", 13)} Apagar</button></div></div>`).join("") : `<div class="empty">Nenhum post publicado</div>`}`;
      mod.querySelectorAll("[data-delpost]").forEach((el) => (el as HTMLElement).onclick = async () => { try { await api(`/community/posts/${(el as HTMLElement).dataset.delpost}`, { method: "DELETE" }); toast("Post apagado"); draw(); } catch (e: any) { toast(e.message); } });
    } else if (tab === "grupos") {
      await drawGrupos(mod, draw);
    } else if (tab === "usuarios") {
      await drawUsuarios(mod);
    } else if (tab === "lixeira") {
      await drawLixeira(mod);
    } else if (tab === "auditoria") {
      await drawAuditoria(mod);
    } else if (tab === "palavras") {
      const { words } = await api<{ words: any[] }>("/banned-words");
      mod.innerHTML = `
        <div class="info-box">${ic("ban", 15)} Palavras aqui são bloqueadas em posts, denúncias e suporte. Apenas você (admin) pode gerenciá-las.</div>
        <div class="composer"><input id="bw-input" placeholder="Nova palavra banida…" /><button class="btn btn-primary btn-sm" id="bw-add">Adicionar</button></div>
        <div class="bw-list">${words.length ? words.map((w) => `<div class="bw-item"><span>${esc(w.palavra)}</span><button class="icon-btn" data-del="${w.id}">${ic("trash", 16)}</button></div>`).join("") : `<div class="empty">Nenhuma palavra banida</div>`}</div>`;
      document.getElementById("bw-add")!.onclick = async () => { const v = (document.getElementById("bw-input") as HTMLInputElement).value.trim(); if (!v) return; try { await api("/banned-words", { method: "POST", body: JSON.stringify({ palavra: v }) }); draw(); } catch (e: any) { toast(e.message); } };
      mod.querySelectorAll("[data-del]").forEach((el) => (el as HTMLElement).onclick = async () => { await api(`/banned-words/${(el as HTMLElement).dataset.del}`, { method: "DELETE" }); draw(); });
    } else if (tab === "chamados") {
      const { tickets } = await api<{ tickets: any[] }>("/support");
      // Filtro simples por situação — abre já mostrando o que precisa de resposta.
      const lista = tkFilter === "todos" ? tickets : tickets.filter((t) => tkFilter === "abertos" ? t.status === "aberto" : t.status !== "aberto");
      mod.innerHTML = `
        <div class="filter-stack" style="margin-bottom:10px">${chips([["abertos", `Abertos (${tickets.filter((t) => t.status === "aberto").length})`], ["respondidos", "Respondidos"], ["todos", "Todos"]], tkFilter, "tk")}</div>
        ${lista.length ? lista.map((t) => `<div class="ticket"><div class="tk-top"><span class="tk-tipo">${t.tipo}</span><span class="tk-status ${t.status}">${t.status}</span></div>
        <div class="tk-assunto">${esc(t.assunto)} <span class="tk-by">— ${esc(t.username || "anônimo")}</span></div><div class="tk-msg">${esc(t.mensagem)}</div>
        ${t.resposta ? `<div class="tk-resp"><b>Resposta:</b> ${esc(t.resposta)}</div>` : ""}
        <div class="composer" style="margin-top:8px"><input placeholder="Responder…" data-reply="${t.id}" /><button class="btn btn-primary btn-sm" data-send="${t.id}">Responder</button></div></div>`).join("") : `<div class="empty">Nenhum chamado aqui 🎉</div>`}`;
      mod.querySelectorAll("[data-chip-tk]").forEach((el) => (el as HTMLElement).onclick = () => { tkFilter = (el as HTMLElement).dataset.chipTk!; draw(); });
      mod.querySelectorAll("[data-send]").forEach((el) => (el as HTMLElement).onclick = async () => { const id = (el as HTMLElement).dataset.send; const inp = mod.querySelector(`[data-reply="${id}"]`) as HTMLInputElement; if (!inp.value.trim()) return toast("Escreva a resposta"); try { await api(`/support/${id}/responder`, { method: "POST", body: JSON.stringify({ resposta: inp.value.trim(), status: "respondido" }) }); toast("Respondido"); draw(); } catch (e: any) { toast(e.message); } });
    } else {
      const { errors } = await api<{ errors: any[] }>("/errors");
      const pendentes = errors.filter((e) => !e.resolvido);
      const lista = errFilter === "todos" ? errors : errFilter === "pendentes" ? pendentes : errors.filter((e) => e.resolvido);
      mod.innerHTML = `<div class="info-box">${ic("alert", 15)} Falhas capturadas automaticamente (servidor e app). Use para diagnóstico.</div>
        <div class="filter-stack" style="margin-bottom:10px">${chips([["pendentes", `Pendentes (${pendentes.length})`], ["resolvidos", "Resolvidos"], ["todos", "Todos"]], errFilter, "err")}</div>
        ${pendentes.length ? `<button class="btn btn-secondary btn-sm" id="err-all" style="margin-bottom:10px">${ic("check", 13)} Marcar todos como resolvidos</button>` : ""}
        ${lista.length ? lista.map((e) => `<div class="err-item ${e.resolvido ? "done" : ""}"><div class="err-top"><span class="err-origem">${e.origem === "server" ? "servidor" : "app"}</span><span class="err-date">${fmtDateTime(e.data_hora)}</span></div>
        <div class="err-ctx">${esc(e.contexto || "")}</div><div class="err-msg">${esc(e.mensagem)}</div>
        ${!e.resolvido ? `<button class="btn btn-secondary btn-sm" data-resolve="${e.id}">Marcar resolvido</button>` : `<span class="src-badge ok">${ic("check", 11)} resolvido</span>`}</div>`).join("") : `<div class="empty">Nenhum erro aqui 🎉</div>`}`;
      mod.querySelectorAll("[data-chip-err]").forEach((el) => (el as HTMLElement).onclick = () => { errFilter = (el as HTMLElement).dataset.chipErr!; draw(); });
      const ea = mod.querySelector("#err-all"); if (ea) (ea as HTMLElement).onclick = async () => { if (!confirm(`Marcar ${pendentes.length} erro(s) como resolvidos?`)) return; await api("/errors/resolver-todos", { method: "POST" }); toast("Tudo resolvido"); draw(); };
      mod.querySelectorAll("[data-resolve]").forEach((el) => (el as HTMLElement).onclick = async () => { await api(`/errors/${(el as HTMLElement).dataset.resolve}/resolver`, { method: "POST" }); draw(); });
    }
  };
  await draw();
}

// Estado dos filtros das abas (persistem enquanto a tela está aberta).
let errFilter = "pendentes";
let tkFilter = "abertos";

// Botõezinhos de filtro reutilizados nas abas Chamados e Erros.
function chips(opts: [string, string][], cur: string, key: string) {
  return opts.map(([v, l]) => `<button class="btn btn-sm ${v === cur ? "btn-primary" : "btn-secondary"}" data-chip-${key}="${v}">${l}</button>`).join("");
}

// ---- Aba Grupos (admin): aprovar/recusar pedidos de criação de grupo ----
async function drawGrupos(mod: HTMLElement, redraw: () => void) {
  const { requests } = await api<{ requests: any[] }>("/community/group-requests");
  mod.innerHTML = `
    <div class="info-box">${ic("users", 15)} Pedidos de criação de grupo feitos pelos moradores. Ao <b>aprovar</b>, o grupo é criado e quem pediu vira o ADM.</div>
    ${requests.length ? requests.map((r) => `<div class="user-row">
      <div class="ur-info"><b>${esc(r.nome)}</b> <span class="ur-mail">${esc(r.bairro)}</span>
        <span class="ur-mail">pedido por ${esc(r.username)} em ${fmtDateTime(r.data_hora)}</span>
        ${r.descricao ? `<span class="ur-mail">"${esc(r.descricao)}"</span>` : ""}</div>
      <div class="ur-acts">
        <button class="btn btn-primary btn-sm" data-gaprovar="${r.id}">${ic("check", 13)} Aprovar</button>
        <button class="btn btn-secondary btn-sm" data-grecusar="${r.id}">Recusar</button>
      </div></div>`).join("") : `<div class="empty">Nenhum pedido pendente 🎉</div>`}`;
  const act = (sel: string, acao: "aprovar" | "recusar") => mod.querySelectorAll(sel).forEach((el) => (el as HTMLElement).onclick = async () => {
    const id = (el as HTMLElement).dataset[acao === "aprovar" ? "gaprovar" : "grecusar"];
    try { await api(`/community/group-requests/${id}`, { method: "POST", body: JSON.stringify({ acao }) }); toast(acao === "aprovar" ? "Grupo criado!" : "Pedido recusado"); redraw(); } catch (e: any) { toast(e.message); }
  });
  act("[data-gaprovar]", "aprovar"); act("[data-grecusar]", "recusar");
}

// ---- Aba Usuários (somente admin): promover/rebaixar papéis ----
const ROLE_LABEL: Record<string, string> = { admin: "Administrador", secretaria: "Secretaria", cidadao: "Cidadão" };

async function drawUsuarios(mod: HTMLElement) {
  const load = async (q = "") => {
    const { users } = await api<{ users: any[] }>(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}`);
    mod.innerHTML = `
      <div class="info-box">${ic("shield", 15)} Defina o papel de cada usuário. Promover a <b>Administrador</b> dá acesso total (Prefeitura). "Secretaria" exige escolher o setor.</div>
      <div class="composer" style="margin-bottom:10px"><input id="us-q" placeholder="Buscar por nome ou e-mail…" value="${esc(q)}" /></div>
      ${users.map((u) => `<div class="user-row">
        <div class="ur-info"><b>${esc(u.username)}</b> <span class="ur-mail">${esc(u.email)}</span>
          <span class="papel ${u.role === "admin" ? "adm" : "exemplar"}">${ROLE_LABEL[u.role] || u.role}${u.setor ? " · " + esc(u.setor) : ""}</span></div>
        <div class="ur-acts">
          <select data-role="${u.id}">
            ${["cidadao", "secretaria", "admin"].map((r) => `<option value="${r}" ${u.role === r ? "selected" : ""}>${ROLE_LABEL[r]}</option>`).join("")}
          </select>
          <select data-setor="${u.id}" style="${u.role === "secretaria" ? "" : "display:none"}">
            ${Object.entries(CAT).map(([k, c]) => `<option value="${k}" ${u.setor === k ? "selected" : ""}>${c.nome}</option>`).join("")}
          </select>
          <button class="btn btn-primary btn-sm" data-save="${u.id}">Aplicar</button>
        </div></div>`).join("")}`;

    const q2 = mod.querySelector("#us-q") as HTMLInputElement;
    let t: any; q2.oninput = () => { clearTimeout(t); t = setTimeout(() => load(q2.value.trim()), 300); };

    // Mostra/esconde o setor conforme o papel escolhido.
    mod.querySelectorAll<HTMLSelectElement>("[data-role]").forEach((sel) => sel.onchange = () => {
      const setorSel = mod.querySelector(`[data-setor="${sel.dataset.role}"]`) as HTMLElement;
      if (setorSel) setorSel.style.display = sel.value === "secretaria" ? "" : "none";
    });

    mod.querySelectorAll<HTMLElement>("[data-save]").forEach((btn) => btn.onclick = async () => {
      const id = btn.dataset.save!;
      const role = (mod.querySelector(`[data-role="${id}"]`) as HTMLSelectElement).value;
      const setor = (mod.querySelector(`[data-setor="${id}"]`) as HTMLSelectElement)?.value;
      try { await api(`/admin/users/${id}/role`, { method: "POST", body: JSON.stringify({ role, setor }) }); toast("Papel atualizado"); load(q2.value.trim()); }
      catch (e: any) { toast(e.message); }
    });
  };
  await load();
}

// ---- Aba Lixeira (admin): ver/restaurar itens excluídos; Super exclui em definitivo ----
async function drawLixeira(mod: HTMLElement) {
  const isSuper = !!state.user?.is_super;
  const { problemas, denuncias } = await api<{ problemas: any[]; denuncias: any[] }>("/admin/trash");
  const linha = (tipo: "problema" | "denuncia", id: number, titulo: string, sub: string, data: string) => `
    <div class="user-row"><div class="ur-info"><b>${esc(titulo)}</b> <span class="ur-mail">${esc(sub)}</span>
      <span class="ur-mail">excluído em ${fmtDateTime(data)}</span></div>
      <div class="ur-acts">
        <button class="btn btn-secondary btn-sm" data-restore="${tipo}:${id}">${ic("check", 13)} Restaurar</button>
        ${isSuper ? `<button class="btn btn-danger btn-sm" data-purge="${tipo}:${id}">${ic("trash", 13)} Excluir definitivo</button>` : ""}
      </div></div>`;
  mod.innerHTML = `
    <div class="info-box">${ic("trash", 15)} Itens excluídos ficam aqui (Soft Delete). Você pode <b>restaurar</b>; a exclusão definitiva é restrita ao Super Administrador.</div>
    <div class="panel-title" style="margin:10px 0 6px">Problemas (${problemas.length})</div>
    ${problemas.length ? problemas.map((p) => linha("problema", p.id, p.titulo, `${p.categoria} · ${p.bairro}`, p.deleted_at)).join("") : `<div class="empty">Nenhum problema na lixeira</div>`}
    <div class="panel-title" style="margin:14px 0 6px">Denúncias de segurança (${denuncias.length})</div>
    ${denuncias.length ? denuncias.map((d) => linha("denuncia", d.id, d.tipo, `${d.bairro} · ${d.gravidade}`, d.deleted_at)).join("") : `<div class="empty">Nenhuma denúncia na lixeira</div>`}`;

  mod.querySelectorAll<HTMLElement>("[data-restore]").forEach((b) => b.onclick = async () => {
    const [tipo, id] = b.dataset.restore!.split(":");
    try { await api(`/admin/trash/${tipo}/${id}/restore`, { method: "POST" }); toast("Restaurado"); drawLixeira(mod); } catch (e: any) { toast(e.message); }
  });
  mod.querySelectorAll<HTMLElement>("[data-purge]").forEach((b) => b.onclick = async () => {
    const [tipo, id] = b.dataset.purge!.split(":");
    if (!confirm("Excluir DEFINITIVAMENTE? Esta ação é irreversível.")) return;
    try { await api(`/admin/trash/${tipo}/${id}`, { method: "DELETE" }); toast("Excluído definitivamente"); drawLixeira(mod); } catch (e: any) { toast(e.message); }
  });
}

// ---- Aba Auditoria (admin): histórico de ações sensíveis ----
const ACAO_LABEL: Record<string, string> = {
  login: "Login", login_falho: "Login falho", logout: "Logout", acesso_negado: "Acesso negado",
  criar: "Criação", editar: "Edição", excluir: "Exclusão", restaurar: "Restauração",
  excluir_definitivo: "Exclusão definitiva", alterar_cargo: "Troca de cargo",
};
async function drawAuditoria(mod: HTMLElement) {
  const { logs } = await api<{ logs: any[] }>("/admin/audit");
  const renderList = (q: string) => {
    const ql = q.toLowerCase();
    const lista = !ql ? logs : logs.filter((l) =>
      [l.usuario_nome, l.entidade, l.detalhes, l.acao, ACAO_LABEL[l.acao]].some((v) => String(v || "").toLowerCase().includes(ql)));
    return lista.length ? lista.map((l) => `<div class="err-item">
      <div class="err-top"><span class="err-origem">${ACAO_LABEL[l.acao] || l.acao}</span><span class="err-date">${fmtDateTime(l.data_hora)}</span></div>
      <div class="err-ctx">${esc(l.usuario_nome || "—")} · ${esc(l.entidade)}${l.entidade_id ? " #" + esc(String(l.entidade_id)) : ""}${l.ip ? " · " + esc(l.ip) : ""}</div>
      ${l.detalhes ? `<div class="err-msg">${esc(l.detalhes)}</div>` : ""}</div>`).join("") : `<div class="empty">Nada encontrado</div>`;
  };
  mod.innerHTML = `
    <div class="info-box">${ic("shield", 15)} Trilha de auditoria: login/logout, criação, edição, exclusão, restauração, troca de cargo e acessos negados.</div>
    <div class="composer" style="margin-bottom:10px"><input id="aud-q" placeholder="Filtrar por usuário, ação ou detalhe…" /></div>
    <div id="aud-list">${renderList("")}</div>`;
  const q = mod.querySelector("#aud-q") as HTMLInputElement;
  let t: any; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { (mod.querySelector("#aud-list") as HTMLElement).innerHTML = renderList(q.value.trim()); }, 200); };
}
