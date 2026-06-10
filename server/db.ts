// ============================================================
//  Banco de dados — PostgreSQL (pg)
//  A conexão vem da variável de ambiente DATABASE_URL, ex.:
//    postgresql://usuario:senha@host:5432/alocidade
//  No Render, use a "Internal Database URL" do banco criado lá.
//
//  Helpers no estilo do SQLite antigo (mas assíncronos):
//    all(sql, ...params)  → todas as linhas
//    get(sql, ...params)  → primeira linha (ou undefined)
//    run(sql, ...params)  → { changes, lastId } (INSERT ganha RETURNING id)
//  Os placeholders continuam sendo "?" — convertidos para $1,$2… aqui.
// ============================================================
import pg from "pg";
import type { Request, Response, NextFunction } from "express";

const DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/alocidade";
const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(DATABASE_URL);
// Bancos na nuvem (Render etc.) exigem SSL; local não usa. PGSSL=0/1 força.
const useSsl = process.env.PGSSL ? process.env.PGSSL !== "0" : !isLocal;

// COUNT(*)/SUM() chegam como bigint/numeric (texto no driver) — converte para número.
pg.types.setTypeParser(20, (v) => parseInt(v, 10));    // int8 (COUNT, SUM de inteiros)
pg.types.setTypeParser(1700, (v) => parseFloat(v));    // numeric (AVG, EXTRACT…)

export const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  max: 10,
});

// Converte os placeholders "?" (estilo SQLite) para $1, $2… (estilo Postgres).
function toPg(sql: string) { let i = 0; return sql.replace(/\?/g, () => `$${++i}`); }

export async function all<T = any>(sql: string, ...params: any[]): Promise<T[]> {
  const r = await pool.query(toPg(sql), params);
  return r.rows as T[];
}
export async function get<T = any>(sql: string, ...params: any[]): Promise<T | undefined> {
  const r = await pool.query(toPg(sql), params);
  return r.rows[0] as T | undefined;
}
export async function run(sql: string, ...params: any[]): Promise<{ changes: number; lastId: number | null }> {
  let s = sql;
  // Todo INSERT devolve o id criado (equivalente ao lastInsertRowid do SQLite).
  if (/^\s*insert\b/i.test(s) && !/\breturning\b/i.test(s)) s += " RETURNING id";
  const r = await pool.query(toPg(s), params);
  return { changes: r.rowCount ?? 0, lastId: (r.rows[0] as any)?.id ?? null };
}

// Express 4 não captura erros de handlers async — este wrapper encaminha
// qualquer rejeição para o tratador global de erros (recall).
export function h(fn: (req: any, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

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

export async function initSchema() {
  // As datas são gravadas como TEXTO em UTC "YYYY-MM-DD HH:MM:SS" (mesmo
  // formato do SQLite antigo) — o app inteiro já formata/compara assim.
  await pool.query(`
    CREATE OR REPLACE FUNCTION now_utc() RETURNS text AS
      $fn$ SELECT to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD HH24:MI:SS') $fn$
      LANGUAGE sql STABLE;

    CREATE TABLE IF NOT EXISTS users (
      id            SERIAL PRIMARY KEY,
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
      residencia_lat       DOUBLE PRECISION,
      residencia_lng       DOUBLE PRECISION,
      residencia_data      TEXT,                       -- quando preencheu (regra das 2 semanas)
      data_cadastro TEXT NOT NULL DEFAULT now_utc()
    );

    CREATE TABLE IF NOT EXISTS problems (
      id                    SERIAL PRIMARY KEY,
      titulo                TEXT NOT NULL,
      descricao             TEXT NOT NULL,
      categoria             TEXT NOT NULL,   -- buraco | lampada | lixo | calcada | esgoto | outros
      status                TEXT NOT NULL DEFAULT 'reportado', -- reportado | analise | andamento | resolvido
      prioridade            TEXT NOT NULL DEFAULT 'media',     -- urgente | alta | media | baixa
      endereco              TEXT NOT NULL,
      bairro                TEXT NOT NULL,
      latitude              DOUBLE PRECISION,
      longitude             DOUBLE PRECISION,
      foto_url              TEXT,
      email_relator         TEXT NOT NULL,
      usuario_id            INTEGER REFERENCES users(id),
      data_criacao          TEXT NOT NULL DEFAULT now_utc(),
      deleted_at            TEXT                            -- Soft Delete: nulo = ativo; data = na lixeira
    );

    CREATE TABLE IF NOT EXISTS problem_updates (
      id                     SERIAL PRIMARY KEY,
      problema_id            INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
      status_novo            TEXT NOT NULL,
      descricao_acao         TEXT NOT NULL,
      secretaria_responsavel TEXT NOT NULL,
      data_hora              TEXT NOT NULL DEFAULT now_utc()
    );

    CREATE TABLE IF NOT EXISTS problem_confirmations (
      id          SERIAL PRIMARY KEY,
      problema_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
      usuario_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      data_hora   TEXT NOT NULL DEFAULT now_utc(),
      UNIQUE (problema_id, usuario_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id          SERIAL PRIMARY KEY,
      usuario_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      problema_id INTEGER REFERENCES problems(id) ON DELETE CASCADE,
      titulo      TEXT NOT NULL,
      mensagem    TEXT NOT NULL,
      lida        INTEGER NOT NULL DEFAULT 0,
      data_hora   TEXT NOT NULL DEFAULT now_utc()
    );

    -- ============================================================
    --  COMUNIDADE — grupos por bairro + grupo geral da cidade
    -- ============================================================
    CREATE TABLE IF NOT EXISTS community_groups (
      id         SERIAL PRIMARY KEY,
      nome       TEXT NOT NULL,
      tipo       TEXT NOT NULL DEFAULT 'bairro',  -- bairro | cidade
      bairro     TEXT,                            -- null quando tipo = cidade
      descricao  TEXT,
      data_criacao TEXT NOT NULL DEFAULT now_utc()
    );

    CREATE TABLE IF NOT EXISTS group_members (
      id            SERIAL PRIMARY KEY,
      group_id      INTEGER NOT NULL REFERENCES community_groups(id) ON DELETE CASCADE,
      usuario_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      papel         TEXT NOT NULL DEFAULT 'membro', -- membro | exemplar | adm
      data_entrada  TEXT NOT NULL DEFAULT now_utc(),
      UNIQUE (group_id, usuario_id)
    );

    -- Solicitações para entrar em grupos de bairro (quando ainda não elegível).
    -- Um ADM do grupo (ou admin da plataforma) aprova ou recusa.
    CREATE TABLE IF NOT EXISTS group_join_requests (
      id           SERIAL PRIMARY KEY,
      group_id     INTEGER NOT NULL REFERENCES community_groups(id) ON DELETE CASCADE,
      usuario_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status       TEXT NOT NULL DEFAULT 'pendente', -- pendente | aprovado | recusado
      data_hora    TEXT NOT NULL DEFAULT now_utc(),
      UNIQUE (group_id, usuario_id)
    );

    -- Pedidos de criação de grupo novo. Qualquer morador pede;
    -- a prefeitura (admin) aprova (cria o grupo) ou recusa.
    CREATE TABLE IF NOT EXISTS group_creation_requests (
      id          SERIAL PRIMARY KEY,
      usuario_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      nome        TEXT NOT NULL,
      bairro      TEXT NOT NULL,
      descricao   TEXT,
      status      TEXT NOT NULL DEFAULT 'pendente', -- pendente | aprovado | recusado
      data_hora   TEXT NOT NULL DEFAULT now_utc()
    );

    CREATE TABLE IF NOT EXISTS community_posts (
      id          SERIAL PRIMARY KEY,
      group_id    INTEGER NOT NULL REFERENCES community_groups(id) ON DELETE CASCADE,
      usuario_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      conteudo    TEXT NOT NULL,
      foto_url    TEXT,
      data_hora   TEXT NOT NULL DEFAULT now_utc()
    );

    CREATE TABLE IF NOT EXISTS post_likes (
      id        SERIAL PRIMARY KEY,
      post_id   INTEGER NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
      usuario_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE (post_id, usuario_id)
    );

    CREATE TABLE IF NOT EXISTS post_comments (
      id         SERIAL PRIMARY KEY,
      post_id    INTEGER NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
      usuario_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      conteudo   TEXT NOT NULL,
      data_hora  TEXT NOT NULL DEFAULT now_utc()
    );

    -- ============================================================
    --  CASOS RESOLVIDOS — antes/depois + votação
    -- ============================================================
    CREATE TABLE IF NOT EXISTS resolved_cases (
      id           SERIAL PRIMARY KEY,
      problema_id  INTEGER REFERENCES problems(id) ON DELETE SET NULL,
      usuario_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      titulo       TEXT NOT NULL,
      bairro       TEXT NOT NULL,
      descricao    TEXT,
      foto_antes   TEXT,
      foto_depois  TEXT,
      resolvido_por TEXT NOT NULL DEFAULT 'cidadao', -- cidadao | prefeitura
      confirmado_dono INTEGER NOT NULL DEFAULT 0,    -- dono do problema confirmou a solução
      data_hora    TEXT NOT NULL DEFAULT now_utc()
    );

    CREATE TABLE IF NOT EXISTS case_votes (
      id        SERIAL PRIMARY KEY,
      case_id   INTEGER NOT NULL REFERENCES resolved_cases(id) ON DELETE CASCADE,
      usuario_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      bem_feito INTEGER NOT NULL DEFAULT 1,  -- 1 = bem feito | 0 = mal feito
      UNIQUE (case_id, usuario_id)
    );

    -- ============================================================
    --  SEGURANÇA — denúncias de insegurança / rank de violência
    -- ============================================================
    CREATE TABLE IF NOT EXISTS safety_reports (
      id          SERIAL PRIMARY KEY,
      usuario_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
      bairro      TEXT NOT NULL,
      tipo        TEXT NOT NULL,   -- assalto | furto | iluminacao | trafico | vandalismo | outro
      descricao   TEXT NOT NULL,
      gravidade   TEXT NOT NULL DEFAULT 'media', -- baixa | media | alta
      latitude    DOUBLE PRECISION,
      longitude   DOUBLE PRECISION,
      anonimo     INTEGER NOT NULL DEFAULT 0,
      data_hora   TEXT NOT NULL DEFAULT now_utc(),
      deleted_at  TEXT                            -- Soft Delete: nulo = ativo; data = na lixeira
    );

    -- ============================================================
    --  MODERAÇÃO — palavras banidas (somente ADM cria)
    -- ============================================================
    CREATE TABLE IF NOT EXISTS banned_words (
      id         SERIAL PRIMARY KEY,
      palavra    TEXT NOT NULL UNIQUE,
      criado_por INTEGER REFERENCES users(id) ON DELETE SET NULL,
      data_hora  TEXT NOT NULL DEFAULT now_utc()
    );

    -- ============================================================
    --  SUPORTE — caixa de sugestões / ajuda / suporte
    -- ============================================================
    CREATE TABLE IF NOT EXISTS support_tickets (
      id          SERIAL PRIMARY KEY,
      usuario_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
      tipo        TEXT NOT NULL DEFAULT 'sugestao', -- sugestao | ajuda | suporte | bug
      assunto     TEXT NOT NULL,
      mensagem    TEXT NOT NULL,
      status      TEXT NOT NULL DEFAULT 'aberto',   -- aberto | respondido | fechado
      resposta    TEXT,
      data_hora   TEXT NOT NULL DEFAULT now_utc()
    );

    -- ============================================================
    --  MENSAGENS DIRETAS (DM) — conversa privada 1‑a‑1 entre usuários
    --  Cada linha é UMA mensagem. A "conversa" é o par (remetente, destinatário).
    -- ============================================================
    CREATE TABLE IF NOT EXISTS direct_messages (
      id              SERIAL PRIMARY KEY,
      remetente_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      destinatario_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      conteudo        TEXT NOT NULL,
      lida            INTEGER NOT NULL DEFAULT 0,  -- 0 = não lida | 1 = lida pelo destinatário
      data_hora       TEXT NOT NULL DEFAULT now_utc()
    );

    -- ============================================================
    --  ANTI-ERRO — log de falhas para recall/diagnóstico
    -- ============================================================
    CREATE TABLE IF NOT EXISTS error_logs (
      id         SERIAL PRIMARY KEY,
      origem     TEXT NOT NULL DEFAULT 'server', -- server | client
      contexto   TEXT,
      mensagem   TEXT NOT NULL,
      stack      TEXT,
      usuario_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      resolvido  INTEGER NOT NULL DEFAULT 0,
      data_hora  TEXT NOT NULL DEFAULT now_utc()
    );

    -- ============================================================
    --  AUDITORIA — trilha imutável de ações sensíveis.
    -- ============================================================
    CREATE TABLE IF NOT EXISTS audit_logs (
      id           SERIAL PRIMARY KEY,
      usuario_id   INTEGER REFERENCES users(id) ON DELETE SET NULL,
      usuario_nome TEXT,                       -- nome no momento da ação (sobrevive à exclusão do usuário)
      acao         TEXT NOT NULL,              -- login | logout | criar | editar | excluir | restaurar | alterar_cargo | ...
      entidade     TEXT NOT NULL,              -- ex.: problema | denuncia | usuario | sessao
      entidade_id  TEXT,                       -- id do alvo (texto p/ aceitar qualquer tipo)
      detalhes     TEXT,                       -- descrição livre da mudança
      ip           TEXT,
      data_hora    TEXT NOT NULL DEFAULT now_utc()
    );

    -- ============================================================
    --  ANTI-FORÇA-BRUTA — tentativas de login (sucesso e falha).
    -- ============================================================
    CREATE TABLE IF NOT EXISTS login_attempts (
      id        SERIAL PRIMARY KEY,
      email     TEXT NOT NULL,
      ip        TEXT,
      sucesso   INTEGER NOT NULL DEFAULT 0,
      data_hora TEXT NOT NULL DEFAULT now_utc()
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

  // Garante que exista ao menos um Super Admin (bancos criados antes desta versão).
  try {
    const temSuper = (await get("SELECT COUNT(*) n FROM users WHERE is_super = 1"))?.n ?? 0;
    if (!temSuper) await run("UPDATE users SET is_super = 1 WHERE email = 'admin@alocidade.gov.br'");
  } catch { /* tabela ainda vazia (será populada pelo seed) */ }
}
