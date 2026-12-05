-- =============================================================================
-- CursIn — schema completo (Supabase)
-- =============================================================================
-- Como usar (SQL Editor do Supabase, projeto novo):
-- 1. Cole e execute este arquivo inteiro de uma vez.
--    public.perfis é criada antes de public.is_admin(): a função é
--    LANGUAGE sql e o Postgres confere se a tabela existe já na criação.
--    O arquivo é idempotente (CREATE ... IF NOT EXISTS, CREATE OR REPLACE,
--    DROP POLICY/TRIGGER IF EXISTS) e pode rodar de novo.
-- 2. Depois de todas as tabelas e funções, o arquivo concede aos papéis
--    anon e authenticated: USAGE no schema public, DML nas tabelas e EXECUTE
--    nas funções. O GRANT não substitui o RLS. Sem policy, o comando
--    continua negado.
-- 3. Rode database/seed.sql para os cursos, turmas e conteúdos de exemplo.
-- 4. Em Authentication → Providers → Email: desative "Confirm email".
-- 5. Cadastre-se pelo app (nasce perfil = 'usuario').
-- 6. Promova o primeiro admin (substitua o e-mail). No SQL Editor auth.uid()
--    é NULL, então o trigger de auto-promoção não bloqueia:
--
--    UPDATE public.perfis
--    SET perfil = 'admin'
--    WHERE user_id = (
--      SELECT id FROM auth.users WHERE email = 'seu-email@exemplo.com'
--    );
--
-- Conceito: RLS = regra no banco. A tela só esconde botão; o Postgres decide.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) perfis — uma linha por usuário do Auth
-- perfil: 'admin' | 'usuario'. Cadastro sempre nasce 'usuario'.
-- A tabela vem antes de is_admin(): a função SQL lê public.perfis.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.perfis (
  id_perfil uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users (id) ON DELETE CASCADE,
  nome text NOT NULL,
  perfil text NOT NULL DEFAULT 'usuario'
    CHECK (perfil IN ('admin', 'usuario')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2) is_admin() — SECURITY DEFINER
-- Policies precisam ler perfis sem cair em recursão de RLS.
-- search_path fixo evita hijack de schema. auth.uid() fica qualificado.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.perfis
    WHERE user_id = auth.uid()
      AND perfil = 'admin'
  );
$$;

-- Trigger: ao cadastrar no Auth, cria o perfil automaticamente.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.perfis (user_id, nome, perfil)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(btrim(NEW.raw_user_meta_data->>'nome'), ''),
      NULLIF(split_part(NEW.email, '@', 1), ''),
      'aluno'
    ),
    'usuario'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Ninguém logado troca a coluna perfil (nem o próprio, nem o de outra pessoa).
-- No SQL Editor auth.uid() é NULL, então a promoção manual continua possível.
CREATE OR REPLACE FUNCTION public.impedir_mudanca_perfil()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Não é permitido alterar o usuário do perfil.';
  END IF;

  IF NEW.perfil IS DISTINCT FROM OLD.perfil AND auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'Você não pode alterar o próprio perfil. Peça promoção via SQL Editor.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_impedir_mudanca_perfil ON public.perfis;
CREATE TRIGGER trg_impedir_mudanca_perfil
  BEFORE UPDATE ON public.perfis
  FOR EACH ROW
  EXECUTE FUNCTION public.impedir_mudanca_perfil();

-- -----------------------------------------------------------------------------
-- 3) cursos, turmas, matriculas, conteudos
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cursos (
  id_curso uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  descricao text,
  carga_horaria integer NOT NULL CHECK (carga_horaria > 0),
  nivel text NOT NULL CHECK (nivel IN ('iniciante', 'intermediario', 'avancado')),
  ativo boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.turmas (
  id_turma uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  id_curso uuid NOT NULL REFERENCES public.cursos (id_curso) ON DELETE CASCADE,
  nome text NOT NULL,
  data_inicio date NOT NULL,
  data_fim date NOT NULL,
  vaga integer NOT NULL CHECK (vaga > 0),
  status text NOT NULL DEFAULT 'aberta'
    CHECK (status IN ('planejada', 'aberta', 'encerrada')),
  CONSTRAINT turmas_periodo_valido CHECK (data_fim >= data_inicio)
);

CREATE TABLE IF NOT EXISTS public.matriculas (
  id_matricula uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  id_turma uuid NOT NULL REFERENCES public.turmas (id_turma) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  data_matricula timestamptz NOT NULL DEFAULT now(),
  progresso integer NOT NULL DEFAULT 0 CHECK (progresso BETWEEN 0 AND 100),
  status text NOT NULL DEFAULT 'ativa'
    CHECK (status IN ('ativa', 'concluida', 'cancelada')),
  CONSTRAINT matriculas_turma_usuario_unica UNIQUE (id_turma, user_id)
);

CREATE TABLE IF NOT EXISTS public.conteudos (
  id_conteudo uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  id_curso uuid NOT NULL REFERENCES public.cursos (id_curso) ON DELETE CASCADE,
  titulo text NOT NULL,
  descricao text,
  tipo text NOT NULL CHECK (tipo IN ('video', 'texto', 'link')),
  url text,
  ordem integer NOT NULL CHECK (ordem > 0)
);

CREATE INDEX IF NOT EXISTS idx_turmas_id_curso ON public.turmas (id_curso);
CREATE INDEX IF NOT EXISTS idx_matriculas_id_turma ON public.matriculas (id_turma);
CREATE INDEX IF NOT EXISTS idx_matriculas_user_id ON public.matriculas (user_id);
CREATE INDEX IF NOT EXISTS idx_conteudos_curso_ordem ON public.conteudos (id_curso, ordem);

-- -----------------------------------------------------------------------------
-- 4) Consultas que atravessam tabelas com RLS
-- SECURITY DEFINER: a policy não relê a outra tabela (evita recursão) e o
-- aluno não enxerga a matrícula dos colegas. A ocupação sai só como número.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.curso_ativo(p_id_curso uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.cursos
    WHERE id_curso = p_id_curso
      AND ativo = true
  );
$$;

CREATE OR REPLACE FUNCTION public.matriculado_no_curso(p_id_curso uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.turmas AS t
    JOIN public.matriculas AS m ON m.id_turma = t.id_turma
    WHERE t.id_curso = p_id_curso
      AND m.user_id = auth.uid()
      AND m.status <> 'cancelada'
  );
$$;

CREATE OR REPLACE FUNCTION public.matriculado_na_turma(p_id_turma uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.matriculas
    WHERE id_turma = p_id_turma
      AND user_id = auth.uid()
      AND status <> 'cancelada'
  );
$$;

-- Lista turmas de um curso com vagas ocupadas, sem abrir a tabela de matrículas.
-- Aluno: curso ativo, ou curso em que ele já está matriculado.
-- Admin: qualquer curso.
DROP FUNCTION IF EXISTS public.listar_turmas_do_curso(uuid);

CREATE FUNCTION public.listar_turmas_do_curso(p_id_curso uuid)
RETURNS TABLE (
  id_turma uuid,
  id_curso uuid,
  nome text,
  data_inicio date,
  data_fim date,
  vaga integer,
  status text,
  ocupadas integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    t.id_turma,
    t.id_curso,
    t.nome,
    t.data_inicio,
    t.data_fim,
    t.vaga,
    t.status,
    (
      SELECT count(*)::integer
      FROM public.matriculas AS m
      WHERE m.id_turma = t.id_turma
        AND m.status <> 'cancelada'
    ) AS ocupadas
  FROM public.turmas AS t
  JOIN public.cursos AS c ON c.id_curso = t.id_curso
  WHERE t.id_curso = p_id_curso
    AND auth.uid() IS NOT NULL
    AND (
      public.is_admin()
      OR c.ativo = true
      OR public.matriculado_no_curso(p_id_curso)
    )
  ORDER BY t.data_inicio, t.nome;
$$;

-- -----------------------------------------------------------------------------
-- 5) Matrícula: vaga, duplicidade, turma aberta e curso ativo
-- A contagem roda como SECURITY DEFINER. Se contasse com o RLS do aluno,
-- ele só veria a própria linha e poderia estourar a vaga.
-- O UNIQUE (id_turma, user_id) segura a duplicata se duas transações
-- passarem juntas; o FOR UPDATE na turma serializa o preenchimento.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validar_matricula()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  vagas integer;
  ocupadas integer;
  status_turma text;
  curso_ativo boolean;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.id_turma IS DISTINCT FROM OLD.id_turma THEN
      RAISE EXCEPTION 'Não é permitido transferir a matrícula.';
    END IF;

    IF NEW.data_matricula IS DISTINCT FROM OLD.data_matricula THEN
      RAISE EXCEPTION 'Não é permitido alterar a data da matrícula.';
    END IF;
  END IF;

  -- Cancelada libera a vaga e não passa pelo limite.
  IF NEW.status = 'cancelada' THEN
    RETURN NEW;
  END IF;

  -- Quem já ocupa vaga pode só atualizar o progresso.
  IF TG_OP = 'UPDATE' AND OLD.status <> 'cancelada' THEN
    RETURN NEW;
  END IF;

  SELECT t.vaga, t.status, c.ativo
    INTO vagas, status_turma, curso_ativo
  FROM public.turmas AS t
  JOIN public.cursos AS c ON c.id_curso = t.id_curso
  WHERE t.id_turma = NEW.id_turma
  FOR UPDATE OF t;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Turma não encontrada.';
  END IF;

  IF curso_ativo IS NOT TRUE THEN
    RAISE EXCEPTION 'Este curso não está aberto para matrícula.';
  END IF;

  IF status_turma IS DISTINCT FROM 'aberta' THEN
    RAISE EXCEPTION 'Esta turma não está aberta para matrícula.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.matriculas
    WHERE id_turma = NEW.id_turma
      AND user_id = NEW.user_id
      AND id_matricula IS DISTINCT FROM NEW.id_matricula
  ) THEN
    RAISE EXCEPTION 'Você já está matriculado nesta turma.';
  END IF;

  SELECT count(*)::integer
    INTO ocupadas
  FROM public.matriculas
  WHERE id_turma = NEW.id_turma
    AND status <> 'cancelada'
    AND id_matricula IS DISTINCT FROM NEW.id_matricula;

  IF ocupadas >= vagas THEN
    RAISE EXCEPTION 'Não há vagas nesta turma.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validar_matricula ON public.matriculas;
CREATE TRIGGER trg_validar_matricula
  BEFORE INSERT OR UPDATE ON public.matriculas
  FOR EACH ROW
  EXECUTE FUNCTION public.validar_matricula();

-- O admin não reduz a vaga abaixo de quem já está matriculado.
CREATE OR REPLACE FUNCTION public.validar_vagas_turma()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ocupadas integer;
BEGIN
  SELECT count(*)::integer
    INTO ocupadas
  FROM public.matriculas
  WHERE id_turma = NEW.id_turma
    AND status <> 'cancelada';

  IF NEW.vaga < ocupadas THEN
    RAISE EXCEPTION 'A turma já tem mais matrículas do que a nova quantidade de vagas.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validar_vagas_turma ON public.turmas;
CREATE TRIGGER trg_validar_vagas_turma
  BEFORE UPDATE OF vaga ON public.turmas
  FOR EACH ROW
  EXECUTE FUNCTION public.validar_vagas_turma();

-- -----------------------------------------------------------------------------
-- 6) RLS
-- Aluno: cursos ativos (e os inativos em que ainda está matriculado), turmas
-- desses cursos, a própria matrícula e os conteúdos dos cursos matriculados.
-- Admin: CRUD de cursos, turmas e conteúdos; lê todas as matrículas.
-- A matrícula de outra pessoa não tem policy de escrita.
-- -----------------------------------------------------------------------------
ALTER TABLE public.perfis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cursos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.turmas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matriculas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conteudos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "perfis_select" ON public.perfis;
CREATE POLICY "perfis_select"
  ON public.perfis FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "perfis_update_own" ON public.perfis;
CREATE POLICY "perfis_update_own"
  ON public.perfis FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "cursos_select" ON public.cursos;
CREATE POLICY "cursos_select"
  ON public.cursos FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR ativo = true
    OR public.matriculado_no_curso(id_curso)
  );

DROP POLICY IF EXISTS "cursos_insert_admin" ON public.cursos;
CREATE POLICY "cursos_insert_admin"
  ON public.cursos FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "cursos_update_admin" ON public.cursos;
CREATE POLICY "cursos_update_admin"
  ON public.cursos FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "cursos_delete_admin" ON public.cursos;
CREATE POLICY "cursos_delete_admin"
  ON public.cursos FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "turmas_select" ON public.turmas;
CREATE POLICY "turmas_select"
  ON public.turmas FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR public.curso_ativo(id_curso)
    OR public.matriculado_na_turma(id_turma)
  );

DROP POLICY IF EXISTS "turmas_insert_admin" ON public.turmas;
CREATE POLICY "turmas_insert_admin"
  ON public.turmas FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "turmas_update_admin" ON public.turmas;
CREATE POLICY "turmas_update_admin"
  ON public.turmas FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "turmas_delete_admin" ON public.turmas;
CREATE POLICY "turmas_delete_admin"
  ON public.turmas FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "matriculas_select" ON public.matriculas;
CREATE POLICY "matriculas_select"
  ON public.matriculas FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "matriculas_insert_own" ON public.matriculas;
CREATE POLICY "matriculas_insert_own"
  ON public.matriculas FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "matriculas_update_own" ON public.matriculas;
CREATE POLICY "matriculas_update_own"
  ON public.matriculas FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "conteudos_select" ON public.conteudos;
CREATE POLICY "conteudos_select"
  ON public.conteudos FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR public.matriculado_no_curso(id_curso)
  );

DROP POLICY IF EXISTS "conteudos_insert_admin" ON public.conteudos;
CREATE POLICY "conteudos_insert_admin"
  ON public.conteudos FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "conteudos_update_admin" ON public.conteudos;
CREATE POLICY "conteudos_update_admin"
  ON public.conteudos FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "conteudos_delete_admin" ON public.conteudos;
CREATE POLICY "conteudos_delete_admin"
  ON public.conteudos FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 7) Privilégios
-- Ficam depois das tabelas e das funções. O GRANT libera o comando.
-- O RLS acima decide a linha. Repetir estes GRANT não gera erro.
-- -----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;

-- Quem já existia no Auth antes deste arquivo ganha perfil de aluno.
INSERT INTO public.perfis (user_id, nome, perfil)
SELECT
  u.id,
  COALESCE(
    NULLIF(btrim(u.raw_user_meta_data->>'nome'), ''),
    NULLIF(split_part(u.email, '@', 1), ''),
    'aluno'
  ),
  'usuario'
FROM auth.users AS u
WHERE NOT EXISTS (
  SELECT 1
  FROM public.perfis AS p
  WHERE p.user_id = u.id
);

-- =============================================================================
-- Fim do schema
-- =============================================================================
