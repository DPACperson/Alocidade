# Alô Cidade

Plataforma **mobile-first** de engajamento cívico para Volta Redonda (RJ): cidadãos
reportam e acompanham problemas urbanos (buracos, iluminação, lixo, calçadas, esgoto)
e a prefeitura atualiza o status com histórico oficial.

É uma **SPA em TypeScript** servida por um **backend Express** com banco **SQLite**,
empacotável como **app Android** via Capacitor. Stack enxuta, sem frameworks pesados.

---

## Pré-requisitos

- **Node.js 22.5+** (recomendado 24+). Verifique com `node -v`.
- Para gerar o app Android: **Android Studio** (com SDK + um emulador ou celular).

> Não precisa instalar banco de dados: o SQLite é **nativo do Node** (`node:sqlite`).
> O arquivo `alocidade.db` é criado e populado automaticamente no primeiro start.

---

## Como executar

```bash
npm install     # 1ª vez: instala dependências
npm start       # compila o front e sobe o servidor
```

Abra **http://localhost:3000**.

Modo desenvolvimento (recompila/reinicia ao salvar):

```bash
npm run dev
```

### Logins de teste (criados no seed)

| Perfil                  | E-mail                        | Senha      |
|-------------------------|-------------------------------|------------|
| **Super Admin** (Pref.) | `admin@alocidade.gov.br`      | `12345678` |
| Secretaria de Obras     | `obras@alocidade.gov.br`      | `12345678` |
| Cidadão                 | `miguelfutebol@gmail.com`     | `12345678` |

Para zerar o banco (volta aos dados de exemplo): apague `alocidade.db*` e reinicie.

---

## Como configurar

Tudo por **variáveis de ambiente** (opcionais):

| Variável          | Padrão                  | Para que serve                                  |
|-------------------|-------------------------|-------------------------------------------------|
| `PORT`            | `3000`                  | Porta do servidor                               |
| `JWT_SECRET`      | dev secret              | **Troque em produção.** Assina os tokens JWT    |
| `DB_PATH`         | `./alocidade.db`        | Caminho do arquivo SQLite                       |
| `GOOGLE_MAPS_KEY` | chave de navegador      | Mapas (restrinja por referrer no Google Cloud)  |

Exemplo (PowerShell): `$env:JWT_SECRET="algo-bem-secreto"; npm start`

---

## Como hospedar (deploy)

O app é **um único servidor Node** que serve a API e o site juntos — hospedar é
subir esse servidor em qualquer lugar que rode Node 22.5+.

### Opção 1 — VPS (DigitalOcean, Hetzner, Oracle Cloud, etc.)

1. Instale o **Node 22.5+** no servidor (ex.: via [nvm](https://github.com/nvm-sh/nvm)).
2. Envie o projeto (sem `node_modules/` nem `android/`) por git ou `scp`:
   ```bash
   git clone <seu-repositorio> alocidade && cd alocidade
   npm install
   ```
3. Defina as variáveis de ambiente e suba:
   ```bash
   export JWT_SECRET="troque-por-algo-bem-longo-e-aleatorio"
   export PORT=3000
   npm start
   ```
4. Para manter o app no ar após fechar o terminal (e reiniciar se cair), use **PM2**:
   ```bash
   npm install -g pm2
   pm2 start "npm start" --name alocidade
   pm2 save && pm2 startup   # liga junto com o servidor
   ```
5. **HTTPS:** coloque um proxy reverso na frente. O mais simples é o **Caddy**
   (HTTPS automático) — `Caddyfile`:
   ```
   seudominio.com.br {
     reverse_proxy localhost:3000
   }
   ```
   Com **nginx**, faça `proxy_pass http://localhost:3000;` e gere o certificado
   com o certbot (Let's Encrypt).

### Opção 2 — Plataformas com deploy por git (Render, Railway, Fly.io)

- **Build command:** `npm install && npm run build`
- **Start command:** `npx tsx server/index.ts`
- Variáveis de ambiente: defina `JWT_SECRET` (obrigatório) e, se quiser,
  `GOOGLE_MAPS_KEY`. A plataforma define `PORT` sozinha — o app já a respeita.
- ⚠️ **Disco persistente:** o banco é um arquivo SQLite (`alocidade.db`). Nessas
  plataformas o disco padrão é apagado a cada deploy — crie um **volume/disk
  persistente** e aponte `DB_PATH` para ele (ex.: `DB_PATH=/data/alocidade.db`).

### Opção 3 — Rede local (testes / demonstração)

Rode `npm start` no PC e acesse de outros aparelhos da mesma Wi-Fi por
`http://IP-DO-PC:3000` (descubra o IP com `ipconfig`). Libere a porta 3000 no
firewall do Windows se necessário.

### Checklist de produção

- [ ] `JWT_SECRET` forte e secreto (nunca use o padrão de dev)
- [ ] HTTPS ligado (Caddy ou nginx + certbot)
- [ ] Backup periódico do arquivo `alocidade.db`
- [ ] Trocar as senhas dos usuários de teste do seed (ou apagar o banco e criar contas reais)

---

## Rodar no Android Studio

```bash
npm start              # deixe o backend rodando no PC
npm run android:add    # 1ª vez: cria a pasta android/
npm run android:open   # build + sync + abre o Android Studio  →  Run ▶
```

- No **emulador**, o app aponta a API para `http://10.0.2.2:3000` (já configurado em
  `public/index.html`). Em **celular físico**, use o IP do PC na mesma Wi-Fi.
- **Gerar APK:** no Android Studio → menu **Build → Build APK(s)**. O `.apk` sai em
  `android/app/build/outputs/apk/`.

---

## Estrutura do projeto

```
server/                  Backend (Express + SQLite + JWT)
  index.ts               monta o Express e registra as rotas
  db.ts                  conexão + schema SQL (todas as tabelas, documentadas)
  seed.ts                dados de exemplo (1ª inicialização)
  auth.ts                JWT + middlewares (requireAuth/Admin/SuperAdmin/Staff)
  lib/                   utilitários: helpers, audit, security, sse, moderação…
  routes/                uma rota por assunto (auth, problems, admin, safety…)
client/                  Frontend (SPA TypeScript, sem framework)
  core.ts                estado, API, mapas, ícones, modais
  router.ts · nav.ts     qual aba renderizar
  views/                 uma aba por arquivo (dashboard, problemas, moderação…)
public/                  index.html, styles.css e app.js (gerado pelo build)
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
| Banco    | **SQLite** nativo (`node:sqlite`)                     |
| Auth     | **JWT** + **bcrypt**                                  |
| Mobile   | **Capacitor** (Android)                               |

---

## Scripts

| Comando                | O que faz                                         |
|------------------------|---------------------------------------------------|
| `npm start`            | Compila o front + sobe o servidor (porta 3000)    |
| `npm run dev`          | Desenvolvimento com recarga automática            |
| `npm run build`        | Compila o front minificado (produção)             |
| `npm run typecheck`    | Verifica os tipos sem executar                    |
| `npm run android:open` | Build + sync + abre o Android Studio              |
