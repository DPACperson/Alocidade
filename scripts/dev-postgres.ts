// ============================================================
//  Postgres LOCAL de desenvolvimento (sem instalar nada na máquina).
//  Usa os binários do pacote "embedded-postgres" e controla o servidor
//  com pg_ctl (que funciona até em terminal de administrador no Windows).
//
//    npm run db:dev          → sobe o banco local na porta 5432 (deixe aberto)
//  Em outro terminal:        npm run dev  (ou npm start)
//
//  O app conecta nele pelo DATABASE_URL padrão:
//    postgresql://postgres:postgres@localhost:5432/alocidade
// ============================================================
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createRequire } from "node:module";

const root = fileURLToPath(new URL("..", import.meta.url));
const dataDir = join(root, ".pgdata");
const logFile = join(root, ".pgdata.log");

// Localiza a pasta bin/ dos binários nativos baixados pelo embedded-postgres.
const require = createRequire(import.meta.url);
const platformPkg = `@embedded-postgres/${process.platform === "win32" ? "windows" : process.platform === "darwin" ? "darwin" : "linux"}-${process.arch}`;
const bin = join(require.resolve(`${platformPkg}/package.json`), "..", "native", "bin");
const exe = (name: string) => join(bin, process.platform === "win32" ? `${name}.exe` : name);

// 1) Primeira vez: cria o diretório de dados (auth "trust" — só para DEV local).
if (!existsSync(dataDir)) {
  console.log("⏳ Primeira vez: inicializando o banco local em .pgdata …");
  execFileSync(exe("initdb"), ["-D", dataDir, "-U", "postgres", "-A", "trust", "-E", "UTF8"], { stdio: "ignore" });
}

// 2) Sobe o servidor (se já estiver rodando, o pg_ctl avisa e seguimos).
const start = spawnSync(exe("pg_ctl"), ["-D", dataDir, "-l", logFile, "-o", "-p 5432", "start"], { encoding: "utf8" });
if (start.status !== 0 && !/already running|outro servidor/i.test(start.stderr + start.stdout)) {
  console.error(start.stdout + start.stderr);
  console.error(`❌ Falha ao iniciar o Postgres. Veja o log: ${logFile}`);
  process.exit(1);
}

// 3) Garante que o banco "alocidade" existe (via driver pg — o pacote não traz createdb).
const { default: pg } = await import("pg");
const client = new pg.Client({ connectionString: "postgresql://postgres@localhost:5432/postgres" });
await client.connect();
await client.query("CREATE DATABASE alocidade").then(() => console.log("✓ Banco 'alocidade' criado")).catch(() => { /* já existe */ });
await client.end();

console.log("🐘 PostgreSQL local rodando em postgresql://postgres:postgres@localhost:5432/alocidade");
console.log("   Deixe este terminal aberto. Ctrl+C para parar.");

// 4) Fica vivo até Ctrl+C; ao sair, derruba o servidor com elegância.
const stop = () => {
  spawnSync(exe("pg_ctl"), ["-D", dataDir, "stop", "-m", "fast"], { stdio: "ignore" });
  process.exit(0);
};
process.on("SIGINT", stop); process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
