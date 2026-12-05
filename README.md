# CursIn

Plataforma de cursos online: o aluno escolhe um curso ativo, entra numa turma com vaga e acompanha o próprio progresso. O administrador cadastra cursos, turmas e conteúdos e consulta todas as matrículas.

Atividade de Desenvolvimento Front-end. O banco é o Supabase. A permissão não fica só na tela: o Postgres recusa a linha que a pessoa não pode ver ou alterar.

## O problema

Um curso online precisa separar quem estuda de quem organiza. O aluno não pode editar o catálogo, ver a matrícula dos colegas nem ocupar uma vaga que já acabou. O administrador precisa cadastrar a oferta e enxergar a turma inteira. Se essa regra existir só no botão, qualquer chamada direta à API fura o controle.

## Perfis

O cadastro nasce em `perfis` com `perfil = 'usuario'`, por um trigger em `auth.users`. Ninguém logado troca a coluna `perfil` — nem a própria, nem a de outra pessoa. A promoção a administrador é um `UPDATE` no SQL Editor, onde `auth.uid()` é nulo e o trigger deixa passar.

| Perfil | O que faz | Onde o banco garante |
| --- | --- | --- |
| `usuario` (aluno) | Vê cursos ativos e as turmas deles, matricula-se, lê os conteúdos dos cursos em que está matriculado e atualiza o próprio progresso | Policies de `SELECT`/`INSERT`/`UPDATE` e o trigger de vaga e matrícula duplicada |
| `admin` | Cria, edita e exclui cursos, turmas e conteúdos; lê todas as matrículas | `is_admin()` nas policies de escrita; `SELECT` de matrículas liberado para admin |

`is_admin()` é `SECURITY DEFINER`: lê `perfis` sem cair na recursão do RLS. A ocupação da turma também é contada numa função `SECURITY DEFINER`. Se a contagem usasse o RLS do aluno, ele só veria a própria matrícula e poderia passar do limite de vagas.

## Arquitetura

```
React (Vite, React Router, TanStack Query)
        |
        | supabase-js  — chave pública no browser
        v
Supabase Auth          Postgres
sessão e cadastro      tabelas + RLS + triggers
```

- **Auth:** e-mail e senha. O app guarda a sessão e busca a linha de `perfis` do usuário.
- **Postgres:** `perfis`, `cursos`, `turmas`, `matriculas` e `conteudos`.
- **SDK:** o frontend só chama `supabase-js` (`from`, `rpc`, `auth`). Não há `service_role` no browser.
- **RLS:** cada tabela tem policies. Sem policy, o `GRANT` não entrega a linha.

O React Router esconde a área administrativa de quem não é admin. Se essa pessoa chamar o Supabase mesmo assim, o RLS devolve erro ou lista vazia.

## Estrutura de pastas

```
database/
  schema.sql              tabelas, triggers, RLS e GRANTs
  seed.sql                3 cursos, turmas e conteúdos de exemplo
frontend/
  src/
    components/           peças reutilizáveis (cartão, formulário, estado remoto)
    contexts/AuthContext  sessão e perfil
    lib/rotulos.js        rótulos e datas
    pages/                uma pasta, uma rota
    routes/               rota logada e rota de admin
    services/             chamadas ao Supabase
  .env.example
  vercel.json             fallback do SPA
ENTREGA.txt
README.md
```

## Como rodar local

```bash
git clone https://github.com/ArtuTerra/cursin.git
cd cursin/frontend
npm install
cp .env.example .env
npm run dev
```

O Vite mostra o endereço no terminal (em geral `http://localhost:5173`).

1. Crie o projeto no Supabase e rode o SQL, como na seção seguinte.
2. Preencha o `.env`. Ele não entra no Git.
3. Em Authentication → Providers → Email, desligue **Confirm email**. Com a confirmação ligada, o cadastro não devolve sessão.
4. Cadastre-se em `/login` e promova esse usuário a admin com o `UPDATE` do `database/seed.sql`.
5. Entre de novo. O admin cai em `/admin/cursos`; o aluno, em `/cursos`.

`npm run build` gera `frontend/dist`. `npm run lint` roda o oxlint.

## Como criar o banco

No SQL Editor do Supabase, nesta ordem, cada arquivo inteiro de uma vez:

1. `database/schema.sql`
2. `database/seed.sql`

O schema pode rodar de novo: tabelas usam `IF NOT EXISTS`, policies e triggers são recriados. O seed usa ids fixos e ignora o que já existe.

Promover o primeiro admin (troque o e-mail):

```sql
UPDATE public.perfis
SET perfil = 'admin'
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'seu-email@exemplo.com'
);
```

## Variáveis de ambiente

Copie `frontend/.env.example` para `frontend/.env`.

| Variável | Onde achar |
| --- | --- |
| `VITE_SUPABASE_URL` | Project Settings → API → Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | chave pública (publishable ou anon) |

O Vite grava as duas no JavaScript no momento do build. São públicas de propósito. Não coloque `service_role`, senha ou outro segredo.

## Rotas

| Caminho | Quem entra |
| --- | --- |
| `/login` | público — entrar ou cadastrar |
| `/cursos` | sessão |
| `/cursos/:id` | sessão — turmas, vagas e matrícula; conteúdos se estiver matriculado |
| `/minhas-matriculas` | sessão — progresso do próprio aluno |
| `/admin/cursos` | admin — lista, criar, editar, excluir |
| `/admin/turmas` | admin |
| `/admin/conteudos` | admin |
| `/admin/matriculas` | admin — só leitura |
| qualquer outra | página não encontrada |

Sem sessão, a rota protegida vai para `/login?next=` com o caminho pedido. Quem não é admin e abre `/admin` volta para `/cursos`.

## Deploy na Vercel

O app publicado é a pasta `frontend`.

1. Na Vercel, importe o repositório `ArtuTerra/cursin`.
2. **Root Directory:** `frontend`. Framework: Vite.
3. Em Settings → Environment Variables, antes do build, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Faça o deploy. O `frontend/vercel.json` manda qualquer caminho para `index.html`, senão atualizar `/cursos` no navegador cai em 404.

Depois que a URL existir, no Supabase, em Authentication → URL Configuration:

- **Site URL:** a origem publicada, com `https` (por exemplo `https://cursin.vercel.app`).
- **Redirect URLs:** a mesma origem e o local, por exemplo `https://cursin.vercel.app/**` e `http://localhost:5173/**`.

Sem isso, um link de e-mail do Auth continua apontando para o endereço antigo do painel.
