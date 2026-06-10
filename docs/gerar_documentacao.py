# -*- coding: utf-8 -*-
"""Gera a documentação técnica do Alô Cidade em PDF (reportlab/Platypus)."""
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, HRFlowable
)

AZUL = colors.HexColor("#1f6feb")
ESCURO = colors.HexColor("#0d1b2a")
CINZA = colors.HexColor("#5b6b7b")
CLARO = colors.HexColor("#eef3f9")

styles = getSampleStyleSheet()
styles.add(ParagraphStyle("Capa", parent=styles["Title"], fontSize=30, textColor=ESCURO, leading=34, spaceAfter=6))
styles.add(ParagraphStyle("SubCapa", parent=styles["Normal"], fontSize=13, textColor=CINZA, alignment=TA_CENTER, spaceAfter=4))
styles.add(ParagraphStyle("H1c", parent=styles["Heading1"], fontSize=17, textColor=AZUL, spaceBefore=10, spaceAfter=6))
styles.add(ParagraphStyle("H2c", parent=styles["Heading2"], fontSize=13, textColor=ESCURO, spaceBefore=8, spaceAfter=4))
styles.add(ParagraphStyle("Corpo", parent=styles["Normal"], fontSize=10.5, leading=15, alignment=TA_JUSTIFY, spaceAfter=6))
styles.add(ParagraphStyle("BulletC", parent=styles["Normal"], fontSize=10.5, leading=14, leftIndent=12, spaceAfter=2))
styles.add(ParagraphStyle("Cell", parent=styles["Normal"], fontSize=9, leading=12))
styles.add(ParagraphStyle("CellH", parent=styles["Normal"], fontSize=9, leading=12, textColor=colors.white, fontName="Helvetica-Bold"))
styles.add(ParagraphStyle("CodeC", parent=styles["Normal"], fontSize=8.5, leading=12, fontName="Courier", backColor=CLARO, borderPadding=6, spaceAfter=6))

story = []

def P(t, s="Corpo"): story.append(Paragraph(t, styles[s]))
def H1(t): story.append(Paragraph(t, styles["H1c"]))
def H2(t): story.append(Paragraph(t, styles["H2c"]))
def SP(h=6): story.append(Spacer(1, h))
def bullets(items):
    for it in items: story.append(Paragraph("&bull; " + it, styles["BulletC"]))
    SP(4)

def tabela(header, rows, widths=None):
    if widths is None:
        total = 17.0 * cm
        widths = [total / len(header)] * len(header)
    data = [[Paragraph(c, styles["CellH"]) for c in header]]
    for r in rows:
        data.append([Paragraph(c, styles["Cell"]) for c in r])
    t = Table(data, colWidths=widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), AZUL),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, CLARO]),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#c7d2e0")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(t); SP(8)

# ---------------- CAPA ----------------
SP(120)
P("Alô Cidade", "Capa")
P("Documentação Técnica do Projeto", "SubCapa")
P("Plataforma mobile-first de engajamento cívico — Volta Redonda (RJ)", "SubCapa")
SP(10)
story.append(HRFlowable(width="40%", thickness=1.5, color=AZUL, spaceAfter=10))
P("Desenvolvimento, Banco de Dados, Tecnologias e Explicação do Código", "SubCapa")
P("Versão 2.0 — junho de 2026", "SubCapa")
story.append(PageBreak())

# ---------------- 1. VISÃO GERAL ----------------
H1("1. Visão Geral")
P("O <b>Alô Cidade</b> é uma plataforma de participação cidadã onde moradores reportam e "
  "acompanham problemas urbanos (buracos, iluminação, lixo, calçadas, esgoto) e a prefeitura "
  "atualiza o status com um histórico oficial. Inclui ainda comunidade por bairro, denúncias de "
  "segurança, casos resolvidos, mensagens diretas, mapa em tempo real e portal de transparência.")
P("Tecnicamente é uma <b>aplicação web</b> (SPA em TypeScript) servida por um <b>backend Express</b> "
  "com banco <b>SQLite</b>, podendo ser empacotada como <b>app Android</b> via Capacitor. A filosofia "
  "do projeto é ser <b>leve, organizado e seguro</b>, sem frameworks pesados nem dependências "
  "desnecessárias.")

H2("Princípios de projeto")
bullets([
    "Leveza: roda bem até em dispositivos de entrada (bundle pequeno, sem framework de UI).",
    "Segurança: senhas com hash, sessão por token, hierarquia de cargos e auditoria.",
    "Organização: uma responsabilidade por arquivo (uma rota = um assunto, uma aba = um arquivo).",
    "Escalabilidade: camadas bem separadas, fáceis de manter e estender.",
])

# ---------------- 2. TECNOLOGIAS ----------------
H1("2. Tecnologias Utilizadas")
tabela(["Camada", "Tecnologia", "Para que serve"], [
    ["Linguagem", "TypeScript", "Tipagem estática no cliente e no servidor."],
    ["Frontend", "SPA própria + esbuild", "Interface sem framework; empacotada em um único app.js."],
    ["Mapa", "Leaflet", "Mapa interativo com pinos por categoria."],
    ["Backend", "Node.js + Express", "API REST e servidor de arquivos estáticos."],
    ["Execução TS", "tsx", "Roda TypeScript no servidor sem etapa de compilação."],
    ["Banco de dados", "SQLite (node:sqlite)", "Banco nativo do Node, sem instalar nada externo."],
    ["Autenticação", "JWT", "Sessão sem estado, validada no backend."],
    ["Senhas", "bcrypt (bcryptjs)", "Hash com salt das senhas dos usuários."],
    ["Tempo real", "SSE (Server-Sent Events)", "Atualiza o mapa/listas ao vivo, sem recarregar."],
    ["Mobile", "Capacitor", "Empacota a web app como aplicativo Android."],
])
P("A escolha por SQLite nativo e JWT+bcrypt mantém o sistema leve e autossuficiente: não há "
  "serviços externos obrigatórios, e o banco é um único arquivo (<font face='Courier'>alocidade.db</font>).")

# ---------------- 3. ARQUITETURA ----------------
H1("3. Arquitetura")
P("A aplicação segue uma arquitetura cliente-servidor simples, em três camadas:")
bullets([
    "<b>Cliente (client/)</b>: SPA em TypeScript. Renderiza as telas, chama a API e mantém o estado "
    "local (token e usuário no localStorage).",
    "<b>Servidor (server/)</b>: Express expõe a API REST, valida permissões (JWT), aplica as regras "
    "de negócio e fala com o banco.",
    "<b>Banco (SQLite)</b>: persiste usuários, problemas, comunidade, segurança, auditoria, etc.",
])
P("<b>Fluxo típico:</b> o usuário interage com uma aba &rarr; o cliente chama um endpoint "
  "<font face='Courier'>/api/...</font> com o token &rarr; um middleware valida a sessão e o cargo "
  "&rarr; a rota executa a consulta no SQLite &rarr; a resposta volta em JSON &rarr; a aba é "
  "redesenhada. Eventos relevantes (novo problema, mudança de status) são transmitidos por SSE "
  "para todos os clientes conectados.")

H2("Estrutura de pastas")
story.append(Paragraph(
    "server/<br/>"
    "&nbsp;&nbsp;index.ts &nbsp;&nbsp;&nbsp;&nbsp;monta o Express e registra as rotas<br/>"
    "&nbsp;&nbsp;db.ts &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;conexao + schema SQL (tabelas documentadas)<br/>"
    "&nbsp;&nbsp;seed.ts &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;dados de exemplo na 1a inicializacao<br/>"
    "&nbsp;&nbsp;auth.ts &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;JWT + middlewares (requireAuth/Admin/SuperAdmin/Staff)<br/>"
    "&nbsp;&nbsp;lib/ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;helpers, audit, security, sse, moderacao<br/>"
    "&nbsp;&nbsp;routes/ &nbsp;&nbsp;&nbsp;&nbsp;uma rota por assunto (auth, problems, admin, safety...)<br/>"
    "client/<br/>"
    "&nbsp;&nbsp;core.ts &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;estado, API, mapas, icones, modais, menu<br/>"
    "&nbsp;&nbsp;router.ts &nbsp;&nbsp;&nbsp;qual aba renderizar<br/>"
    "&nbsp;&nbsp;views/ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;uma aba por arquivo<br/>"
    "public/ &nbsp;&nbsp;&nbsp;&nbsp;index.html, styles.css e app.js (gerado pelo build)",
    styles["CodeC"]))

story.append(PageBreak())

# ---------------- 4. BANCO DE DADOS ----------------
H1("4. Banco de Dados")
P("O banco é um arquivo SQLite criado e populado automaticamente no primeiro start. Usa "
  "<font face='Courier'>PRAGMA foreign_keys = ON</font> (integridade referencial) e "
  "<font face='Courier'>journal_mode = WAL</font> (melhor concorrência de leitura/escrita). "
  "Abaixo, as principais tabelas e seus propósitos.")
tabela(["Tabela", "Propósito", "Campos-chave"], [
    ["users", "Cidadãos e equipe da prefeitura.", "role, is_super, setor, password_hash, bairro_residencia"],
    ["problems", "Problemas urbanos reportados.", "categoria, status, prioridade, bairro, usuario_id, deleted_at"],
    ["problem_updates", "Histórico oficial de cada problema.", "problema_id, status_novo, secretaria_responsavel"],
    ["problem_confirmations", "Confirmações (upvote) únicas por usuário.", "problema_id, usuario_id (UNIQUE)"],
    ["notifications", "Avisos para o usuário.", "usuario_id, problema_id, lida"],
    ["community_groups", "Grupos da cidade e por bairro.", "tipo (cidade|bairro), bairro"],
    ["group_members", "Vínculo usuário-grupo e papel.", "group_id, usuario_id, papel (membro|exemplar|adm)"],
    ["group_join_requests", "Pedidos para entrar em grupo de bairro.", "group_id, usuario_id, status (pendente|aprovado|recusado)"],
    ["community_posts / post_likes / post_comments", "Mural da comunidade.", "group_id, usuario_id, conteudo"],
    ["resolved_cases / case_votes", "Casos resolvidos (antes/depois) e votação.", "problema_id, foto_antes, foto_depois"],
    ["safety_reports", "Denúncias de insegurança por bairro.", "bairro, tipo, gravidade, anonimo, deleted_at"],
    ["direct_messages", "Mensagens diretas (DM) 1-a-1.", "remetente_id, destinatario_id, lida"],
    ["banned_words", "Palavras bloqueadas (moderação).", "palavra (UNIQUE)"],
    ["support_tickets", "Caixa de ajuda/sugestão/suporte.", "tipo, status, resposta"],
    ["audit_logs", "Trilha de auditoria de ações sensíveis.", "usuario_id, acao, entidade, ip, data_hora"],
    ["login_attempts", "Tentativas de login (anti-força-bruta).", "email, ip, sucesso, data_hora"],
    ["error_logs", "Falhas do servidor/app (diagnóstico).", "origem, mensagem, stack, resolvido"],
], [4.6 * cm, 6.2 * cm, 6.2 * cm])

H2("Relacionamentos principais")
bullets([
    "Um <b>usuário</b> cria muitos <b>problemas</b>; cada problema tem muitos <b>updates</b> e "
    "<b>confirmações</b> (1 por usuário).",
    "Um <b>grupo</b> tem muitos <b>membros</b>, <b>posts</b> e <b>solicitações</b> de entrada; "
    "posts têm curtidas e comentários.",
    "Exclusões em cascata (<font face='Courier'>ON DELETE CASCADE</font>) limpam tabelas-filhas; "
    "registros importantes usam <b>Soft Delete</b> (coluna <font face='Courier'>deleted_at</font>).",
])

H2("Índices")
P("Índices são criados apenas onde ajudam de fato as consultas mais frequentes: categoria/status/"
  "bairro em <font face='Courier'>problems</font>, chaves estrangeiras de updates/confirmações/posts/"
  "membros, par de DM, data da auditoria e e-mail das tentativas de login.")

story.append(PageBreak())

# ---------------- 5. SEGURANÇA E AUDITORIA ----------------
H1("5. Segurança e Auditoria")
H2("Autenticação e sessão")
bullets([
    "Senhas nunca são guardadas em texto puro: usam <b>hash bcrypt</b> com salt.",
    "Login devolve um <b>JWT</b> assinado; o cargo (role) e o setor viajam no token e são "
    "<b>validados no backend</b> a cada requisição (não dá para burlar pelo front).",
])
H2("Hierarquia de cargos")
P("A escala de poder é: <b>cidadão &lt; secretaria &lt; admin &lt; Super Admin</b>. "
  "O Super Admin é marcado pela flag <font face='Courier'>is_super</font> na tabela de usuários "
  "(o cargo continua 'admin', evitando quebrar a interface).")
bullets([
    "Cargos críticos (promover/rebaixar admin) só podem ser alterados pelo <b>Super Admin</b>.",
    "Admins comuns gerenciam apenas cidadão &harr; secretaria.",
    "A exclusão definitiva de itens da lixeira é exclusiva do <b>Super Admin</b>.",
    "Sempre há ao menos um administrador (não é possível remover o último).",
])
H2("Proteção contra ataques")
bullets([
    "<b>Força bruta:</b> após 5 falhas de login na mesma conta em 15 minutos, a conta é bloqueada "
    "temporariamente (HTTP 429). O bloqueio é por conta (não por IP), para não atingir cidadãos "
    "atrás de um mesmo Wi-Fi/operadora.",
    "<b>SQL Injection:</b> todas as consultas usam <b>prepared statements</b> com parâmetros.",
    "<b>Entradas:</b> validação de e-mail, tamanho mínimo de senha, categorias/status permitidos e "
    "filtro de palavras banidas em textos públicos.",
])
H2("Soft Delete e Lixeira")
P("Problemas e denúncias excluídos não somem do banco: ganham uma data em "
  "<font face='Courier'>deleted_at</font> e vão para a <b>Lixeira</b> (Moderação). De lá podem ser "
  "<b>restaurados</b> ou removidos em definitivo pelo Super Admin. Todas as listagens e estatísticas "
  "ignoram itens excluídos.")
H2("Auditoria")
P("A tabela <font face='Courier'>audit_logs</font> registra, com usuário, IP e data: login, logout, "
  "criação, edição, exclusão, restauração, troca de cargo e <b>acessos negados</b>. O painel "
  "Moderação &rarr; Auditoria exibe esse histórico.")

story.append(PageBreak())

# ---------------- 6. FUNCIONALIDADES ----------------
H1("6. Funcionalidades Principais")
tabela(["Área", "O que faz"], [
    ["Dashboard", "Métricas da cidade, problemas por categoria e ranking de bairros."],
    ["Problemas", "Lista com busca, filtros (categoria, status, prioridade, ordenação) e limpar filtros."],
    ["Reportar", "Assistente em etapas: categoria/dados &rarr; mapa &rarr; foto."],
    ["Mapa", "Leaflet com pinos por categoria e atualização em tempo real (SSE)."],
    ["Comunidade", "Grupo da cidade + grupos por bairro; mural, curtidas e comentários."],
    ["Bairros (acesso)", "Mostra bairros disponíveis; ocultos sob demanda; 'Pedir para entrar' com aprovação por ADM."],
    ["Mensagens", "Conversa direta (DM) 1-a-1 com vizinhos e prefeitura."],
    ["Segurança", "Denúncias de insegurança e índice de violência por bairro."],
    ["Casos Resolvidos", "Antes/depois com votação da comunidade."],
    ["Transparência", "Dados públicos consolidados por secretaria e bairro."],
    ["Prefeitura", "Fila de atendimento do setor; atualizar status e histórico."],
    ["Moderação", "Posts, usuários/cargos, Lixeira, Auditoria, palavras banidas, chamados, erros."],
], [4.6 * cm, 12.4 * cm])

# ---------------- 7. EXPLICAÇÃO DO CÓDIGO ----------------
H1("7. Explicação do Código")
H2("Servidor")
bullets([
    "<b>index.ts</b> inicializa o schema e o seed, configura o Express (CORS, JSON), registra todos "
    "os routers e um tratador global de erros que grava a falha e responde sem derrubar o app.",
    "<b>db.ts</b> abre o SQLite, define todas as tabelas e índices, e roda migrações idempotentes "
    "(<font face='Courier'>ALTER TABLE ... ADD COLUMN</font>) para bancos já existentes.",
    "<b>auth.ts</b> assina/verifica o JWT e expõe os middlewares de permissão: requireAuth, "
    "optionalAuth, requireAdmin, requireSuperAdmin, requireStaff.",
    "<b>lib/helpers.ts</b> centraliza utilitários reaproveitados (montar usuário público, gerar token, "
    "metadados de problema, datas).",
    "<b>lib/audit.ts</b> e <b>lib/security.ts</b> concentram auditoria e proteção de login.",
    "<b>routes/*.routes.ts</b> &mdash; cada arquivo cuida de um assunto: valida a entrada, aplica a "
    "regra de negócio, consulta o banco e devolve JSON.",
])
H2("Cliente")
bullets([
    "<b>core.ts</b> é a fundação: estado global, função <font face='Courier'>api()</font> (anexa o "
    "token automaticamente), ícones SVG, modais, o menu lateral organizado por categorias e "
    "componentes reutilizados (cartão de problema, painel da equipe).",
    "<b>router.ts</b> decide qual <font face='Courier'>view</font> renderizar a partir de "
    "<font face='Courier'>state.view</font>; <b>nav.ts</b> é uma ponte para redesenhar a tela.",
    "<b>views/*.ts</b> &mdash; cada aba é um arquivo isolado, o que mantém o código pequeno e fácil de "
    "achar.",
])
H2("Padrões adotados")
bullets([
    "Uma responsabilidade por arquivo; nomes claros em português no domínio.",
    "Consultas parametrizadas e centralização de regras repetidas em utilitários.",
    "Tipagem TypeScript no cliente e no servidor (verificável com <font face='Courier'>npm run "
    "typecheck</font>).",
])

# ---------------- 8. COMO EXECUTAR ----------------
H1("8. Como Executar")
story.append(Paragraph(
    "# Pré-requisito: Node.js 22.5+ (recomendado 24+)<br/>"
    "npm install &nbsp;&nbsp;# 1a vez: instala dependencias<br/>"
    "npm start &nbsp;&nbsp;&nbsp;&nbsp;# compila o front e sobe o servidor<br/>"
    "# abra http://localhost:3000<br/><br/>"
    "# Acesso por outro aparelho na mesma rede:<br/>"
    "# http://SEU_IP:3000  (descubra com 'ipconfig')<br/><br/>"
    "# Android Studio:<br/>"
    "npm run android:add &nbsp;&nbsp;# 1a vez: cria a pasta android/<br/>"
    "npm run android:open &nbsp;# build + sync + abre o Android Studio",
    styles["CodeC"]))
P("<b>Login Super Admin de teste:</b> admin@alocidade.gov.br / 12345678. Para zerar o banco, apague "
  "o arquivo <font face='Courier'>alocidade.db*</font> e reinicie.")

# ---------------- 9. HISTÓRICO ----------------
H1("9. Histórico de Desenvolvimento (Refatoração v2.0)")
bullets([
    "Hierarquia de cargos com Super Admin (flag is_super) e proteção de cargos críticos.",
    "Auditoria completa (audit_logs) e proteção anti-força-bruta (login_attempts).",
    "Soft Delete com Lixeira (restaurar / excluir definitivo).",
    "Menu lateral reorganizado por categorias; botão 'Limpar filtros' em Problemas.",
    "Remoção do bloco de clima/saudação do Dashboard.",
    "Bairros: exibição apenas dos disponíveis, opção de mostrar ocultos e fluxo 'Pedir para entrar' "
    "com aprovação por ADM do grupo.",
    "README reescrito de forma objetiva e profissional.",
])
SP(10)
story.append(HRFlowable(width="100%", thickness=0.6, color=CINZA, spaceAfter=6))
P("Documento gerado automaticamente a partir do código-fonte do projeto Alô Cidade.", "SubCapa")


def rodape(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(CINZA)
    canvas.drawString(2 * cm, 1.2 * cm, "Alô Cidade — Documentação Técnica")
    canvas.drawRightString(A4[0] - 2 * cm, 1.2 * cm, "Página %d" % doc.page)
    canvas.restoreState()


doc = SimpleDocTemplate(
    "docs/Documentacao_Alo_Cidade.pdf", pagesize=A4,
    leftMargin=2 * cm, rightMargin=2 * cm, topMargin=2 * cm, bottomMargin=2 * cm,
    title="Alô Cidade — Documentação Técnica", author="Projeto Alô Cidade",
)
doc.build(story, onFirstPage=rodape, onLaterPages=rodape)
print("PDF gerado: docs/Documentacao_Alo_Cidade.pdf")
