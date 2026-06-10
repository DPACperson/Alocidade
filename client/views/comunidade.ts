// ============================================================
//  ABA: Comunidade (grupos de bairro + grupo da cidade, mural, comentários)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, state, toast, fmtDate, fmtDateTime, miniAvatar, papelBadge, fullScreen, openResidencia, bairroSelect } from "../core";
import { render } from "../nav";

// Aba secreta: mostrar ou não os grupos bloqueados (ocultos por padrão).
let showHidden = false;

export async function viewComunidade() {
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  const [{ groups }, meuPedido] = await Promise.all([
    api<{ groups: any[] }>("/community/groups"),
    api<{ request: any }>("/community/group-requests/mine").catch(() => ({ request: null })),
  ]);
  const semResid = !state.user?.bairro_residencia;
  const cidade = groups.filter((g) => g.tipo === "cidade");
  const bairros = groups.filter((g) => g.tipo === "bairro");
  // Só os grupos PRINCIPAIS aparecem: já sou membro OU posso entrar.
  // Os bloqueados ficam escondidos na "aba secreta" lá embaixo.
  const disponiveis = bairros.filter((g) => g.sou_membro || g.elegivel?.allowed);
  const bloqueados = bairros.filter((g) => !g.sou_membro && !g.elegivel?.allowed);
  const pedidoPendente = meuPedido.request?.status === "pendente";

  $("#screen").innerHTML = `
    <div class="page-head"><div><h1>Comunidade</h1><div class="sub">Conecte-se com vizinhos de Volta Redonda</div></div>
      <button class="btn btn-primary btn-report" id="novo-grupo">+ Criar grupo</button></div>
    ${semResid ? `<div class="cta-banner" id="cta-resid">${ic("home", 18)}<div><b>Complete sua residência</b><div>Para entrar nos grupos do seu bairro, diga onde você mora.</div></div>${ic("arrowRight", 16)}</div>` : `<div class="resid-chip">${ic("home", 14)} Você mora em <b>${esc(state.user!.bairro_residencia!)}</b> · <a id="edit-resid">alterar</a></div>`}
    ${pedidoPendente ? `<div class="info-box">${ic("clock", 15)} Seu pedido do grupo <b>${esc(meuPedido.request.nome)}</b> está aguardando aprovação da prefeitura.</div>` : ""}
    <div class="section-title">Grupo geral da cidade</div>
    ${cidade.map(groupCard).join("")}
    <div class="section-title">Grupos que você pode participar</div>
    ${disponiveis.length ? disponiveis.map(groupCard).join("") : `<div class="empty">Nenhum grupo disponível para você ainda.</div>`}
    ${bloqueados.length ? `
      <button class="btn btn-secondary btn-sm" id="toggle-hidden" style="margin:14px 0 6px">
        ${ic(showHidden ? "close" : "shield", 14)} ${showHidden ? "Esconder grupos bloqueados" : `Revelar grupos bloqueados (${bloqueados.length})`}
      </button>
      ${showHidden ? `<div class="section-title">${ic("shield", 14)} Grupos bloqueados</div>
        <div class="info-box">${ic("send", 14)} Estes grupos têm restrição (bairro ou tempo de residência). Use <b>Pedir para entrar</b> — a prefeitura ou um ADM aprova.</div>
        ${bloqueados.map(groupCard).join("")}` : ""}` : ""}`;

  const cta = document.getElementById("cta-resid"); if (cta) cta.onclick = () => openResidencia(() => { state.view = "comunidade"; render(); });
  const er = document.getElementById("edit-resid"); if (er) er.onclick = () => openResidencia(() => { state.view = "comunidade"; render(); });
  const th = document.getElementById("toggle-hidden"); if (th) th.onclick = () => { showHidden = !showHidden; viewComunidade(); };
  const ng = document.getElementById("novo-grupo"); if (ng) ng.onclick = () => pedidoPendente ? toast("Você já tem um pedido aguardando análise.") : openGroupRequest();
  document.querySelectorAll("[data-gid]").forEach((el) => (el as HTMLElement).onclick = (e) => {
    if ((e.target as HTMLElement).closest("[data-join]") || (e.target as HTMLElement).closest("[data-request]")) return;
    openGroup(Number((el as HTMLElement).dataset.gid));
  });
  document.querySelectorAll("[data-join]").forEach((el) => (el as HTMLElement).onclick = async () => {
    try { await api(`/community/groups/${(el as HTMLElement).dataset.join}/join`, { method: "POST" }); toast("Você entrou no grupo!"); viewComunidade(); } catch (e: any) { toast(e.message); }
  });
  document.querySelectorAll("[data-request]").forEach((el) => (el as HTMLElement).onclick = async () => {
    try { await api(`/community/groups/${(el as HTMLElement).dataset.request}/request`, { method: "POST" }); toast("Solicitação enviada! Aguarde a aprovação de um ADM."); viewComunidade(); } catch (e: any) { toast(e.message); }
  });
}

// Formulário "Pedir para criar um grupo" — vai para análise da prefeitura.
function openGroupRequest() {
  fullScreen("Pedir novo grupo", (body, close) => {
    body.innerHTML = `
      <div class="info-box" style="margin-top:0">${ic("users", 15)} Conte qual grupo você quer criar. A <b>prefeitura</b> analisa o pedido — se aprovado, o grupo é criado e <b>você vira o ADM</b> dele.</div>
      <div class="fs-field"><div class="fs-cap">NOME DO GRUPO</div><input id="gr-nome" placeholder="Ex: Horta Comunitária do Retiro" /></div>
      <div class="fs-field"><div class="fs-cap">BAIRRO</div>${bairroSelect("gr-bairro", state.user?.bairro_residencia || "")}</div>
      <div class="fs-field"><div class="fs-cap">DESCRIÇÃO / MOTIVO</div><textarea id="gr-desc" placeholder="Para que serve o grupo? Quem participaria?"></textarea></div>
      <button class="btn btn-primary btn-block" id="gr-send" style="margin-top:12px">${ic("send", 15)} Enviar pedido</button>`;
    body.querySelector("#gr-send")!.addEventListener("click", async () => {
      const nome = (body.querySelector("#gr-nome") as HTMLInputElement).value.trim();
      const bairro = (body.querySelector("#gr-bairro") as HTMLSelectElement).value;
      if (!nome || !bairro) return toast("Preencha o nome do grupo e o bairro");
      try {
        await api("/community/group-requests", { method: "POST", body: JSON.stringify({ nome, bairro, descricao: (body.querySelector("#gr-desc") as HTMLTextAreaElement).value.trim() }) });
        toast("Pedido enviado! A prefeitura vai analisar."); close(); viewComunidade();
      } catch (e: any) { toast(e.message); }
    });
  });
}

function groupCard(g: any) {
  let action: string;
  if (g.sou_membro) {
    action = `<span class="badge badge-status" data-s="resolvido">${ic("check", 12)} Membro${g.meu_papel && g.meu_papel !== "membro" ? " · " + (g.meu_papel === "adm" ? "ADM" : "Exemplar") : ""}</span>`;
  } else if (g.elegivel?.allowed) {
    action = `<button class="btn btn-primary btn-sm" data-join="${g.id}">Entrar</button>`;
  } else if (g.solicitado) {
    action = `<span class="badge badge-status" data-s="analise">${ic("clock", 12)} Solicitado</span>`;
  } else {
    action = `<button class="btn btn-secondary btn-sm" data-request="${g.id}">${ic("send", 12)} Pedir para entrar</button>`;
  }
  return `<div class="group-card ${g.tipo === "cidade" ? "city" : ""}" data-gid="${g.id}">
    <div class="gc-ic">${ic(g.tipo === "cidade" ? "building" : "users", 20)}</div>
    <div class="gc-main"><div class="gc-name">${esc(g.nome)}</div>
      <div class="gc-meta">${ic("users", 12)} ${g.membros} membros · ${ic("chat", 12)} ${g.posts} posts</div>
      ${!g.sou_membro && !g.elegivel?.allowed ? `<div class="gc-lock">${esc(g.elegivel?.reason || "")}</div>` : ""}</div>
    <div class="gc-action">${action}</div></div>`;
}

// Tela de um grupo (mural + membros). Exportada porque a aba Bairros também usa.
export async function openGroup(id: number) {
  const data = await api<{ group: any; membros: any[]; posts: any[] }>(`/community/groups/${id}`);
  fullScreen(data.group.nome, (body) => {
    let tab: "mural" | "membros" | "solicitacoes" = "mural";
    const souAdm = data.group.meu_papel === "adm" || state.user?.role === "admin";
    const draw = async () => {
      body.innerHTML = `
        <div class="group-hero"><div class="gc-ic big">${ic(data.group.tipo === "cidade" ? "building" : "users", 26)}</div>
          <div><div class="gh-name">${esc(data.group.nome)}</div><div class="gh-desc">${esc(data.group.descricao || "")}</div>
          <div class="gh-meta">${ic("users", 12)} ${data.group.membros} membros · ${ic("chat", 12)} ${data.group.posts} posts</div></div></div>
        <div class="tabs"><div class="tab ${tab === "mural" ? "active" : ""}" data-t="mural">Mural</div><div class="tab ${tab === "membros" ? "active" : ""}" data-t="membros">Membros (${data.membros.length})</div>${souAdm && data.group.tipo === "bairro" ? `<div class="tab ${tab === "solicitacoes" ? "active" : ""}" data-t="solicitacoes">Solicitações</div>` : ""}</div>
        <div id="gbody"></div>`;
      body.querySelectorAll("[data-t]").forEach((el) => (el as HTMLElement).onclick = () => { tab = (el as HTMLElement).dataset.t as any; draw(); });
      const gb = body.querySelector("#gbody") as HTMLElement;
      if (tab === "mural") {
        if (!data.group.sou_membro && state.user?.role !== "admin") { gb.innerHTML = `<div class="empty">${ic("shield", 34)}<div style="margin-top:8px">Entre no grupo para ver e publicar no mural.</div></div>`; return; }
        gb.innerHTML = `
          ${data.group.sou_membro ? `<div class="composer"><textarea id="pc" placeholder="Compartilhe algo com a comunidade…"></textarea><button class="btn btn-primary btn-sm" id="pc-send">${ic("send", 14)} Publicar</button></div>` : ""}
          <div id="posts">${data.posts.length ? data.posts.map(postCard).join("") : `<div class="empty">Seja o primeiro a publicar 🎉</div>`}</div>`;
        const send = gb.querySelector("#pc-send"); if (send) send.addEventListener("click", async () => {
          const ta = gb.querySelector("#pc") as HTMLTextAreaElement; const v = ta.value.trim(); if (!v) return;
          try { await api(`/community/groups/${id}/posts`, { method: "POST", body: JSON.stringify({ conteudo: v }) }); const rr = await api<{ posts: any[] }>(`/community/groups/${id}`); data.posts = rr.posts; draw(); } catch (e: any) { toast(e.message); }
        });
        gb.querySelectorAll("[data-like]").forEach((el) => (el as HTMLElement).onclick = async () => {
          try { const r = await api<{ likes: number; curti: boolean }>(`/community/posts/${(el as HTMLElement).dataset.like}/like`, { method: "POST" }); (el as HTMLElement).innerHTML = `${ic("heart", 13)} ${r.likes}`; (el as HTMLElement).classList.toggle("liked", r.curti); } catch (e: any) { toast(e.message); }
        });
        gb.querySelectorAll("[data-delpost]").forEach((el) => (el as HTMLElement).onclick = async () => {
          try { await api(`/community/posts/${(el as HTMLElement).dataset.delpost}`, { method: "DELETE" }); toast("Post apagado"); const rr = await api<{ group: any; membros: any[]; posts: any[] }>(`/community/groups/${id}`); data.group = rr.group; data.membros = rr.membros; data.posts = rr.posts; draw(); } catch (e: any) { toast(e.message); }
        });
        gb.querySelectorAll("[data-cmt]").forEach((el) => (el as HTMLElement).onclick = () => {
          const pid = Number((el as HTMLElement).dataset.cmt); const box = gb.querySelector(`[data-comments="${pid}"]`) as HTMLElement;
          if (box.classList.contains("hidden")) { box.classList.remove("hidden"); loadComments(box, pid, data.group.sou_membro || state.user?.role === "admin"); } else box.classList.add("hidden");
        });
      } else if (tab === "membros") {
        gb.innerHTML = data.membros.map((m) => `<div class="member-row">${miniAvatar(m)}
          <div class="mr-main"><div class="mr-name">${esc(m.username)} ${papelBadge(m.papel)}</div><div class="mr-sub">desde ${fmtDate(m.data_entrada)}</div></div>
          ${souAdm && m.id !== state.user!.id ? `<select class="mr-role" data-uid="${m.id}"><option value="membro" ${m.papel === "membro" ? "selected" : ""}>Membro</option><option value="exemplar" ${m.papel === "exemplar" ? "selected" : ""}>Exemplar</option><option value="adm" ${m.papel === "adm" ? "selected" : ""}>ADM</option></select>` : ""}</div>`).join("");
        gb.querySelectorAll(".mr-role").forEach((el) => (el as HTMLSelectElement).onchange = async () => {
          try { await api(`/community/groups/${id}/members/${(el as HTMLElement).dataset.uid}/role`, { method: "POST", body: JSON.stringify({ papel: (el as HTMLSelectElement).value }) }); toast("Papel atualizado"); const rr = await api<{ membros: any[] }>(`/community/groups/${id}`); data.membros = rr.membros; draw(); } catch (e: any) { toast(e.message); }
        });
      } else {
        const { requests } = await api<{ requests: any[] }>(`/community/groups/${id}/requests`);
        gb.innerHTML = `<div class="info-box">${ic("send", 15)} Moradores que pediram para entrar. Aprove para adicioná-los ao grupo.</div>
          ${requests.length ? requests.map((r) => `<div class="member-row">${miniAvatar(r)}
            <div class="mr-main"><div class="mr-name">${esc(r.username)}</div><div class="mr-sub">pediu em ${fmtDate(r.data_hora)}</div></div>
            <div class="ur-acts"><button class="btn btn-primary btn-sm" data-aprovar="${r.usuario_id}">${ic("check", 13)} Aprovar</button>
              <button class="btn btn-secondary btn-sm" data-recusar="${r.usuario_id}">Recusar</button></div></div>`).join("") : `<div class="empty">Nenhuma solicitação pendente</div>`}`;
        const handle = (sel: string, acao: "aprovar" | "recusar") => gb.querySelectorAll(sel).forEach((el) => (el as HTMLElement).onclick = async () => {
          const uid = (el as HTMLElement).dataset[acao];
          try { await api(`/community/groups/${id}/requests/${uid}`, { method: "POST", body: JSON.stringify({ acao }) }); toast(acao === "aprovar" ? "Aprovado!" : "Recusado"); const rr = await api<{ group: any; membros: any[] }>(`/community/groups/${id}`); data.group = rr.group; data.membros = rr.membros; draw(); } catch (e: any) { toast(e.message); }
        });
        handle("[data-aprovar]", "aprovar"); handle("[data-recusar]", "recusar");
      }
    };
    draw();
  });
}

function postCard(p: any) {
  return `<div class="post" data-post="${p.id}"><div class="post-head">${miniAvatar(p)}<div style="flex:1"><div class="post-author">${esc(p.username)} ${papelBadge(p.papel_autor)}</div><div class="post-date">${fmtDateTime(p.data_hora)}</div></div>${p.pode_apagar ? `<button class="icon-btn post-del" data-delpost="${p.id}" title="Apagar post">${ic("trash", 16)}</button>` : ""}</div>
    <div class="post-body">${esc(p.conteudo)}</div>
    ${p.foto_url ? `<img class="post-img" src="${p.foto_url}"/>` : ""}
    <div class="post-foot"><button class="like-btn ${p.curti ? "liked" : ""}" data-like="${p.id}">${ic("heart", 13)} ${p.likes}</button>
      <button class="cmt-btn" data-cmt="${p.id}">${ic("chat", 13)} ${p.comentarios || 0}</button></div>
    <div class="comments hidden" data-comments="${p.id}"></div></div>`;
}
function commentRow(c: any) {
  return `<div class="cmt">${miniAvatar(c)}<div class="cmt-main"><div class="cmt-author">${esc(c.username)} ${papelBadge(c.papel_autor)}<span class="cmt-date">${fmtDate(c.data_hora)}</span></div><div class="cmt-text">${esc(c.conteudo)}</div></div>${c.pode_apagar ? `<button class="icon-btn cmt-del" data-delc="${c.id}">${ic("trash", 13)}</button>` : ""}</div>`;
}
async function loadComments(box: HTMLElement, postId: number, podeComentar: boolean) {
  const { comments } = await api<{ comments: any[] }>(`/community/posts/${postId}/comments`);
  box.innerHTML = `${comments.length ? comments.map(commentRow).join("") : `<div class="cmt-empty">Nenhum comentário ainda.</div>`}
    ${state.user && podeComentar ? `<div class="cmt-composer"><input placeholder="Escreva um comentário…" data-cinput="${postId}"/><button class="btn btn-primary btn-sm" data-csend="${postId}">${ic("send", 13)}</button></div>` : ""}`;
  const btn = document.querySelector(`[data-cmt="${postId}"]`); if (btn) (btn as HTMLElement).innerHTML = `${ic("chat", 13)} ${comments.length}`;
  const sb = box.querySelector(`[data-csend="${postId}"]`);
  if (sb) (sb as HTMLElement).onclick = async () => { const inp = box.querySelector(`[data-cinput="${postId}"]`) as HTMLInputElement; const v = inp.value.trim(); if (!v) return; try { await api(`/community/posts/${postId}/comments`, { method: "POST", body: JSON.stringify({ conteudo: v }) }); loadComments(box, postId, podeComentar); } catch (e: any) { toast(e.message); } };
  box.querySelectorAll("[data-delc]").forEach((el) => (el as HTMLElement).onclick = async () => { try { await api(`/community/comments/${(el as HTMLElement).dataset.delc}`, { method: "DELETE" }); loadComments(box, postId, podeComentar); } catch (e: any) { toast(e.message); } });
}
