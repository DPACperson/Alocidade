// ============================================================
//  Rotas da COMUNIDADE — grupos de bairro + grupo da cidade,
//  posts, curtidas, comentários e papéis (membro / exemplar / ADM)
//  /api/community/...
// ============================================================
import { Router } from "express";
import { all, get, run, h } from "../db.js";
import { requireAuth, requireAdmin, optionalAuth, type AuthRequest } from "../auth.js";
import { JOIN_DAYS } from "../lib/constants.js";
import { daysSince } from "../lib/helpers.js";
import { assertClean } from "../lib/moderation.js";

export const communityRouter = Router();

// Decide se um usuário pode entrar num grupo (regra das 2 semanas + mesmo bairro).
async function joinEligibility(userId: number, group: any): Promise<{ allowed: boolean; reason?: string; faltam?: number }> {
  if (group.tipo === "cidade") return { allowed: true }; // grupo geral é aberto
  const u = await get("SELECT bairro_residencia, residencia_data FROM users WHERE id=?", userId) as any;
  if (!u?.bairro_residencia) return { allowed: false, reason: "Preencha seu formulário de residência para entrar em grupos de bairro." };
  if (u.bairro_residencia !== group.bairro) return { allowed: false, reason: `Grupo exclusivo para moradores de ${group.bairro}.` };
  const d = daysSince(u.residencia_data) ?? 0;
  if (d < JOIN_DAYS) { const faltam = Math.ceil(JOIN_DAYS - d); return { allowed: false, reason: `Disponível após 2 semanas morando na área — faltam ${faltam} dia(s).`, faltam }; }
  return { allowed: true };
}

// Acrescenta a um grupo a contagem de membros/posts e a situação do usuário atual.
async function groupSummary(g: any, userId?: number) {
  const membros = ((await get("SELECT COUNT(*) n FROM group_members WHERE group_id=?", g.id)) as any).n;
  const posts = ((await get("SELECT COUNT(*) n FROM community_posts WHERE group_id=?", g.id)) as any).n;
  let meu_papel: string | null = null, sou_membro = false, elegivel: any = { allowed: true }, solicitado = false;
  if (userId) {
    const m = await get("SELECT papel FROM group_members WHERE group_id=? AND usuario_id=?", g.id, userId) as any;
    sou_membro = !!m; meu_papel = m?.papel ?? null;
    if (!sou_membro) {
      elegivel = await joinEligibility(userId, g);
      solicitado = !!(await get("SELECT 1 FROM group_join_requests WHERE group_id=? AND usuario_id=? AND status='pendente'", g.id, userId));
    }
  }
  return { ...g, membros, posts, sou_membro, meu_papel, elegivel, solicitado };
}

// Listar grupos
communityRouter.get("/api/community/groups", optionalAuth, h(async (req: AuthRequest, res) => {
  const rows = await all("SELECT * FROM community_groups ORDER BY (tipo='cidade') DESC, nome ASC");
  res.json({ groups: await Promise.all(rows.map((g) => groupSummary(g, req.user?.id))) });
}));

// Detalhe do grupo: resumo + membros + posts (só vê o mural quem é membro ou admin)
communityRouter.get("/api/community/groups/:id", optionalAuth, h(async (req: AuthRequest, res) => {
  const g = await get("SELECT * FROM community_groups WHERE id=?", req.params.id) as any;
  if (!g) return res.status(404).json({ error: "Grupo não encontrado" });
  const summary = await groupSummary(g, req.user?.id);
  const membros = await all(`SELECT m.papel, m.data_entrada, u.id, u.username, u.foto_url
    FROM group_members m JOIN users u ON u.id=m.usuario_id WHERE m.group_id=?
    ORDER BY CASE m.papel WHEN 'adm' THEN 0 WHEN 'exemplar' THEN 1 ELSE 2 END, m.data_entrada ASC`, g.id);
  let posts: any[] = [];
  if (summary.sou_membro || req.user?.role === "admin") {
    posts = await all(`SELECT p.*, u.username, u.foto_url,
        (SELECT COUNT(*) FROM post_likes l WHERE l.post_id=p.id) AS likes,
        (SELECT COUNT(*) FROM post_comments c WHERE c.post_id=p.id) AS comentarios,
        (SELECT papel FROM group_members gm WHERE gm.group_id=p.group_id AND gm.usuario_id=p.usuario_id) AS papel_autor
      FROM community_posts p JOIN users u ON u.id=p.usuario_id WHERE p.group_id=? ORDER BY p.data_hora DESC`, g.id);
    const meuPapel = req.user ? ((await get("SELECT papel FROM group_members WHERE group_id=? AND usuario_id=?", g.id, req.user.id)) as any)?.papel : null;
    const podeModerar = req.user?.role === "admin" || req.user?.role === "secretaria" || meuPapel === "adm";
    const curtidos = req.user && posts.length
      ? new Set((await all("SELECT post_id FROM post_likes WHERE usuario_id=? AND post_id = ANY(?)", req.user.id, posts.map((p) => p.id))).map((r) => r.post_id))
      : new Set<number>();
    for (const p of posts) {
      p.pode_apagar = podeModerar || p.usuario_id === req.user?.id;
      p.curti = curtidos.has(p.id);
    }
  }
  res.json({ group: summary, membros, posts });
}));

// Entrar / sair
communityRouter.post("/api/community/groups/:id/join", requireAuth, h(async (req: AuthRequest, res) => {
  const g = await get("SELECT * FROM community_groups WHERE id=?", req.params.id) as any;
  if (!g) return res.status(404).json({ error: "Grupo não encontrado" });
  const elig = await joinEligibility(req.user!.id, g);
  if (!elig.allowed) return res.status(403).json({ error: elig.reason });
  await run("INSERT INTO group_members (group_id, usuario_id, papel) VALUES (?, ?, 'membro') ON CONFLICT DO NOTHING", g.id, req.user!.id);
  res.json({ ok: true });
}));
communityRouter.post("/api/community/groups/:id/leave", requireAuth, h(async (req: AuthRequest, res) => {
  await run("DELETE FROM group_members WHERE group_id=? AND usuario_id=?", req.params.id, req.user!.id);
  res.json({ ok: true });
}));

// Pedir para entrar (quando ainda não elegível pela regra das 2 semanas).
// Em vez de bloquear, o usuário registra uma solicitação que um ADM aprova.
communityRouter.post("/api/community/groups/:id/request", requireAuth, h(async (req: AuthRequest, res) => {
  const g = await get("SELECT * FROM community_groups WHERE id=?", req.params.id) as any;
  if (!g) return res.status(404).json({ error: "Grupo não encontrado" });
  if (g.tipo === "cidade") return res.status(400).json({ error: "O grupo da cidade é aberto — use Entrar." });
  if (await get("SELECT 1 FROM group_members WHERE group_id=? AND usuario_id=?", g.id, req.user!.id)) {
    return res.status(400).json({ error: "Você já é membro deste grupo." });
  }
  await run(`INSERT INTO group_join_requests (group_id, usuario_id, status) VALUES (?,?, 'pendente')
    ON CONFLICT(group_id, usuario_id) DO UPDATE SET status='pendente', data_hora=now_utc()`, g.id, req.user!.id);
  res.status(201).json({ ok: true });
}));

// Listar solicitações pendentes do grupo (ADM do grupo ou admin da plataforma).
communityRouter.get("/api/community/groups/:id/requests", requireAuth, h(async (req: AuthRequest, res) => {
  const gid = Number(req.params.id);
  const me = await get("SELECT papel FROM group_members WHERE group_id=? AND usuario_id=?", gid, req.user!.id) as any;
  if (req.user!.role !== "admin" && me?.papel !== "adm") return res.status(403).json({ error: "Apenas ADM do grupo." });
  const rows = await all(`SELECT r.usuario_id, r.data_hora, u.username, u.foto_url
    FROM group_join_requests r JOIN users u ON u.id=r.usuario_id
    WHERE r.group_id=? AND r.status='pendente' ORDER BY r.data_hora ASC`, gid);
  res.json({ requests: rows });
}));

// Aprovar / recusar uma solicitação.
communityRouter.post("/api/community/groups/:gid/requests/:uid", requireAuth, h(async (req: AuthRequest, res) => {
  const gid = Number(req.params.gid), uid = Number(req.params.uid);
  const acao = req.body?.acao;
  if (!["aprovar", "recusar"].includes(acao)) return res.status(400).json({ error: "Ação inválida" });
  const me = await get("SELECT papel FROM group_members WHERE group_id=? AND usuario_id=?", gid, req.user!.id) as any;
  if (req.user!.role !== "admin" && me?.papel !== "adm") return res.status(403).json({ error: "Apenas ADM do grupo." });
  const g = await get("SELECT nome FROM community_groups WHERE id=?", gid) as any;
  if (!g) return res.status(404).json({ error: "Grupo não encontrado" });

  if (acao === "aprovar") {
    await run("INSERT INTO group_members (group_id, usuario_id, papel) VALUES (?,?, 'membro') ON CONFLICT DO NOTHING", gid, uid);
    await run("UPDATE group_join_requests SET status='aprovado' WHERE group_id=? AND usuario_id=?", gid, uid);
    await run("INSERT INTO notifications (usuario_id, titulo, mensagem) VALUES (?,?,?)", uid, "Solicitação aprovada", `Você agora faz parte do grupo "${g.nome}".`);
  } else {
    await run("UPDATE group_join_requests SET status='recusado' WHERE group_id=? AND usuario_id=?", gid, uid);
  }
  res.json({ ok: true });
}));

// ============================================================
//  PEDIDOS DE CRIAÇÃO DE GRUPO — o morador pede, a prefeitura decide
// ============================================================

// Pedir a criação de um grupo novo (qualquer usuário logado).
communityRouter.post("/api/community/group-requests", requireAuth, h(async (req: AuthRequest, res) => {
  const nome = String(req.body?.nome ?? "").trim();
  const bairro = String(req.body?.bairro ?? "").trim();
  const descricao = String(req.body?.descricao ?? "").trim();
  if (!nome || !bairro) return res.status(400).json({ error: "Informe o nome do grupo e o bairro." });
  await assertClean(nome); if (descricao) await assertClean(descricao);
  if (await get("SELECT 1 FROM community_groups WHERE lower(nome)=lower(?)", nome)) {
    return res.status(409).json({ error: "Já existe um grupo com esse nome." });
  }
  if (await get("SELECT 1 FROM group_creation_requests WHERE usuario_id=? AND status='pendente'", req.user!.id)) {
    return res.status(409).json({ error: "Você já tem um pedido de grupo aguardando análise." });
  }
  await run("INSERT INTO group_creation_requests (usuario_id, nome, bairro, descricao) VALUES (?,?,?,?)", req.user!.id, nome, bairro, descricao || null);
  res.status(201).json({ ok: true });
}));

// Meu pedido pendente (para o app mostrar "aguardando aprovação").
communityRouter.get("/api/community/group-requests/mine", requireAuth, h(async (req: AuthRequest, res) => {
  const row = await get("SELECT id, nome, bairro, status, data_hora FROM group_creation_requests WHERE usuario_id=? ORDER BY data_hora DESC LIMIT 1", req.user!.id);
  res.json({ request: row ?? null });
}));

// Listar pedidos pendentes (somente prefeitura/admin).
communityRouter.get("/api/community/group-requests", requireAuth, requireAdmin, h(async (_req, res) => {
  const rows = await all(`SELECT r.*, u.username, u.foto_url FROM group_creation_requests r
    JOIN users u ON u.id=r.usuario_id WHERE r.status='pendente' ORDER BY r.data_hora ASC`);
  res.json({ requests: rows });
}));

// Aprovar / recusar um pedido (somente prefeitura/admin).
// Aprovar cria o grupo e torna quem pediu o ADM dele.
communityRouter.post("/api/community/group-requests/:id", requireAuth, requireAdmin, h(async (req: AuthRequest, res) => {
  const acao = req.body?.acao;
  if (!["aprovar", "recusar"].includes(acao)) return res.status(400).json({ error: "Ação inválida" });
  const r = await get("SELECT * FROM group_creation_requests WHERE id=? AND status='pendente'", req.params.id) as any;
  if (!r) return res.status(404).json({ error: "Pedido não encontrado (ou já analisado)." });

  if (acao === "aprovar") {
    const info = await run("INSERT INTO community_groups (nome, tipo, bairro, descricao) VALUES (?, 'bairro', ?, ?)", r.nome, r.bairro, r.descricao);
    await run("INSERT INTO group_members (group_id, usuario_id, papel) VALUES (?,?, 'adm')", info.lastId, r.usuario_id);
    await run("UPDATE group_creation_requests SET status='aprovado' WHERE id=?", r.id);
    await run("INSERT INTO notifications (usuario_id, titulo, mensagem) VALUES (?,?,?)", r.usuario_id, "Grupo aprovado 🎉", `Seu grupo "${r.nome}" foi criado e você é o ADM dele.`);
  } else {
    await run("UPDATE group_creation_requests SET status='recusado' WHERE id=?", r.id);
    await run("INSERT INTO notifications (usuario_id, titulo, mensagem) VALUES (?,?,?)", r.usuario_id, "Pedido de grupo recusado", `A prefeitura recusou a criação do grupo "${r.nome}".`);
  }
  res.json({ ok: true });
}));

// Publicar no mural (precisa ser membro) — passa pelo filtro de palavras banidas
communityRouter.post("/api/community/groups/:id/posts", requireAuth, h(async (req: AuthRequest, res) => {
  const g = await get("SELECT * FROM community_groups WHERE id=?", req.params.id) as any;
  if (!g) return res.status(404).json({ error: "Grupo não encontrado" });
  if (!(await get("SELECT 1 FROM group_members WHERE group_id=? AND usuario_id=?", g.id, req.user!.id))) return res.status(403).json({ error: "Entre no grupo para publicar." });
  const { conteudo, foto_url } = req.body ?? {};
  if (!conteudo || !String(conteudo).trim()) return res.status(400).json({ error: "Escreva algo para publicar." });
  await assertClean(conteudo);
  const info = await run("INSERT INTO community_posts (group_id, usuario_id, conteudo, foto_url) VALUES (?,?,?,?)", g.id, req.user!.id, String(conteudo).trim(), foto_url ?? null);
  res.status(201).json({ id: info.lastId });
}));

// Curtir / descurtir um post
communityRouter.post("/api/community/posts/:id/like", requireAuth, h(async (req: AuthRequest, res) => {
  const pid = Number(req.params.id);
  const exists = await get("SELECT 1 FROM post_likes WHERE post_id=? AND usuario_id=?", pid, req.user!.id);
  if (exists) await run("DELETE FROM post_likes WHERE post_id=? AND usuario_id=?", pid, req.user!.id);
  else await run("INSERT INTO post_likes (post_id, usuario_id) VALUES (?,?)", pid, req.user!.id);
  const n = ((await get("SELECT COUNT(*) n FROM post_likes WHERE post_id=?", pid)) as any).n;
  res.json({ likes: n, curti: !exists });
}));

// Comentários do post
communityRouter.get("/api/community/posts/:id/comments", optionalAuth, h(async (req: AuthRequest, res) => {
  const rows = await all(`SELECT c.*, u.username, u.foto_url,
      (SELECT papel FROM group_members gm JOIN community_posts p ON p.group_id=gm.group_id WHERE p.id=c.post_id AND gm.usuario_id=c.usuario_id) AS papel_autor
    FROM post_comments c JOIN users u ON u.id=c.usuario_id WHERE c.post_id=? ORDER BY c.data_hora ASC`, req.params.id);
  const podeStaff = req.user?.role === "admin" || req.user?.role === "secretaria";
  for (const c of rows) c.pode_apagar = podeStaff || c.usuario_id === req.user?.id;
  res.json({ comments: rows });
}));
communityRouter.post("/api/community/posts/:id/comments", requireAuth, h(async (req: AuthRequest, res) => {
  const post = await get("SELECT group_id FROM community_posts WHERE id=?", req.params.id) as any;
  if (!post) return res.status(404).json({ error: "Post não encontrado" });
  if (!(await get("SELECT 1 FROM group_members WHERE group_id=? AND usuario_id=?", post.group_id, req.user!.id)) && req.user!.role !== "admin") {
    return res.status(403).json({ error: "Entre no grupo para comentar." });
  }
  const conteudo = String(req.body?.conteudo ?? "").trim();
  if (!conteudo) return res.status(400).json({ error: "Escreva um comentário." });
  await assertClean(conteudo);
  const info = await run("INSERT INTO post_comments (post_id, usuario_id, conteudo) VALUES (?,?,?)", req.params.id, req.user!.id, conteudo);
  res.status(201).json({ id: info.lastId });
}));
communityRouter.delete("/api/community/comments/:id", requireAuth, h(async (req: AuthRequest, res) => {
  const c = await get("SELECT usuario_id FROM post_comments WHERE id=?", req.params.id) as any;
  if (!c) return res.status(404).json({ error: "Comentário não encontrado" });
  const staff = req.user!.role === "admin" || req.user!.role === "secretaria";
  if (!staff && c.usuario_id !== req.user!.id) return res.status(403).json({ error: "Sem permissão" });
  await run("DELETE FROM post_comments WHERE id=?", req.params.id);
  res.json({ ok: true });
}));

// Apagar post — prefeitura (admin/secretaria), ADM do grupo ou o próprio autor
communityRouter.delete("/api/community/posts/:id", requireAuth, h(async (req: AuthRequest, res) => {
  const p = await get("SELECT * FROM community_posts WHERE id=?", req.params.id) as any;
  if (!p) return res.status(404).json({ error: "Post não encontrado" });
  const staff = req.user!.role === "admin" || req.user!.role === "secretaria";
  const groupAdm = ((await get("SELECT papel FROM group_members WHERE group_id=? AND usuario_id=?", p.group_id, req.user!.id)) as any)?.papel === "adm";
  if (!staff && !groupAdm && p.usuario_id !== req.user!.id) return res.status(403).json({ error: "Sem permissão para apagar este post." });
  await run("DELETE FROM community_posts WHERE id=?", req.params.id);
  res.json({ ok: true });
}));

// Promover membro a exemplar / ADM — só ADM do grupo ou admin da plataforma
communityRouter.post("/api/community/groups/:gid/members/:uid/role", requireAuth, h(async (req: AuthRequest, res) => {
  const gid = Number(req.params.gid), uid = Number(req.params.uid);
  const { papel } = req.body ?? {};
  if (!["membro", "exemplar", "adm"].includes(papel)) return res.status(400).json({ error: "Papel inválido" });
  const me = await get("SELECT papel FROM group_members WHERE group_id=? AND usuario_id=?", gid, req.user!.id) as any;
  if (req.user!.role !== "admin" && me?.papel !== "adm") return res.status(403).json({ error: "Apenas administradores do grupo podem alterar papéis." });
  await run("UPDATE group_members SET papel=? WHERE group_id=? AND usuario_id=?", papel, gid, uid);
  res.json({ ok: true });
}));
