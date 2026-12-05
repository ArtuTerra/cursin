import { exigirSupabase } from './supabase.js'

const colunasLista = `
  id_matricula,
  id_turma,
  user_id,
  data_matricula,
  progresso,
  status,
  turmas (
    id_turma,
    id_curso,
    nome,
    data_inicio,
    data_fim,
    cursos ( id_curso, titulo )
  )
`

async function usuarioAtual() {
  const supabase = exigirSupabase()
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!data.user) throw new Error('Sessão expirada. Entre de novo.')
  return data.user
}

export async function listarMinhasMatriculas() {
  const supabase = exigirSupabase()
  const usuario = await usuarioAtual()
  const { data, error } = await supabase
    .from('matriculas')
    .select(colunasLista)
    .eq('user_id', usuario.id)
    .order('data_matricula', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function matricular(idTurma) {
  const supabase = exigirSupabase()
  const usuario = await usuarioAtual()
  const { data, error } = await supabase
    .from('matriculas')
    .insert({
      id_turma: idTurma,
      user_id: usuario.id,
    })
    .select('id_matricula, id_turma, progresso, status')
    .single()

  if (error) throw error
  return data
}

export async function atualizarMinhaMatricula(idMatricula, campos) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('matriculas')
    .update(campos)
    .eq('id_matricula', idMatricula)
    .select('id_matricula, progresso, status')
    .single()

  if (error) throw error
  return data
}

export async function listarMatriculasAdmin() {
  const supabase = exigirSupabase()
  const { data: matriculas, error } = await supabase
    .from('matriculas')
    .select(colunasLista)
    .order('data_matricula', { ascending: false })

  if (error) throw error

  const { data: perfis, error: erroPerfis } = await supabase
    .from('perfis')
    .select('user_id, nome')

  if (erroPerfis) throw erroPerfis

  const nomes = new Map((perfis ?? []).map((perfil) => [perfil.user_id, perfil.nome]))
  return (matriculas ?? []).map((matricula) => ({
    ...matricula,
    aluno: nomes.get(matricula.user_id) ?? 'Aluno',
  }))
}
