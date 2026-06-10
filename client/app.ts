// ============================================================
//  Alô Cidade — ponto de entrada do FRONTEND
//  Estrutura (para quem for modificar no futuro):
//    client/nav.ts          → ponte de navegação (render)
//    client/core.ts         → fundação comum (estado, API, mapas, ícones, modais)
//    client/router.ts       → decide qual aba mostrar
//    client/views/<aba>.ts  → UMA aba por arquivo (Dashboard, Mapa, Comunidade, ...)
//  Empacotado por esbuild a partir DESTE arquivo → public/app.js
// ============================================================
import { loadConfig, requestDevicePermissions } from "./core";
import { applyA11y } from "./a11y";
import { render } from "./nav";
import "./router"; // registra a função render() oficial

// 0) Aplica as preferências de acessibilidade salvas (tamanho, contraste, etc.).
applyA11y();
// 1) Busca a config do servidor (chave do mapa, bairros de VR) e então desenha a 1ª tela.
// 2) Pede as permissões do celular (notificações, localização, câmera).
(async () => { await loadConfig(); render(); requestDevicePermissions(); })();
