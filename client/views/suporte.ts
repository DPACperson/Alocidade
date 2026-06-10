// ============================================================
//  ABA: Ajuda & Suporte (FAQ + caixa de sugestões/ajuda/suporte)
// ============================================================
import { app, shell, bindShell, $, api, ic, esc, state, toast, renderAuth } from "../core";

const FAQ = [
  ["Como reporto um problema?", "Toque em + Reportar (no Dashboard, Mapa ou Problemas), escolha a categoria, marque no mapa e, se quiser, envie uma foto."],
  ["Por que não consigo entrar num grupo de bairro?", "Grupos de bairro exigem residência cadastrada no mesmo bairro há pelo menos 2 semanas, por segurança. O grupo geral da cidade é aberto a todos."],
  ["Quem confirma que um problema foi resolvido?", "A prefeitura atualiza o status oficial, mas você também pode publicar o antes/depois em Casos Resolvidos e, se o problema é seu, confirmar a solução."],
];

export async function viewSuporte() {
  app().innerHTML = shell(`<div class="empty">Carregando…</div>`); bindShell();
  const mine = state.user ? await api<{ tickets: any[] }>("/support").catch(() => ({ tickets: [] })) : { tickets: [] };
  $("#screen").innerHTML = `
    <div class="page-head"><div><h1>Ajuda & Suporte</h1><div class="sub">Tire dúvidas, peça ajuda ou envie sugestões</div></div></div>
    <div class="section-title">Perguntas frequentes</div>
    <div class="panel">${FAQ.map(([q, a], i) => `<div class="faq" data-faq="${i}"><div class="faq-q">${ic("life", 14)} ${q}<span class="faq-x">+</span></div><div class="faq-a hidden">${a}</div></div>`).join("")}</div>
    <div class="section-title">Fale com a gente</div>
    <div class="panel">
      <div class="field"><label>Tipo</label><select id="sp-tipo"><option value="sugestao">Sugestão</option><option value="ajuda">Preciso de ajuda</option><option value="suporte">Suporte</option><option value="bug">Reportar erro/bug</option></select></div>
      <div class="field"><label>Assunto</label><input id="sp-assunto" placeholder="Resumo do que você precisa" /></div>
      <div class="field"><label>Mensagem</label><textarea id="sp-msg" placeholder="Descreva sua dúvida, problema ou ideia…"></textarea></div>
      <button class="btn btn-primary btn-block" id="sp-send">${ic("send", 15)} Enviar</button>
    </div>
    ${mine.tickets.length ? `<div class="section-title">Meus chamados</div><div>${mine.tickets.map(ticketCard).join("")}</div>` : ""}`;
  document.querySelectorAll("[data-faq]").forEach((el) => (el as HTMLElement).onclick = () => { const a = el.querySelector(".faq-a")!; a.classList.toggle("hidden"); (el.querySelector(".faq-x") as HTMLElement).textContent = a.classList.contains("hidden") ? "+" : "−"; });
  $("#sp-send").onclick = async () => {
    if (!state.user) return renderAuth("login");
    const assunto = (document.getElementById("sp-assunto") as HTMLInputElement).value.trim();
    const mensagem = (document.getElementById("sp-msg") as HTMLTextAreaElement).value.trim();
    if (!assunto || !mensagem) return toast("Preencha assunto e mensagem");
    try { await api("/support", { method: "POST", body: JSON.stringify({ tipo: (document.getElementById("sp-tipo") as HTMLSelectElement).value, assunto, mensagem }) }); toast("Enviado! Obrigado pelo retorno."); viewSuporte(); } catch (e: any) { toast(e.message); }
  };
}

function ticketCard(t: any) {
  return `<div class="ticket"><div class="tk-top"><span class="tk-tipo">${t.tipo}</span><span class="tk-status ${t.status}">${t.status}</span></div>
    <div class="tk-assunto">${esc(t.assunto)}</div><div class="tk-msg">${esc(t.mensagem)}</div>
    ${t.resposta ? `<div class="tk-resp">${ic("life", 12)} <b>Resposta:</b> ${esc(t.resposta)}</div>` : ""}</div>`;
}
