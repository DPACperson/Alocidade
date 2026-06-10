// ============================================================
//  Navegação — pequena "ponte" para evitar dependências circulares.
//  O router (router.ts) registra a função real de render aqui via setRender();
//  qualquer arquivo pode chamar render() sem precisar importar o router.
// ============================================================
let _render: () => void = () => {};

export function setRender(fn: () => void) { _render = fn; }

// Redesenha a tela atual (lê state.view no router).
export function render() { _render(); }
