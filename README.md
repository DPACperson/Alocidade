# Alô Cidade

Plataforma **mobile-first** de engajamento cívico para Volta Redonda (RJ): cidadãos
reportam e acompanham problemas urbanos (buracos, iluminação, lixo, calçadas, esgoto)
e a prefeitura atualiza o status com histórico oficial.

É uma **SPA em TypeScript** servida por um **backend Express** com banco **PostgreSQL**,
empacotável como **app Android** via Capacitor. Stack enxuta, sem frameworks pesados.

---

## Pré-requisitos

- **Node.js 22.5+** (recomendado 24+). Verifique com `node -v`.
- Um **PostgreSQL** acessível (local ou na nuvem). Não tem? Sem problema:
  o comando `npm run db:dev` sobe um Postgres **embutido** só para desenvolvimento,
  sem instalar nada na máquina.
- Para gerar o app Android: **Android Studio** (com SDK + um emulador ou celular).

---

## Como executar

```bash
npm install     # 1ª vez: instala dependências
npm run db:dev  # terminal 1: sobe o PostgreSQL local (deixe aberto)
npm start       # terminal 2: compila o front e sobe o servidor
```

Abra **http://localhost:3000**. As tabelas são criadas e populadas com dados de
exemplo automaticamente no primeiro start.

Modo desenvolvimento (recompila/reinicia ao salvar): `npm run dev` (com o
`db:dev` rodando no outro terminal).

> Já tem um PostgreSQL seu (instalado ou na nuvem)? Pule o `db:dev` e aponte o
> app para ele: `$env:DATABASE_URL="postgresql://usuario:senha@host:5432/alocidade"; npm start`

### Logins de teste (criados no seed)

| Perfil                  | E-mail                        | Senha      |
|-------------------------|-------------------------------|------------|
| **Super Admin** (Pref.) | `admin@alocidade.gov.br`      | `12345678` |
| Secretaria de Obras     | `obras@alocidade.gov.br`      | `12345678` |
| Cidadão                 | `miguelfutebol@gmail.com`     | `12345678` |

Para zerar o banco local (volta aos dados de exemplo): pare tudo, apague a pasta
`.pgdata/` e rode `npm run db:dev` + `npm start` de novo.

---

## Como configurar

Tudo por **variáveis de ambiente**:

| Variável          | Padrão                                              | Para que serve                                  |
|-------------------|-----------------------------------------------------|--------------------------------------------------|
| `DATABASE_URL`    | `postgresql://postgres:postgres@localhost:5432/alocidade` | Conexão com o PostgreSQL                  |
| `PORT`            | `3000`                                              | Porta do servidor                               |
| `JWT_SECRET`      | dev secret                                          | **Troque em produção.** Assina os tokens JWT    |
| `PGSSL`           | auto (liga fora do localhost)                       | `0` desliga / `1` força SSL na conexão do banco |
| `GOOGLE_MAPS_KEY` | chave de navegador                                  | Mapas (restrinja por referrer no Google Cloud)  |

Exemplo (PowerShell): `$env:JWT_SECRET="algo-bem-secreto"; npm start`

---

## 🚀 Hospedar no Render (passo a passo)

O Render hospeda o app **e** o banco PostgreSQL — o plano gratuito serve para
testar e demonstrar. O projeto já vem com um [`render.yaml`](render.yaml) que
descreve tudo (app + banco), então dá para subir de duas formas:

### Caminho A — Blueprint (recomendado, quase 1 clique)

1. **Suba o projeto para o GitHub** (repositório público ou privado):
   ```bash
   git init                # se ainda não for um repositório
   git add -A && git commit -m "Alô Cidade"
   # crie um repositório vazio no github.com e depois:
   git remote add origin https://github.com/SEU-USUARIO/alo-cidade.git
   git push -u origin main
   ```
2. Crie uma conta em **https://render.com** (pode entrar com o GitHub).
3. No painel: **New → Blueprint** → autorize o Render a ver seu GitHub →
   escolha o repositório **alo-cidade**.
4. O Render lê o `render.yaml` e mostra o que vai criar: um **Web Service**
   (`alo-cidade`) e um **PostgreSQL** (`alocidade-db`). Clique em **Apply**.
5. Aguarde o primeiro deploy (~2–5 min). Pronto: o app fica em
   `https://alo-cidade.onrender.com` (o nome exato aparece no painel).

O Blueprint já configura sozinho o `DATABASE_URL` (apontando para o banco
criado) e gera um `JWT_SECRET` forte. Nada para digitar.

### Caminho B — manual (sem blueprint)

1. **Crie o banco:** New → **PostgreSQL** → nome `alocidade-db`, plano Free →
   Create. Depois de criado, copie a **Internal Database URL**.
2. **Crie o app:** New → **Web Service** → conecte o repositório do GitHub.
   - **Runtime:** Node
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npx tsx server/index.ts`
   - **Plan:** Free
3. Em **Environment Variables**, adicione:
   - `DATABASE_URL` = a Internal Database URL copiada no passo 1
   - `JWT_SECRET` = uma frase longa e aleatória (ex.: gere em https://www.uuidgenerator.net)
4. **Create Web Service** e aguarde o deploy.

### Coisas para saber sobre o plano Free do Render

- O serviço **hiberna após ~15 min sem visitas** — a primeira visita seguinte
  demora ~30–60 s para acordar. Para demonstrações, abra o site um pouco antes.
- O banco PostgreSQL gratuito **expira em 30 dias** (o Render avisa por e-mail);
  para manter, faça upgrade do banco ou exporte/importe os dados.
- Logs em tempo real: painel do serviço → aba **Logs** (os erros do app também
  aparecem dentro do próprio app em *Moderação → Erros*).
- A cada `git push` na branch principal o Render **redeploya sozinho**.

### Apontar o app Android para o Render

No `public/index.html`, troque o `ALO_API_BASE` usado no Android pelo endereço
do Render (ex.: `https://alo-cidade.onrender.com`) e rode `npm run android:open`
para gerar o APK que fala com o servidor hospedado.

---

## Outras formas de hospedar

### VPS (DigitalOcean, Hetzner, Oracle Cloud, etc.)

1. Instale **Node 22.5+** e **PostgreSQL** (`apt install postgresql`), crie um
   banco `alocidade` e um usuário.
2. Clone o projeto, `npm install`, defina as variáveis e suba:
   ```bash
   export DATABASE_URL="postgresql://usuario:senha@localhost:5432/alocidade"
   export JWT_SECRET="troque-por-algo-bem-longo-e-aleatorio"
   npm start
   ```
3. Mantenha no ar com **PM2**: `npm i -g pm2 && pm2 start "npm start" --name alocidade && pm2 save && pm2 startup`.
4. HTTPS com **Caddy** (automático) ou nginx + certbot:
   ```
   seudominio.com.br {
     reverse_proxy localhost:3000
   }
   ```

### Rede local (testes / demonstração)

Rode `npm run db:dev` + `npm start` no PC e acesse de outros aparelhos da mesma
Wi-Fi por `http://IP-DO-PC:3000` (descubra o IP com `ipconfig`). Libere a porta
3000 no firewall do Windows se necessário.

### Checklist de produção

- [ ] `JWT_SECRET` forte e secreto (nunca use o padrão de dev)
- [ ] `DATABASE_URL` apontando para um PostgreSQL com backup
- [ ] HTTPS ligado (no Render já vem; em VPS use Caddy/nginx)
- [ ] Trocar as senhas dos usuários de teste do seed (ou criar contas reais)

---

## Rodar no Android Studio

```bash
npm start              # deixe o backend rodando no PC
npm run android:add    # 1ª vez: cria a pasta android/
npm run android:open   # build + sync + abre o Android Studio  →  Run ▶
```

- No **emulador**, o app aponta a API para `http://10.0.2.2:3000` (já configurado em
  `public/index.html`). Em **celular físico**, use o IP do PC na mesma Wi-Fi —
  ou o endereço do Render, se já estiver hospedado.
- **Gerar APK:** no Android Studio → menu **Build → Build APK(s)**. O `.apk` sai em
  `android/app/build/outputs/apk/`.

---

## Estrutura do projeto

```
server/                  Backend (Express + PostgreSQL + JWT)
  index.ts               monta o Express e registra as rotas
  db.ts                  pool do Postgres + helpers (all/get/run) + schema SQL
  seed.ts                dados de exemplo (1ª inicialização)
  auth.ts                JWT + middlewares (requireAuth/Admin/SuperAdmin/Staff)
  lib/                   utilitários: helpers, audit, security, sse, moderação…
  routes/                uma rota por assunto (auth, problems, admin, safety…)
client/                  Frontend (SPA TypeScript, sem framework)
  core.ts                estado, API, mapas, ícones, modais
  router.ts · nav.ts     qual aba renderizar
  views/                 uma aba por arquivo (dashboard, problemas, moderação…)
public/                  index.html, styles.css e app.js (gerado pelo build)
scripts/dev-postgres.ts  PostgreSQL embutido para desenvolvimento (npm run db:dev)
render.yaml              Blueprint de deploy no Render (app + banco)
docs/                    documentação complementar
```

---

## Segurança e auditoria

- **Senhas** com hash **bcrypt**; nunca trafegam ou são armazenadas em texto puro.
- **Sessão** por **JWT** assinado (papel e setor validados no backend).
- **Hierarquia de cargos:** `cidadão < secretaria < admin < Super Admin`.
  Cargos críticos (promover/rebaixar admin) e exclusão definitiva são **exclusivos do
  Super Admin** — admins comuns não conseguem alterá-los.
- **Anti-força-bruta:** bloqueio temporário da conta após várias falhas de login.
- **Soft Delete:** problemas e denúncias excluídos vão para a **Lixeira** (Moderação →
  Lixeira), podendo ser **restaurados** ou removidos em definitivo pelo Super Admin.
- **Auditoria:** login/logout, criação, edição, exclusão, restauração, troca de cargo e
  acessos negados ficam registrados em `audit_logs` (Moderação → Auditoria).

---

## Tecnologias utilizadas

| Camada   | Tecnologia                                            |
|----------|-------------------------------------------------------|
| Frontend | TypeScript (SPA) empacotado com **esbuild**, Leaflet  |
| Backend  | **Node.js + Express** (TypeScript via `tsx`)          |
| Banco    | **PostgreSQL** (driver `pg`)                          |
| Auth     | **JWT** + **bcrypt**                                  |
| Mobile   | **Capacitor** (Android)                               |

---

## Scripts

| Comando                | O que faz                                         |
|------------------------|---------------------------------------------------|
| `npm run db:dev`       | Sobe um PostgreSQL local embutido (desenvolvimento) |
| `npm start`            | Compila o front + sobe o servidor (porta 3000)    |
| `npm run dev`          | Desenvolvimento com recarga automática            |
| `npm run build`        | Compila o front minificado (produção)             |
| `npm run typecheck`    | Verifica os tipos sem executar                    |
| `npm run android:open` | Build + sync + abre o Android Studio              |
