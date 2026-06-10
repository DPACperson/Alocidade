# 👥 Usuários cadastrados (dados de exemplo)

Todos os usuários abaixo já vêm criados quando o banco é populado pela primeira vez
(arquivo `server/seed.ts`). **A senha de todos é `12345678`.**

> Quer mudar/adicionar usuários? Edite `server/seed.ts`, apague os arquivos
> `alocidade.db*` e rode `npm start` de novo.

---

## 🔑 Contas principais (use para testar cada perfil)

| Perfil | Nome | E-mail (login) | Senha | O que pode fazer |
|--------|------|----------------|-------|------------------|
| **Admin (Prefeitura)** | Prefeitura | `admin@alocidade.gov.br` | `12345678` | Tudo: atualizar qualquer problema, **criar palavras banidas**, moderar posts, responder suporte, ver log de erros |
| **Cidadão** | Miguel Futebol | `miguelfutebol@gmail.com` | `12345678` | Reportar, confirmar, comunidade. Mora no **Centro** (é ADM do grupo do Centro) |
| **Cidadã** | Ana Souza | `ana.souza@gmail.com` | `12345678` | Reportar, confirmar, comunidade. Mora na **Vila Santa Cecília** (ADM do grupo de lá) |
| **Secretaria de Obras** | Secretaria de Obras | `obras@alocidade.gov.br` | `12345678` | Atualiza só problemas de **buraco** + modera posts |
| **Secretaria de Saneamento** | Secretaria de Saneamento | `saneamento@alocidade.gov.br` | `12345678` | Atualiza só **esgoto** + modera posts |
| **Iluminação Pública** | Iluminação Pública | `iluminacao@alocidade.gov.br` | `12345678` | Atualiza só **lâmpada** + modera posts |

---

## 🌟 15 moradores exemplares (um por região de Volta Redonda)

Servem para dar "vida" à Comunidade — cada um é **membro exemplar** do grupo do seu
bairro e membro do grupo geral da cidade. Senha também `12345678`.

| Nome | Bairro | E-mail (login) |
|------|--------|----------------|
| Carla Nogueira | Vila Santa Cecília | `carlanogueira@moradorvr.com` |
| Roberto Lima | Niterói | `robertolima@moradorvr.com` |
| Fernanda Dias | Retiro | `fernandadias@moradorvr.com` |
| Paulo Mendes | Jardim Amália | `paulomendes@moradorvr.com` |
| Juliana Castro | Conforto | `julianacastro@moradorvr.com` |
| Marcos Vieira | Açude | `marcosvieira@moradorvr.com` |
| Patrícia Rocha | Voldac | `patriciarocha@moradorvr.com` |
| Anderson Pinto | São Geraldo | `andersonpinto@moradorvr.com` |
| Beatriz Alves | Jardim Belvedere | `beatrizalves@moradorvr.com` |
| Rafael Gomes | Vila Mury | `rafaelgomes@moradorvr.com` |
| Sandra Faria | Belmonte | `sandrafaria@moradorvr.com` |
| Thiago Barros | Eucaliptal | `thiagobarros@moradorvr.com` |
| Camila Freitas | Siderlândia | `camilafreitas@moradorvr.com` |
| Diego Martins | Vila Brasília | `diegomartins@moradorvr.com` |
| Larissa Pires | Jardim Normândia | `larissapires@moradorvr.com` |

---

## 👻 Usuários "fantasma" (não servem para login)

O seed também cria ~170 usuários sintéticos com e-mails do tipo
`morador<numero>_<numero>@cidade.local`. **Eles existem só para inflar a contagem de
"confirmações" dos problemas** (deixar os números parecidos com os dos protótipos).
Você pode ignorá-los — não têm utilidade fora disso.

---

### Resumo
- **6** contas principais (1 admin, 2 cidadãos, 3 secretarias)
- **15** moradores exemplares (comunidade)
- **~170** fantasmas (apenas contagem de confirmações)
- **Senha de todos:** `12345678`
