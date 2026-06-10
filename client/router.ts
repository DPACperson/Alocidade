// ============================================================
//  router.ts — decide qual ABA mostrar conforme state.view
//  Para adicionar uma aba: importe a view e acrescente um case no switch.
//  (E não esqueça de adicioná-la ao menu NAV em core.ts.)
// ============================================================
import { state, openRealtime, setRealtimeHandler, safeView, api, renderAuth } from "./core";
import { setRender } from "./nav";

import { viewDashboard } from "./views/dashboard";
import { viewProblemas } from "./views/problemas";
import { viewMapa, teardownMap } from "./views/mapa";
import { viewEstatisticas } from "./views/estatisticas";
import { viewRankings } from "./views/rankings";
import { viewPerfil } from "./views/perfil";
import { viewPrefeitura } from "./views/prefeitura";
import { viewComunidade } from "./views/comunidade";
import { viewCasos } from "./views/casos";
import { viewSeguranca } from "./views/seguranca";
import { viewBairros } from "./views/bairros";
import { viewTransparencia } from "./views/transparencia";
import { viewSuporte } from "./views/suporte";
import { viewModeracao } from "./views/moderacao";
import { viewNotificacoes } from "./views/notificacoes";
import { viewMensagens } from "./views/mensagens";

export function render() {
  setRealtimeHandler(null);
  if (state.view !== "mapa") teardownMap();
  if (!state.token || !state.user) { renderAuth("login"); return; }
  openRealtime();
  // Atualiza o "badge" do sino com a quantidade de notificações não lidas.
  api<{ nao_lidas: number }>("/notifications").then((r) => {
    state.notifCount = r.nao_lidas ?? 0;
    if (state.notifCount > 0 && !document.querySelector(".bell-badge")) {
      const b = document.createElement("span"); b.className = "bell-badge"; b.textContent = String(state.notifCount); document.querySelector(".bell-wrap")?.appendChild(b);
    }
  }).catch(() => {});

  switch (state.view) {
    case "dashboard": return safeView("dashboard", viewDashboard);
    case "problemas": return safeView("problemas", viewProblemas);
    case "mapa": return safeView("mapa", viewMapa);
    case "estatisticas": return safeView("estatisticas", viewEstatisticas);
    case "rankings": return safeView("rankings", viewRankings);
    case "perfil": return safeView("perfil", viewPerfil);
    case "prefeitura": return safeView("prefeitura", viewPrefeitura);
    case "comunidade": return safeView("comunidade", viewComunidade);
    case "casos": return safeView("casos", viewCasos);
    case "seguranca": return safeView("seguranca", viewSeguranca);
    case "bairros": return safeView("bairros", viewBairros);
    case "transparencia": return safeView("transparencia", viewTransparencia);
    case "suporte": return safeView("suporte", viewSuporte);
    case "moderacao": return safeView("moderacao", viewModeracao);
    case "mensagens": return safeView("mensagens", viewMensagens);
    case "notificacoes": return safeView("notificacoes", viewNotificacoes);
    default: return safeView("dashboard", viewDashboard);
  }
}

// Registra esta função como a "render oficial" usada por todo o app (via nav.ts).
setRender(render);
