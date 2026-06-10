import bcrypt from "bcryptjs";
import { get, run, BAIRROS_VR } from "./db.js";

// Mapeia categoria -> secretaria responsável (usado no histórico oficial)
export const SECRETARIA: Record<string, string> = {
  buraco: "Secretaria de Obras",
  lixo: "Secretaria de Limpeza",
  lampada: "Secretaria de Iluminação Pública",
  esgoto: "Secretaria de Saneamento",
  calcada: "Secretaria de Infraestrutura",
  outros: "Secretaria de Serviços Urbanos",
};

export async function seedIfEmpty() {
  const count = (await get("SELECT COUNT(*) AS n FROM users")) as { n: number };
  if (count.n > 0) return;

  const hash = bcrypt.hashSync("12345678", 10);

  const insUser = (username: string, email: string, phone: string | null, role: string) =>
    run("INSERT INTO users (username, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)", username, email, phone, hash, role)
      .then((r) => r.lastId as number);

  const adminId = await insUser("Prefeitura", "admin@alocidade.gov.br", "(24) 0000-0000", "admin");
  // A Prefeitura é o Super Admin: único que altera cargos críticos e exclui definitivamente.
  await run("UPDATE users SET is_super = 1 WHERE id = ?", adminId);
  const miguelId = await insUser("Miguel Futebol", "miguelfutebol@gmail.com", "(24) 99999-1111", "cidadao");
  const anaId = await insUser("Ana Souza", "ana.souza@gmail.com", "(24) 98888-2222", "cidadao");

  // Secretarias — cada uma só atualiza problemas do seu setor (categoria)
  const insStaff = (username: string, email: string, setor: string) =>
    run("INSERT INTO users (username, email, password_hash, role, setor) VALUES (?, ?, ?, 'secretaria', ?)", username, email, hash, setor);
  await insStaff("Secretaria de Obras", "obras@alocidade.gov.br", "buraco");
  await insStaff("Secretaria de Saneamento", "saneamento@alocidade.gov.br", "esgoto");
  await insStaff("Iluminação Pública", "iluminacao@alocidade.gov.br", "lampada");

  type Seed = {
    titulo: string; descricao: string; categoria: string; status: string; prioridade: string;
    endereco: string; bairro: string; lat: number; lng: number; email: string; user: number; data: string;
    confirms: number; updates?: { status: string; desc: string; data: string }[];
  };

  const seeds: Seed[] = [
    {
      titulo: "Buraco enorme no meio da rua", descricao: "Buraco de grande dimensão na via principal, risco de acidente.",
      categoria: "buraco", status: "resolvido", prioridade: "media",
      endereco: "Rua Osvaldo Dixon, 55", bairro: "Centro", lat: -22.523, lng: -44.104,
      email: "miguelfutebol@gmail.com", user: miguelId, data: "2026-04-02 18:55", confirms: 33,
      updates: [
        { status: "analise", desc: "Equipe técnica realizou vistoria no local.", data: "2026-04-03 09:30" },
        { status: "andamento", desc: "Serviço de tapa-buraco agendado e iniciado.", data: "2026-04-05 11:35" },
        { status: "resolvido", desc: "Buraco fechado com sucesso. Via liberada.", data: "2026-04-08 10:00" },
      ],
    },
    {
      titulo: "2 postes sem luz", descricao: "Luz queimada deixando a rua escura à noite, sensação de insegurança.",
      categoria: "lampada", status: "analise", prioridade: "alta",
      endereco: "Rua Raul Bigode, 120", bairro: "Vila Nova", lat: -22.518, lng: -44.110,
      email: "ana.souza@gmail.com", user: anaId, data: "2026-04-07 20:10", confirms: 67,
      updates: [{ status: "analise", desc: "Solicitação encaminhada para a equipe de iluminação.", data: "2026-04-08 08:00" }],
    },
    {
      titulo: "Esgoto transbordando", descricao: "Esgoto a céu aberto com mau cheiro forte, situação insustentável para moradores.",
      categoria: "esgoto", status: "andamento", prioridade: "baixa",
      endereco: "Rua Miguel Flamengo, 33", bairro: "Vila Santa Cecília", lat: -22.520, lng: -44.098,
      email: "miguelfutebol@gmail.com", user: miguelId, data: "2026-04-01 22:52", confirms: 21,
      updates: [
        { status: "analise", desc: "Equipe técnica do SAAE acionada e realizou vistoria.", data: "2026-03-05 09:30" },
        { status: "andamento", desc: "Agentes de saneamento no local, vazamento sendo resolvido.", data: "2026-03-30 11:35" },
      ],
    },
    {
      titulo: "Lixo Acumulado na rua", descricao: "Muito lixo acumulado na calçada, atraindo insetos e ratos.",
      categoria: "lixo", status: "reportado", prioridade: "urgente",
      endereco: "Av. Amaral Peixoto, 1200", bairro: "Aterrado", lat: -22.524, lng: -44.102,
      email: "ana.souza@gmail.com", user: anaId, data: "2026-04-09 14:20", confirms: 16,
    },
    {
      titulo: "Poste sem luz na esquina", descricao: "Poste apagado há mais de uma semana, deixando a rua escura à noite.",
      categoria: "lampada", status: "resolvido", prioridade: "media",
      endereco: "Rua das Acácias, 88", bairro: "Centro", lat: -22.521, lng: -44.106,
      email: "miguelfutebol@gmail.com", user: miguelId, data: "2026-04-02 00:19", confirms: 5,
      updates: [{ status: "resolvido", desc: "Poste substituído e iluminação restabelecida na esquina.", data: "2026-04-02 20:35" }],
    },
    {
      titulo: "Buraco profundo na pista", descricao: "Buraco de grande dimensão na via principal, risco de acidente.",
      categoria: "buraco", status: "reportado", prioridade: "urgente",
      endereco: "Av. Brasil, 450", bairro: "Centro", lat: -22.519, lng: -44.101,
      email: "miguelfutebol@gmail.com", user: miguelId, data: "2026-03-30 18:55", confirms: 1,
    },
    {
      titulo: "Lixo acumulado em frente ao parque", descricao: "Lixo de grande dimensão na via principal, risco de acidente.",
      categoria: "lixo", status: "resolvido", prioridade: "media",
      endereco: "Av. das Árvores, 300", bairro: "Jardim", lat: -22.517, lng: -44.108,
      email: "miguelfutebol@gmail.com", user: miguelId, data: "2026-03-30 18:55", confirms: 15,
      updates: [{ status: "resolvido", desc: "Lixo removido pela equipe de limpeza.", data: "2026-03-27 11:00" }],
    },
    {
      titulo: "Calçada danificada na Rua das Flores", descricao: "Calçada com buracos e pedras soltas, oferecendo risco de queda para pedestres.",
      categoria: "calcada", status: "reportado", prioridade: "media",
      endereco: "Rua das Flores, 320", bairro: "Centro", lat: -22.522, lng: -44.103,
      email: "miguelfutebol@gmail.com", user: miguelId, data: "2026-04-02 01:26", confirms: 3,
    },
    {
      titulo: "Calçada quebrada em frente ao hospital", descricao: "Calçada destruída dificultando acessibilidade próximo ao hospital.",
      categoria: "calcada", status: "analise", prioridade: "alta",
      endereco: "Rua do Hospital, 500", bairro: "Sessenta", lat: -22.526, lng: -44.099,
      email: "ana.souza@gmail.com", user: anaId, data: "2026-03-30 10:00", confirms: 20,
    },
    {
      titulo: "Esgoto transbordando na rua", descricao: "Esgoto a céu aberto com mau cheiro forte, situação insustentável para moradores.",
      categoria: "esgoto", status: "resolvido", prioridade: "urgente",
      endereco: "Rua Minas Gerais, 890", bairro: "Vila Santa Cecília", lat: -22.515, lng: -44.107,
      email: "miguelfutebol@gmail.com", user: miguelId, data: "2026-03-03 22:52", confirms: 11,
      updates: [
        { status: "analise", desc: "Equipe técnica do SAAE realizou vistoria. Identificada ruptura na tubulação principal.", data: "2026-03-05 09:30" },
        { status: "andamento", desc: "Agentes de saneamento no local, vazamento já sendo resolvido.", data: "2026-03-30 11:35" },
        { status: "resolvido", desc: "Problema solucionado. Tubulação reparada com sucesso e esgoto contido.", data: "2026-04-02 10:00" },
      ],
    },
    {
      titulo: "Bueiro entupido causando alagamento", descricao: "Bueiro entupido provoca alagamento a cada chuva.",
      categoria: "esgoto", status: "reportado", prioridade: "urgente",
      endereco: "Rua da Várzea, 33", bairro: "Roma", lat: -22.527, lng: -44.095,
      email: "ana.souza@gmail.com", user: anaId, data: "2026-03-30 12:00", confirms: 11,
    },
    {
      titulo: "Lâmpada piscando no poste", descricao: "Poste com lâmpada piscando intermitentemente há dias.",
      categoria: "lampada", status: "analise", prioridade: "alta",
      endereco: "Rua das Palmeiras, 55", bairro: "Centro", lat: -22.520, lng: -44.100,
      email: "ana.souza@gmail.com", user: anaId, data: "2026-03-30 09:00", confirms: 2,
    },
  ];

  for (const s of seeds) {
    const pid = (await run(
      `INSERT INTO problems
        (titulo, descricao, categoria, status, prioridade, endereco, bairro, latitude, longitude, email_relator, usuario_id, data_criacao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      s.titulo, s.descricao, s.categoria, s.status, s.prioridade, s.endereco, s.bairro,
      s.lat, s.lng, s.email, s.user, s.data,
    )).lastId as number;

    // entrada inicial "Reportado" sempre presente
    const insUpdate = (status: string, desc: string, data: string) =>
      run("INSERT INTO problem_updates (problema_id, status_novo, descricao_acao, secretaria_responsavel, data_hora) VALUES (?, ?, ?, ?, ?)",
        pid, status, desc, SECRETARIA[s.categoria], data);
    await insUpdate("reportado", "Problema reportado por um cidadão.", s.data);
    for (const u of s.updates ?? []) await insUpdate(u.status, u.desc, u.data);

    // confirmações sintéticas — distribui entre os usuários existentes
    const userPool = [miguelId, anaId, adminId];
    for (let i = 0; i < s.confirms; i++) {
      // cria usuários fantasma rotativos para bater a contagem
      let uid: number;
      if (i < userPool.length) uid = userPool[i];
      else uid = await insUser(`Morador ${pid}-${i}`, `morador${pid}_${i}@cidade.local`, null, "cidadao");
      await run("INSERT INTO problem_confirmations (problema_id, usuario_id, data_hora) VALUES (?, ?, ?) ON CONFLICT DO NOTHING", pid, uid, s.data);
    }
  }

  // ============================================================
  //  Residência dos usuários (preenchida há ~5 semanas → passa na regra das 2 semanas)
  // ============================================================
  const setResid = (bairro: string, end: string, lat: number | null, lng: number | null, data: string, uid: number) =>
    run("UPDATE users SET bairro_residencia=?, endereco_residencia=?, residencia_lat=?, residencia_lng=?, residencia_data=? WHERE id=?",
      bairro, end, lat, lng, data, uid);
  await setResid("Centro", "Rua 33, 100 — Centro", -22.5232, -44.1041, "2026-05-01 10:00", miguelId);
  await setResid("Vila Santa Cecília", "Rua Trinta e Um, 250", -22.5155, -44.1015, "2026-05-03 10:00", anaId);

  // ============================================================
  //  COMUNIDADE — grupo geral da cidade + um grupo por bairro com problemas
  // ============================================================
  const insGroup = (nome: string, tipo: string, bairro: string | null, descricao: string) =>
    run("INSERT INTO community_groups (nome, tipo, bairro, descricao) VALUES (?, ?, ?, ?)", nome, tipo, bairro, descricao)
      .then((r) => r.lastId as number);
  const insMember = (gid: number, uid: number, papel: string, data: string) =>
    run("INSERT INTO group_members (group_id, usuario_id, papel, data_entrada) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING", gid, uid, papel, data);
  const insPost = (gid: number, uid: number, conteudo: string, data: string) =>
    run("INSERT INTO community_posts (group_id, usuario_id, conteudo, data_hora) VALUES (?, ?, ?, ?)", gid, uid, conteudo, data)
      .then((r) => r.lastId as number);

  const cityGid = await insGroup("Volta Redonda — Cidade", "cidade", null,
    "Grupo geral de toda a cidade. Avisos, mobilização e assuntos que afetam Volta Redonda inteira.");

  // cria um grupo para cada bairro real de VR
  const bairroGid: Record<string, number> = {};
  for (const b of BAIRROS_VR) {
    bairroGid[b.nome] = await insGroup(`Bairro ${b.nome}`, "bairro", b.nome,
      `Comunidade dos moradores do bairro ${b.nome}. Combine mutirões, troque avisos e cobre melhorias.`);
  }

  // membros exemplares / adm
  await insMember(cityGid, adminId, "adm", "2026-05-01 10:00");
  await insMember(cityGid, miguelId, "exemplar", "2026-05-02 10:00");
  await insMember(cityGid, anaId, "membro", "2026-05-04 10:00");
  await insMember(bairroGid["Centro"], miguelId, "adm", "2026-05-02 10:00");
  await insMember(bairroGid["Vila Santa Cecília"], anaId, "adm", "2026-05-03 10:00");

  const welcomePost = await insPost(cityGid, adminId, "Bem-vindos ao grupo geral de Volta Redonda! Use este espaço para avisos que afetam toda a cidade. 🏙️", "2026-05-05 09:00");
  await insPost(cityGid, miguelId, "Pessoal, alguém sabe se a obra da Ponomarenko vai fechar a pista no fim de semana?", "2026-05-30 14:20");
  const mutiraoPost = await insPost(bairroGid["Centro"], miguelId, "Mutirão de limpeza na praça do Centro neste sábado às 9h. Tragam luvas! 🧤", "2026-06-01 08:00");

  // ============================================================
  //  15 MORADORES EXEMPLARES — diferentes regiões de Volta Redonda
  //  Cada um vira "exemplar" no grupo do seu bairro e membro da cidade.
  // ============================================================
  const insComment = (postId: number, uid: number, conteudo: string, data: string) =>
    run("INSERT INTO post_comments (post_id, usuario_id, conteudo, data_hora) VALUES (?,?,?,?)", postId, uid, conteudo, data);
  const exemplares: { nome: string; bairro: string; post?: string }[] = [
    { nome: "Carla Nogueira",   bairro: "Vila Santa Cecília", post: "Bom dia, vizinhos! Quem quiser organizar a feirinha de trocas do bairro, me chama. 🥬" },
    { nome: "Roberto Lima",     bairro: "Niterói",            post: "A iluminação da praça melhorou muito depois das cobranças aqui no grupo. Valeu, pessoal!" },
    { nome: "Fernanda Dias",    bairro: "Retiro",             post: "Atenção: trecho da rua principal em obras esta semana. Usem rota alternativa." },
    { nome: "Paulo Mendes",     bairro: "Jardim Amália" },
    { nome: "Juliana Castro",   bairro: "Conforto",           post: "Montei um grupo de caminhada no fim de tarde, todos são bem-vindos! 🚶‍♀️" },
    { nome: "Marcos Vieira",    bairro: "Açude" },
    { nome: "Patrícia Rocha",   bairro: "Voldac",             post: "Coleta seletiva passa às terças e quintas aqui. Vamos separar o lixo certinho. ♻️" },
    { nome: "Anderson Pinto",   bairro: "São Geraldo" },
    { nome: "Beatriz Alves",    bairro: "Jardim Belvedere",   post: "Alguém mais sentiu falta d'água hoje de manhã? Já abri chamado pra prefeitura." },
    { nome: "Rafael Gomes",     bairro: "Vila Mury" },
    { nome: "Sandra Faria",     bairro: "Belmonte",           post: "Reunião de moradores sobre segurança na quarta, 19h, na associação. Apareçam!" },
    { nome: "Thiago Barros",    bairro: "Eucaliptal" },
    { nome: "Camila Freitas",   bairro: "Siderlândia",        post: "Plantamos 12 mudas na pracinha neste fim de semana. Bora cuidar do nosso bairro! 🌳" },
    { nome: "Diego Martins",    bairro: "Vila Brasília" },
    { nome: "Larissa Pires",    bairro: "Jardim Normândia",   post: "Bazar beneficente neste domingo, renda vai para a creche do bairro. ❤️" },
  ];
  const exIds: number[] = [];
  for (let i = 0; i < exemplares.length; i++) {
    const ex = exemplares[i];
    const meta = BAIRROS_VR.find((b) => b.nome === ex.bairro);
    const email = ex.nome.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "") + "@moradorvr.com";
    const uid = await insUser(ex.nome, email, null, "cidadao");
    exIds.push(uid);
    await setResid(ex.bairro, `Rua ${i + 1}, ${100 + i} — ${ex.bairro}`, meta?.lat ?? null, meta?.lng ?? null, "2026-04-15 10:00", uid);
    await insMember(bairroGid[ex.bairro], uid, "exemplar", "2026-04-20 10:00");
    await insMember(cityGid, uid, "membro", "2026-04-22 10:00");
    if (ex.post) await insPost(bairroGid[ex.bairro], uid, ex.post, `2026-05-${String(10 + i).padStart(2, "0")} 09:30`);
  }

  // comentários de exemplo (mostram a aba de comentários ativa)
  await insComment(welcomePost, exIds[0], "Que iniciativa ótima! Contem comigo aqui na Vila Santa Cecília.", "2026-05-05 10:15");
  await insComment(welcomePost, exIds[6], "Show! Vamos manter a cidade organizada juntos. 👏", "2026-05-06 08:40");
  await insComment(mutiraoPost, anaId, "Vou levar minhas luvas extras pra emprestar!", "2026-06-01 12:00");
  await insComment(mutiraoPost, exIds[4], "Apareço com a galera da caminhada pra ajudar.", "2026-06-01 18:20");

  // ============================================================
  //  CASOS RESOLVIDOS — antes/depois com votação
  // ============================================================
  const insCase = (pid: number | null, uid: number, titulo: string, bairro: string, desc: string, por: string, conf: number, data: string) =>
    run(`INSERT INTO resolved_cases (problema_id, usuario_id, titulo, bairro, descricao, resolvido_por, confirmado_dono, data_hora)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, pid, uid, titulo, bairro, desc, por, conf, data).then((r) => r.lastId as number);
  const insVote = (cid: number, uid: number, bem: number) =>
    run("INSERT INTO case_votes (case_id, usuario_id, bem_feito) VALUES (?, ?, ?) ON CONFLICT DO NOTHING", cid, uid, bem);
  const c1 = await insCase(1, miguelId, "Buraco da Rua Osvaldo Dixon fechado", "Centro",
    "O buraco que estava há semanas foi finalmente tapado. Ficou bem nivelado com o asfalto.", "prefeitura", 1, "2026-04-09 10:00");
  const c2 = await insCase(null, anaId, "Moradores limparam o terreno baldio", "Vila Santa Cecília",
    "Nós mesmos organizamos um mutirão e limpamos o terreno que estava virando lixão.", "cidadao", 0, "2026-05-20 16:00");
  await insVote(c1, anaId, 1); await insVote(c1, adminId, 1);
  await insVote(c2, miguelId, 1); await insVote(c2, adminId, 0);

  // ============================================================
  //  SEGURANÇA — denúncias de insegurança (alimenta o rank de violência)
  // ============================================================
  const safeSeed: [number | null, string, string, string, string, number, number, number, string][] = [
    [anaId, "Aterrado", "assalto", "Assalto a pedestre perto do terminal à noite.", "alta", -22.5285, -44.1010, 0, "2026-05-28 21:00"],
    [null, "Aterrado", "iluminacao", "Várias ruas escuras, sensação de insegurança grande.", "media", -22.5290, -44.1005, 1, "2026-06-01 20:00"],
    [miguelId, "Centro", "furto", "Furto de celular na praça central.", "media", -22.5232, -44.1041, 0, "2026-05-15 18:30"],
    [null, "Retiro", "trafico", "Movimentação suspeita de tráfico na esquina.", "alta", -22.5400, -44.1200, 1, "2026-05-22 23:00"],
    [anaId, "Conforto", "vandalismo", "Pichação e quebra de orelhão na praça.", "baixa", -22.5470, -44.0760, 0, "2026-05-10 14:00"],
    [null, "Aterrado", "assalto", "Tentativa de assalto a mão armada perto do comércio.", "alta", -22.5288, -44.1012, 1, "2026-06-03 19:30"],
  ];
  for (const s of safeSeed) {
    await run(`INSERT INTO safety_reports (usuario_id, bairro, tipo, descricao, gravidade, latitude, longitude, anonimo, data_hora)
      VALUES (?,?,?,?,?,?,?,?,?)`, ...s);
  }

  // ============================================================
  //  MODERAÇÃO + SUPORTE (exemplos)
  // ============================================================
  for (const w of ["idiota", "palavrão", "spam"]) {
    await run("INSERT INTO banned_words (palavra, criado_por) VALUES (?, ?) ON CONFLICT DO NOTHING", w, adminId);
  }

  await run("INSERT INTO support_tickets (usuario_id, tipo, assunto, mensagem) VALUES (?, 'sugestao', ?, ?)",
    anaId, "Filtro por data", "Seria ótimo poder filtrar os problemas por período.");

  // ============================================================
  //  NOTIFICAÇÕES de exemplo (para a aba não nascer vazia)
  // ============================================================
  const insNotif = (uid: number, pid: number, titulo: string, msg: string, lida: number, data: string) =>
    run("INSERT INTO notifications (usuario_id, problema_id, titulo, mensagem, lida, data_hora) VALUES (?,?,?,?,?,?)", uid, pid, titulo, msg, lida, data);
  await insNotif(miguelId, 1, "Seu problema foi resolvido", '"Buraco enorme no meio da rua" agora está: resolvido', 0, "2026-04-08 10:05");
  await insNotif(miguelId, 3, "Atualização no seu problema", '"Esgoto transbordando" agora está: andamento', 1, "2026-03-30 11:40");
  await insNotif(anaId, 2, "Atualização no seu problema", '"2 postes sem luz" agora está: analise', 0, "2026-04-08 08:05");

  // ============================================================
  //  MENSAGENS DIRETAS (DM) — conversas de exemplo entre usuários
  // ============================================================
  const insDM = (de: number, para: number, conteudo: string, lida: number, data: string) =>
    run("INSERT INTO direct_messages (remetente_id, destinatario_id, conteudo, lida, data_hora) VALUES (?, ?, ?, ?, ?)", de, para, conteudo, lida, data);
  // Conversa Miguel <-> Ana
  await insDM(miguelId, anaId, "Oi Ana! Você viu que o buraco da Osvaldo Dixon foi resolvido?", 1, "2026-06-02 09:10");
  await insDM(anaId, miguelId, "Vi sim! Finalmente. Confirmei a denúncia pra ajudar 👍", 1, "2026-06-02 09:14");
  await insDM(miguelId, anaId, "Show. Vamos cobrar a iluminação da Raul Bigode agora.", 0, "2026-06-02 09:20");
  // Conversa Prefeitura (admin) -> Ana
  await insDM(adminId, anaId, "Olá Ana, obrigado pelas denúncias. Estamos acompanhando o caso dos postes.", 0, "2026-06-03 14:00");
  // Conversa Miguel <-> Prefeitura
  await insDM(miguelId, adminId, "Bom dia! Como faço para acompanhar o agendamento do tapa-buraco?", 1, "2026-06-01 08:30");
  await insDM(adminId, miguelId, "Bom dia! Assim que a equipe agendar, você recebe uma notificação aqui no app.", 0, "2026-06-01 08:45");

  console.log("✓ Banco populado com dados de exemplo (login: miguelfutebol@gmail.com / senha: 12345678)");
}
