// ============================================================
//  Alô Cidade — ponto de entrada do servidor
//  Aqui só configuramos o Express e "penduramos" cada grupo de rotas.
//  A lógica de cada assunto fica em server/routes/*.routes.ts
//  e os utilitários compartilhados em server/lib/*.ts
// ============================================================
import express, { type Response } from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { initSchema } from "./db.js";
import { seedIfEmpty } from "./seed.js";
import { type AuthRequest } from "./auth.js";
import { logError } from "./lib/errorlog.js";
import { sseRouter } from "./lib/sse.js";

// Rotas (uma pasta = um assunto)
import { authRouter } from "./routes/auth.routes.js";
import { problemsRouter } from "./routes/problems.routes.js";
import { statsRouter } from "./routes/stats.routes.js";
import { notificationsRouter } from "./routes/notifications.routes.js";
import { communityRouter } from "./routes/community.routes.js";
import { casesRouter } from "./routes/cases.routes.js";
import { safetyRouter } from "./routes/safety.routes.js";
import { bairrosRouter } from "./routes/bairros.routes.js";
import { configRouter } from "./routes/config.routes.js";
import { supportRouter } from "./routes/support.routes.js";
import { moderationRouter } from "./routes/moderation.routes.js";
import { transparenciaRouter } from "./routes/transparencia.routes.js";
import { adminRouter } from "./routes/admin.routes.js";
import { messagesRouter } from "./routes/messages.routes.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// 1) Cria as tabelas (se não existirem) e popula com dados de exemplo na 1ª vez.
//    O banco agora é PostgreSQL — configure DATABASE_URL (veja o README).
try {
  await initSchema();
  await seedIfEmpty();
} catch (e: any) {
  console.error("\n❌ Não foi possível conectar ao PostgreSQL.");
  console.error(`   ${e?.message}`);
  console.error("   Verifique a variável DATABASE_URL (veja o README, seção 'Banco de dados').\n");
  process.exit(1);
}

// 2) Configuração base do servidor.
const app = express();
app.use(cors());
app.use(express.json({ limit: "8mb" })); // limite alto p/ fotos em base64

// 3) Rotas da API.
app.use(authRouter);
app.use(problemsRouter);
app.use(statsRouter);
app.use(notificationsRouter);
app.use(communityRouter);
app.use(casesRouter);
app.use(safetyRouter);
app.use(bairrosRouter);
app.use(configRouter);
app.use(supportRouter);
app.use(moderationRouter);
app.use(transparenciaRouter);
app.use(adminRouter);     // administração de usuários (promover a admin)
app.use(messagesRouter);  // mensagens diretas (DM)
app.use(sseRouter); // tempo real (SSE)

// 4) Tratador global de erros (recall): registra a falha e responde sem derrubar o app.
app.use((err: any, req: AuthRequest, res: Response, _next: any) => {
  const status = err?.status ?? 500;
  logError("server", `${req.method} ${req.path}`, err?.message ?? "erro desconhecido", err?.stack, req.user?.id);
  if (res.headersSent) return;
  res.status(status).json({ error: err?.message || "Erro interno. A equipe foi notificada.", recall: status >= 500 });
});

// 5) Frontend estático (a pasta public/ com o app já empacotado).
const PUBLIC_DIR = join(__dirname, "..", "public");
app.use(express.static(PUBLIC_DIR));
app.get("*", (_req, res) => res.sendFile(join(PUBLIC_DIR, "index.html")));

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`\n🏙️  Alô Cidade rodando em http://localhost:${PORT}`);
  console.log(`   Login de teste: miguelfutebol@gmail.com / 12345678`);
  console.log(`   Admin (Prefeitura): admin@alocidade.gov.br / 12345678\n`);
});
