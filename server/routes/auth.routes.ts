// ============================================================
//  Rotas de AUTENTICAÇÃO e RESIDÊNCIA
//  /api/auth/register, /api/auth/login, /api/auth/me, /api/auth/residencia
// ============================================================
import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, BAIRROS_VR } from "../db.js";
import { requireAuth, type AuthRequest } from "../auth.js";
import { publicUser, tokenFor, nowStr } from "../lib/helpers.js";
import { logAudit, clientIp } from "../lib/audit.js";
import { registrarTentativa, segundosBloqueio, limparTentativas } from "../lib/security.js";

export const authRouter = Router();

// Criar conta
authRouter.post("/api/auth/register", (req, res) => {
  const { username, email, phone, password } = req.body ?? {};
  if (!username || !email || !password) return res.status(400).json({ error: "Nome, email e senha são obrigatórios" });
  if (String(password).length < 8) return res.status(400).json({ error: "A senha deve ter no mínimo 8 caracteres" });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: "Email inválido" });
  if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) return res.status(409).json({ error: "Email já cadastrado" });

  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare("INSERT INTO users (username, email, phone, password_hash) VALUES (?, ?, ?, ?)").run(String(username).trim(), String(email).toLowerCase().trim(), phone ?? null, hash);
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid) as any;
  logAudit(req as AuthRequest, "criar", "usuario", user.id, `cadastro: ${user.email}`);
  res.status(201).json({ token: tokenFor(user), user: publicUser(user) });
});

// Entrar (retorna o token JWT). Protegido contra força bruta (lockout).
authRouter.post("/api/auth/login", (req: AuthRequest, res) => {
  const email = String(req.body?.email ?? "").toLowerCase().trim();
  const password = req.body?.password;
  const ip = clientIp(req);

  const espera = segundosBloqueio(email, ip);
  if (espera > 0) {
    logAudit(req, "login_falho", "sessao", null, `bloqueado por força bruta (${email})`);
    return res.status(429).json({ error: `Muitas tentativas. Tente novamente em ${Math.ceil(espera / 60)} min.` });
  }

  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
  if (!user || !bcrypt.compareSync(password ?? "", user.password_hash)) {
    registrarTentativa(email, ip, false);
    logAudit(req, "login_falho", "sessao", null, `e-mail/senha inválidos (${email})`);
    return res.status(401).json({ error: "Email ou senha inválidos" });
  }

  registrarTentativa(email, ip, true);
  limparTentativas(email);
  req.user = { id: user.id, email: user.email, username: user.username, role: user.role, is_super: user.is_super, setor: user.setor };
  logAudit(req, "login", "sessao", user.id, null);
  res.json({ token: tokenFor(user), user: publicUser(user) });
});

// Sair (JWT é stateless; apenas registramos o logout para auditoria)
authRouter.post("/api/auth/logout", requireAuth, (req: AuthRequest, res) => {
  logAudit(req, "logout", "sessao", req.user!.id, null);
  res.json({ ok: true });
});

// Dados do usuário logado
authRouter.get("/api/auth/me", requireAuth, (req: AuthRequest, res) => {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user!.id) as any;
  res.json({ user: publicUser(user) });
});

// Editar perfil (nome só pode mudar uma vez)
authRouter.put("/api/auth/me", requireAuth, (req: AuthRequest, res) => {
  const { username, email, foto_url } = req.body ?? {};
  const cur = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user!.id) as any;
  let nameChanged = cur.username_changed;
  if (username && username !== cur.username) {
    if (cur.username_changed) return res.status(403).json({ error: "O nome de usuário só pode ser alterado uma vez." });
    nameChanged = 1;
  }
  db.prepare("UPDATE users SET username = COALESCE(?, username), email = COALESCE(?, email), foto_url = COALESCE(?, foto_url), username_changed = ? WHERE id = ?")
    .run(username ?? null, email ?? null, foto_url ?? null, nameChanged, req.user!.id);
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user!.id) as any;
  res.json({ token: tokenFor(user), user: publicUser(user) });
});

// Salvar residência (base da Comunidade). A contagem das 2 semanas zera só ao trocar de bairro.
authRouter.put("/api/auth/residencia", requireAuth, (req: AuthRequest, res) => {
  const { bairro, endereco, latitude, longitude } = req.body ?? {};
  if (!bairro) return res.status(400).json({ error: "Selecione o bairro da sua residência" });
  if (!BAIRROS_VR.some((b) => b.nome === bairro)) return res.status(400).json({ error: "Bairro fora de Volta Redonda" });
  const cur = db.prepare("SELECT bairro_residencia, residencia_data FROM users WHERE id=?").get(req.user!.id) as any;
  const data = (cur?.bairro_residencia === bairro && cur?.residencia_data) ? cur.residencia_data : nowStr();
  db.prepare("UPDATE users SET bairro_residencia=?, endereco_residencia=?, residencia_lat=?, residencia_lng=?, residencia_data=? WHERE id=?")
    .run(bairro, endereco ?? null, latitude ?? null, longitude ?? null, data, req.user!.id);
  const user = db.prepare("SELECT * FROM users WHERE id=?").get(req.user!.id) as any;
  res.json({ token: tokenFor(user), user: publicUser(user) });
});
