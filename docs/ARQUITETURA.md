# 🏗️ Como o Alô Cidade é organizado (guia para quem vai modificar)

Este guia explica, **em linguagem simples**, onde fica cada coisa e **onde mexer** quando
você quiser mudar algo. Não precisa ser programador experiente para se localizar aqui.

> Resumo de uma linha: o **servidor** (pasta `server/`) guarda os dados e responde às
> perguntas do app; o **cliente** (pasta `client/`) é a telinha que o usuário vê. Cada
> "aba" do app tem o **seu próprio arquivo**, para nada ficar misturado.

---

## 🗂️ Mapa das pastas

```
testeapp/
├─ server/                  ← O "cérebro" (backend). Guarda dados e regras.
│  ├─ index.ts              ← Liga o servidor e "pendura" todas as rotas. Arquivo curto.
│  ├─ db.ts                 ← As TABELAS do banco + a lista de BAIRROS de Volta Redonda.
│  ├─ seed.ts               ← Os DADOS DE EXEMPLO (usuários, problemas, grupos…) da 1ª vez.
│  ├─ auth.ts               ← Login/senha (JWT) e quem-pode-o-quê (cidadão/secretaria/admin).
│  ├─ lib/                  ← "Ferramentas" reutilizadas por várias rotas:
│  │  ├─ constants.ts       ← Listas fixas (status, categorias) + chave do Google Maps.
│  │  ├─ helpers.ts         ← Funções de apoio (montar usuário, datas…).
│  │  ├─ moderation.ts      ← Filtro de PALAVRAS BANIDAS.
│  │  ├─ errorlog.ts        ← Grava as falhas (sistema anti-erro).
│  │  ├─ sse.ts             ← "Tempo real" (o mapa atualiza sozinho).
│  │  └─ weather.ts         ← CLIMA + risco de enchente (Open-Meteo, com plano B).
│  └─ routes/               ← UMA pasta = UM assunto. Cada arquivo é um grupo de endereços da API:
│     ├─ auth.routes.ts        (login, cadastro, residência)
│     ├─ problems.routes.ts    (reportar/listar/atualizar problemas)
│     ├─ stats.routes.ts       (números do dashboard e perfil)
│     ├─ notifications.routes.ts (notificações: ler, marcar lida, limpar)
│     ├─ community.routes.ts   (grupos, posts, comentários, membros)
│     ├─ cases.routes.ts       (casos resolvidos + votação)
│     ├─ safety.routes.ts      (denúncias + rank de violência)
│     ├─ bairros.routes.ts     (perfil de cada bairro)
│     ├─ config.routes.ts      (config do mapa + clima)
│     ├─ support.routes.ts     (ajuda/sugestões)
│     ├─ moderation.routes.ts  (palavras banidas, apagar posts, log de erros)
│     └─ transparencia.routes.ts (portal da transparência)
│
├─ client/                 ← A "cara" do app (frontend). É o que o usuário vê.
│  ├─ app.ts               ← Ponto de partida. Bem curtinho.
│  ├─ nav.ts               ← "Pontezinha" de navegação (a função que redesenha a tela).
│  ├─ core.ts              ← A FUNDAÇÃO comum: ícones, estado, chamada de API, mapas,
│  │                          cabeçalho/menu e os modais reaproveitados (detalhe, reportar…).
│  ├─ router.ts            ← Decide QUAL aba mostrar. É a "lista de abas" do app.
│  └─ views/               ← ⭐ UMA ABA POR ARQUIVO (é aqui que você mais vai mexer):
│     ├─ dashboard.ts        (Painel + clima + "Bom dia")
│     ├─ mapa.ts             (Mapa de Volta Redonda)
│     ├─ problemas.ts        (Lista de problemas)
│     ├─ comunidade.ts       (Grupos, mural, comentários)
│     ├─ casos.ts            (Casos resolvidos antes/depois)
│     ├─ seguranca.ts        (Segurança e denúncias)
│     ├─ bairros.ts          (Perfis de bairro)
│     ├─ transparencia.ts    (Portal da transparência)
│     ├─ estatisticas.ts     (Estatísticas públicas)
│     ├─ rankings.ts         (Rankings)
│     ├─ suporte.ts          (Ajuda & Suporte)
│     ├─ perfil.ts           (Perfil + editar)
│     ├─ prefeitura.ts       (Fila da equipe oficial)
│     ├─ moderacao.ts        (Painel de moderação)
│     └─ notificacoes.ts     (Notificações)
│
├─ public/                 ← Arquivos prontos servidos ao navegador.
│  ├─ index.html           ← A "moldura" de celular.
│  ├─ styles.css           ← TODAS as cores e o visual (tema claro/escuro).
│  └─ app.js               ← GERADO automaticamente pelo build. NÃO edite à mão.
│
└─ docs/                   ← Esta documentação + a lista de usuários.
```

---

## 🔧 "Quero mudar X — onde mexo?"

| O que você quer fazer                                   | Onde mexer                                                             |
|---------------------------------------------------------|-----------------------------------------------------------------------|
| Trocar **cores** do tema claro/escuro                   | `public/styles.css` (lá no topo, bloco `:root` e `[data-theme="light"]`) |
| Mudar o texto/visual de **uma aba**                     | `client/views/<nome-da-aba>.ts`                                       |
| Adicionar/Remover **bairros** de Volta Redonda          | `server/db.ts` → lista `BAIRROS_VR`                                    |
| Trocar a **regra das 2 semanas** da comunidade          | `server/lib/constants.ts` → `JOIN_DAYS`                                |
| Trocar a **chave do Google Maps**                       | `server/lib/constants.ts` → `GOOGLE_MAPS_KEY` (ou variável de ambiente) |
| Mudar **dados de exemplo** (usuários, problemas…)       | `server/seed.ts` (apague `alocidade.db*` depois para recriar)         |
| Adicionar uma **regra/endereço novo na API**            | crie/edite um arquivo em `server/routes/` e registre em `server/index.ts` |
| Adicionar uma **aba nova** no app                       | veja o passo-a-passo abaixo                                            |
| Trocar **ícones**                                       | `client/core.ts` → objeto `SVG`                                       |
| Mudar **textos do FAQ** do suporte                      | `client/views/suporte.ts` → lista `FAQ`                                |

---

## ➕ Como adicionar uma ABA nova (exemplo)

1. **Crie o arquivo** `client/views/minhaaba.ts` com uma função `export async function viewMinhaAba() { … }`
   (copie uma aba simples, como `estatisticas.ts`, para usar de modelo).
2. **Registre no menu**: em `client/core.ts`, adicione um item na lista `NAV`
   (`{ id: "minhaaba", icon: "grid", label: "Minha Aba" }`).
3. **Registre no roteador**: em `client/router.ts`, importe a view no topo e
   adicione um `case "minhaaba": return safeView("minhaaba", viewMinhaAba);`.
4. (Se precisar de dados do servidor) crie um arquivo em `server/routes/` e
   pendure-o em `server/index.ts`.

Pronto — não é preciso mexer em mais nada.

---

## ▶️ Rodar, compilar e zerar

```bash
npm install        # 1ª vez: instala as dependências
npm start          # compila o cliente e sobe o servidor em http://localhost:3000
npm run dev        # modo desenvolvimento: recompila/reinicia sozinho ao salvar
```

- **Zerar o banco** (recriar os dados de exemplo): apague os arquivos `alocidade.db*`
  na raiz e rode `npm start` de novo.
- **Google Maps**: a chave já vem embutida. Para usar a sua, rode
  `GOOGLE_MAPS_KEY="suachave" npm start`. ⚠️ Chave de mapa é pública (vai para o
  navegador) — **restrinja por referrer** no Google Cloud Console.

---

## 🧠 Conceitos rápidos (sem juramento técnico)

- **Estado (`state` em `core.ts`)**: uma "memória" do app — quem está logado, qual aba
  está aberta, o tema. Mudou o estado → chama `render()` → a tela é redesenhada.
- **`render()`**: a função que "repinta" a aba atual. Fica no `router.ts`, mas qualquer
  arquivo a chama via `import { render } from "./nav"`.
- **Papéis (roles)**: `cidadao` (comum), `secretaria` (cuida de uma categoria),
  `admin` (prefeitura, pode tudo). O servidor confere isso — não dá para burlar pelo app.
- **Anti-erro (recall)**: se uma tela falhar, ela mostra "Tentar novamente" em vez de
  travar, e a falha é registrada para o admin ver em **Moderação → Erros**.
