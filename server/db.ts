import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || join(__dirname, "..", "alocidade.db");

// SQLite nativo do Node (>=22.5) — não exige compilação nem dependências externas.
export const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

// ============================================================
//  Bairros REAIS de Volta Redonda — RJ (foco exclusivo da cidade)
//  Coordenadas aproximadas do centroide de cada bairro.
// ============================================================
export const VR_CENTER = { lat: -22.5232, lng: -44.1041 };
// Limites geográficos do município (para travar o mapa em Volta Redonda)
export const VR_BOUNDS = { south: -22.575, west: -44.165, north: -22.465, east: -44.050 };

export const BAIRROS_VR: { nome: string; lat: number; lng: number; regiao: string }[] = [
  { nome: "Centro",              lat: -22.5232, lng: -44.1041, regiao: "Centro" },
  { nome: "Aterrado",            lat: -22.5285, lng: -44.1010, regiao: "Centro" },
  { nome: "Vila Santa Cecília",  lat: -22.5155, lng: -44.1015, regiao: "Centro" },
  { nome: "Niterói",             lat: -22.5100, lng: -44.0950, regiao: "Leste" },
  { nome: "Retiro",              lat: -22.5400, lng: -44.1200, regiao: "Sul" },
  { nome: "Jardim Amália",       lat: -22.5050, lng: -44.0850, regiao: "Leste" },
  { nome: "Conforto",            lat: -22.5470, lng: -44.0760, regiao: "Sudeste" },
  { nome: "Açude",               lat: -22.5350, lng: -44.0900, regiao: "Leste" },
  { nome: "Sessenta",            lat: -22.5260, lng: -44.0990, regiao: "Centro" },
  { nome: "Roma",                lat: -22.5270, lng: -44.0950, regiao: "Centro" },
  { nome: "Voldac",              lat: -22.5050, lng: -44.1250, regiao: "Oeste" },
  { nome: "São Geraldo",         lat: -22.5200, lng: -44.1150, regiao: "Oeste" },
  { nome: "Santo Agostinho",     lat: -22.5180, lng: -44.1080, regiao: "Centro" },
  { nome: "Jardim Belvedere",    lat: -22.5000, lng: -44.1100, regiao: "Norte" },
  { nome: "Vila Mury",           lat: -22.5120, lng: -44.1090, regiao: "Norte" },
  { nome: "Belmonte",            lat: -22.5520, lng: -44.0950, regiao: "Sul" },
  { nome: "Eucaliptal",          lat: -22.5380, lng: -44.0820, regiao: "Leste" },
  { nome: "Siderlândia",         lat: -22.5430, lng: -44.1050, regiao: "Sul" },
  { nome: "Vila Brasília",       lat: -22.5090, lng: -44.0880, regiao: "Leste" },
  { nome: "Jardim Normândia",    lat: -22.4980, lng: -44.0780, regiao: "Norte" },
];

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      phone         TEXT,
      password_hash TEXT NOT NULL,
      foto_url      TEXT,
      role          TEXT NOT NULL DEFAULT 'cidadao',  -- cidadao | secretaria | admin
      is_super      INTEGER NOT NULL DEFAULT 0,        -- 1 = Super Admin (único que altera cargos críticos)
      setor         TEXT,                              -- categoria atendida (apenas role=secretaria)
      username_changed INTEGER NOT NULL DEFAULT 0,     -- nome só pode ser alterado 1x
      -- Residência (formulário de morada) — base para a Comunidade e perfis de bairro
      bairro_residencia    TEXT,
      endereco_residencia  TEXT,
      residencia_lat       REAL,
      residencia_lng       REAL,
      residencia_data      TEXT,                       -- quando preencheu (regra das 2 semanas)
      data_cadastro TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS problems (
      id                    INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo                TEXT NOT NULL,
      descricao             TEXT NOT NULL,
      categoria             TEXT NOT NULL,   -- buraco | lampada | lixo | calcada | esgoto | outros
      status                TEXT NOT NULL DEFAULT 'reportado', -- reportado | analise | andamento | resolvido
      prioridade            TEXT NOT NULL DEFAULT 'media',     -- urgente | alta | media | baixa
      endereco              TEXT NOT NULL,
      bairro                TEXT NOT NULL,
      latitude              REAL,
      longitude             REAL,
      foto_url              TEXT,
      email_relator         TEXT NOT NULL,
      usuario_id            INTEGER REFERENCES users(id),
      data_criacao          TEXT NOT NULL DEFAULT (datetime('now')),
      deleted_at            TEXT                            -- Soft Delete: nulo = ativo; data = na lixeira
    );

    CREATE TABLE IF NOT EXISTS problem_updates (
      id                     INTEGER PRIMARY KEY AUTOINCREMENT,
      problema_id            INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
      status_novo            TEXT NOT NULL,
      descricao_acao         TEXT NOT NULL,
      secretaria_responsavel TEXT NOT NULL,
      data_hora              TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS problem_confirmations (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      problema_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
      usuario_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      data_hora   TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (problema_id, usuario_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      problema_id INTEGER REFERENCES problems(id) ON DELETE CASCADE,
      titulo      TEXT NOT NULL,
      mensagem    TEXT NOT NULL,
      lida        INTEGER NOT NULL DEFAULT 0,
      data_hora   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ============================================================
    --  COMUNIDADE — grupos por bairro + grupo geral da cidade
    -- ============================================================
    CREATE TABLE IF NOT EXISTS community_groups (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      nome       TEXT NOT NULL,
      tipo       TEXT NOT NULL DEFAULT 'bairro',  -- bairro | cidade
      bairro     TEXT,                            -- null quando tipo = cidade
      descricao  TEXT,
      data_criacao TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS group_members (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id      INTEGER NOT NULL REFERENCES community_groups(id) ON DELETE CASCADE,
      usuario_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      papel         TEXT NOT NULL DEFAULT 'membro', -- membro | exemplar | adm
      data_entrada  TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (group_id, usuario_id)
    );

    -- Solicitações para entrar em grupos de bairro (quando ainda não elegível).
    -- Um ADM do grupo (ou admin da plataforma) aprova ou recusa.
    CREATE TABLE IF NOT EXISTS group_join_requests (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id     INTEGER NOT NULL REFERENCES community_groups(id) ON DELETE CASCADE,
      usuario_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status       TEXT NOT NULL DEFAULT 'pendente', -- pendente | aprovado | recusado
      data_hora    TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (group_id, usuario_id)
    );

    -- Pedidos de criação de grupo novo. Qualquer morador pede;
    -- a prefeitura (admin) aprova (cria o grupo) ou recusa.
    CREATE TABLE IF NOT EXISTS group_creation_requests (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      nome        TEXT NOT NULL,
      bairro      TEXT NOT NULL,
      descricao   TEXT,
      status      TEXT NOT NULL DEFAULT 'pendente', -- pendente | aprovado | recusado
      data_hora   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS community_posts (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id    INTEGER NOT NULL REFERENCES community_groups(id) ON DELETE CASCADE,
      usuario_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      conteudo    TEXT NOT NULL,
      foto_url    TEXT,
      data_hora   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS post_likes (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id   INTEGER NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
      usuario_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE (post_id, usuario_id)
    );

    CREATE TABLE IF NOT EXISTS post_comments (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id    INTEGER NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
      usuario_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      conteudo   TEXT NOT NULL,
      data_hora  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ============================================================
    --  CASOS RESOLVIDOS — antes/depois + votação
    -- ============================================================
    CREATE TABLE IF NOT EXISTS resolved_cases (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      problema_id  INTEGER REFERENCES problems(id) ON DELETE SET NULL,
      usuario_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      titulo       TEXT NOT NULL,
      bairro       TEXT NOT NULL,
      descricao    TEXT,
      foto_antes   TEXT,
      foto_depois  TEXT,
      resolvido_por TEXT NOT NULL DEFAULT 'cidadao', -- cidadao | prefeitura
      confirmado_dono INTEGER NOT NULL DEFAULT 0,    -- dono do problema confirmou a solução
      data_hora    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS case_votes (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id   INTEGER NOT NULL REFERENCES resolved_cases(id) ON DELETE CASCADE,
      usuario_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      bem_feito INTEGER NOT NULL DEFAULT 1,  -- 1 = bem feito | 0 = mal feito
      UNIQUE (case_id, usuario_id)
    );

    -- ============================================================
    --  SEGURANÇA — denúncias de insegurança / rank de violência
    -- ============================================================
    CREATE TABLE IF NOT EXISTS safety_reports (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
      bairro      TEXT NOT NULL,
      tipo        TEXT NOT NULL,   -- assalto | furto | iluminacao | trafico | vandalismo | outro
      descricao   TEXT NOT NULL,
      gravidade   TEXT NOT NULL DEFAULT 'media', -- baixa | media | alta
      latitude    REAL,
      longitude   REAL,
      anonimo     INTEGER NOT NULL DEFAULT 0,
      data_hora   TEXT NOT NULL DEFAULT (datetime('now')),
      deleted_at  TEXT                            -- Soft Delete: nulo = ativo; data = na lixeira
    );

    -- ============================================================
    --  MODERAÇÃO — palavras banidas (somente ADM cria)
    -- ============================================================
    CREATE TABLE IF NOT EXISTS banned_words (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      palavra    TEXT NOT NULL UNIQUE,
      criado_por INTEGER REFERENCES users(id) ON DELETE SET NULL,
      data_hora  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ============================================================
    --  SUPORTE — caixa de sugestões / ajuda / suporte
    -- ============================================================
    CREATE TABLE IF NOT EXISTS support_tickets (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
      tipo        TEXT NOT NULL DEFAULT 'sugestao', -- sugestao | ajuda | suporte | bug
      assunto     TEXT NOT NULL,
      mensagem    TEXT NOT NULL,
      status      TEXT NOT NULL DEFAULT 'aberto',   -- aberto | respondido | fechado
      resposta    TEXT,
      data_hora   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ============================================================
    --  MENSAGENS DIRETAS (DM) — conversa privada 1‑a‑1 entre usuários
    --  Cada linha é UMA mensagem. A "conversa" é o par (remetente, destinatário).
    -- ============================================================
    CREATE TABLE IF NOT EXISTS direct_messages (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      remetente_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      destinatario_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      conteudo        TEXT NOT NULL,
      lida            INTEGER NOT NULL DEFAULT 0,  -- 0 = não lida | 1 = lida pelo destinatário
      data_hora       TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ============================================================
    --  ANTI-ERRO — log de falhas para recall/diagnóstico
    -- ============================================================
    CREATE TABLE IF NOT EXISTS error_logs (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      origem     TEXT NOT NULL DEFAULT 'server', -- server | client
      contexto   TEXT,
      mensagem   TEXT NOT NULL,
      stack      TEXT,
      usuario_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      resolvido  INTEGER NOT NULL DEFAULT 0,
      data_hora  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ============================================================
    --  AUDITORIA — trilha imutável de ações sensíveis.
    --  Registra login/logout, criação/edição/exclusão, restauração,
    --  troca de cargo e acessos negados. Base do painel de auditoria.
    -- ============================================================
    CREATE TABLE IF NOT EXISTS audit_logs (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id   INTEGER REFERENCES users(id) ON DELETE SET NULL,
      usuario_nome TEXT,                       -- nome no momento da ação (sobrevive à exclusão do usuário)
      acao         TEXT NOT NULL,              -- login | logout | criar | editar | excluir | restaurar | alterar_cargo | ...
      entidade     TEXT NOT NULL,              -- ex.: problema | denuncia | usuario | sessao
      entidade_id  TEXT,                       -- id do alvo (texto p/ aceitar qualquer tipo)
      detalhes     TEXT,                       -- descrição livre da mudança
      ip           TEXT,
      data_hora    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ============================================================
    --  ANTI-FORÇA-BRUTA — tentativas de login (sucesso e falha).
    --  Usada para bloqueio temporário após várias falhas (lockout).
    -- ============================================================
    CREATE TABLE IF NOT EXISTS login_attempts (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      email     TEXT NOT NULL,
      ip        TEXT,
      sucesso   INTEGER NOT NULL DEFAULT 0,
      data_hora TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_problems_categoria ON problems(categoria);
    CREATE INDEX IF NOT EXISTS idx_problems_status ON problems(status);
    CREATE INDEX IF NOT EXISTS idx_problems_bairro ON problems(bairro);
    CREATE INDEX IF NOT EXISTS idx_updates_problema ON problem_updates(problema_id);
    CREATE INDEX IF NOT EXISTS idx_confirm_problema ON problem_confirmations(problema_id);
    CREATE INDEX IF NOT EXISTS idx_posts_group ON community_posts(group_id);
    CREATE INDEX IF NOT EXISTS idx_members_group ON group_members(group_id);
    CREATE INDEX IF NOT EXISTS idx_safety_bairro ON safety_reports(bairro);
    CREATE INDEX IF NOT EXISTS idx_dm_dest ON direct_messages(destinatario_id);
    CREATE INDEX IF NOT EXISTS idx_dm_pair ON direct_messages(remetente_id, destinatario_id);
    CREATE INDEX IF NOT EXISTS idx_audit_data ON audit_logs(data_hora);
    CREATE INDEX IF NOT EXISTS idx_login_email ON login_attempts(email, data_hora);
  `);

  // ---- Migrações idempotentes (para bancos já existentes) ----
  for (const sql of [
    "ALTER TABLE users ADD COLUMN setor TEXT",
    "ALTER TABLE users ADD COLUMN username_changed INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN bairro_residencia TEXT",
    "ALTER TABLE users ADD COLUMN endereco_residencia TEXT",
    "ALTER TABLE users ADD COLUMN residencia_lat REAL",
    "ALTER TABLE users ADD COLUMN residencia_lng REAL",
    "ALTER TABLE users ADD COLUMN residencia_data TEXT",
    "ALTER TABLE users ADD COLUMN is_super INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE problems ADD COLUMN deleted_at TEXT",
    "ALTER TABLE safety_reports ADD COLUMN deleted_at TEXT",
  ]) {
    try { db.exec(sql); } catch { /* coluna já existe */ }
  }

  // Garante que exista ao menos um Super Admin (bancos criados antes desta versão).
  try {
    const temSuper = (db.prepare("SELECT COUNT(*) n FROM users WHERE is_super = 1").get() as any).n;
    if (!temSuper) {
      db.prepare("UPDATE users SET is_super = 1 WHERE email = 'admin@alocidade.gov.br'").run();
    }
  } catch { /* tabela ainda vazia (será populada pelo seed) */ }
}
