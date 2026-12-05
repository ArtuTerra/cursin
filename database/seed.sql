-- =============================================================================
-- CursIn — dados de exemplo
-- =============================================================================
-- Rode no SQL Editor depois de database/schema.sql.
-- Pode rodar de novo: os ids são fixos e o conflito é ignorado.
-- Não cria usuário. A matrícula nasce no app, com a sessão de quem entrou.
--
-- Promover um usuário a admin (troque o e-mail). Faça isso no SQL Editor:
-- lá auth.uid() é NULL e o trigger permite mudar perfis.perfil.
-- Pelo app ninguém altera o próprio perfil.
--
-- UPDATE public.perfis
-- SET perfil = 'admin'
-- WHERE user_id = (
--   SELECT id FROM auth.users WHERE email = 'seu-email@exemplo.com'
-- );
-- =============================================================================

INSERT INTO public.cursos (id_curso, titulo, descricao, carga_horaria, nivel, ativo)
VALUES
  (
    'a1111111-1111-4111-8111-111111111111',
    'Introdução ao Desenvolvimento Web',
    'Como a página chega no navegador: HTML para a estrutura, CSS para o layout e JavaScript para a interação. Pensado para quem está no primeiro contato com a web.',
    40,
    'iniciante',
    true
  ),
  (
    'a2222222-2222-4222-8222-222222222222',
    'Banco de Dados com PostgreSQL',
    'Modelo relacional, chaves, consultas SQL e integridade. O curso usa um banco de verdade para gravar, filtrar e proteger os dados.',
    60,
    'intermediario',
    true
  ),
  (
    'a3333333-3333-4333-8333-333333333333',
    'Projetos de Software em Equipe',
    'Do pedido do cliente até a entrega: requisitos, combinação de tarefas e um ritmo de trabalho que a equipe consegue sustentar.',
    32,
    'avancado',
    true
  )
ON CONFLICT (id_curso) DO NOTHING;

INSERT INTO public.turmas (id_turma, id_curso, nome, data_inicio, data_fim, vaga, status)
VALUES
  (
    'b1111111-1111-4111-8111-111111111111',
    'a1111111-1111-4111-8111-111111111111',
    'Turma manhã 2026',
    '2026-08-03',
    '2026-12-18',
    25,
    'aberta'
  ),
  (
    'b1111111-1111-4111-8111-111111111112',
    'a1111111-1111-4111-8111-111111111111',
    'Turma noite 2027',
    '2027-02-01',
    '2027-06-30',
    20,
    'aberta'
  ),
  (
    'b2222222-2222-4222-8222-222222222221',
    'a2222222-2222-4222-8222-222222222222',
    'Turma única 2026',
    '2026-08-10',
    '2026-12-11',
    18,
    'aberta'
  ),
  (
    'b3333333-3333-4333-8333-333333333331',
    'a3333333-3333-4333-8333-333333333333',
    'Turma sábado 2027',
    '2027-03-06',
    '2027-06-26',
    15,
    'planejada'
  )
ON CONFLICT (id_turma) DO NOTHING;

INSERT INTO public.conteudos (id_conteudo, id_curso, titulo, descricao, tipo, url, ordem)
VALUES
  (
    'c1111111-1111-4111-8111-111111111101',
    'a1111111-1111-4111-8111-111111111111',
    'Como a web funciona',
    'O caminho de um endereço até a página: navegador, requisição e resposta.',
    'texto',
    NULL,
    1
  ),
  (
    'c1111111-1111-4111-8111-111111111102',
    'a1111111-1111-4111-8111-111111111111',
    'HTML e a estrutura da página',
    'Elementos, texto e o esqueleto de um documento.',
    'link',
    'https://developer.mozilla.org/pt-BR/docs/Web/HTML',
    2
  ),
  (
    'c1111111-1111-4111-8111-111111111103',
    'a1111111-1111-4111-8111-111111111111',
    'CSS para layout',
    'Caixas, fluxo e um layout que cabe no celular.',
    'link',
    'https://developer.mozilla.org/pt-BR/docs/Web/CSS',
    3
  ),
  (
    'c1111111-1111-4111-8111-111111111104',
    'a1111111-1111-4111-8111-111111111111',
    'JavaScript no navegador',
    'Eventos, estado da tela e o que muda quando a pessoa clica.',
    'video',
    'https://developer.mozilla.org/pt-BR/docs/Web/JavaScript',
    4
  ),
  (
    'c2222222-2222-4222-8222-222222222201',
    'a2222222-2222-4222-8222-222222222222',
    'Modelo relacional',
    'Tabelas, linhas e o que faz uma coluna ser chave.',
    'texto',
    NULL,
    1
  ),
  (
    'c2222222-2222-4222-8222-222222222202',
    'a2222222-2222-4222-8222-222222222222',
    'Consultas SQL',
    'Filtrar, juntar e ordenar sem trazer a tabela inteira.',
    'link',
    'https://www.postgresql.org/docs/current/tutorial-sql.html',
    2
  ),
  (
    'c2222222-2222-4222-8222-222222222203',
    'a2222222-2222-4222-8222-222222222222',
    'Integridade e permissão',
    'Constraint, chave estrangeira e por que a regra mora no banco.',
    'texto',
    NULL,
    3
  ),
  (
    'c3333333-3333-4333-8333-333333333301',
    'a3333333-3333-4333-8333-333333333333',
    'Requisitos que cabem numa frase',
    'Escrever o que a pessoa precisa fazer, sem transformar isso num manual.',
    'texto',
    NULL,
    1
  ),
  (
    'c3333333-3333-4333-8333-333333333302',
    'a3333333-3333-4333-8333-333333333333',
    'Quadro da equipe',
    'Um jeito simples de ver o que está pronto, em curso e parado.',
    'link',
    'https://www.atlassian.com/agile/kanban/boards',
    2
  ),
  (
    'c3333333-3333-4333-8333-333333333303',
    'a3333333-3333-4333-8333-333333333333',
    'Entrega pequena',
    'Fechar um pedaço utilizável em vez de esperar o sistema inteiro.',
    'video',
    'https://www.atlassian.com/agile/project-management',
    3
  )
ON CONFLICT (id_conteudo) DO NOTHING;
