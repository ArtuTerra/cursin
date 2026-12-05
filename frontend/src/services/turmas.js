import { exigirSupabase } from './supabase.js'

const colunas = 'id_turma, id_curso, nome, data_inicio, data_fim, vaga, status'

export async function listarTurmasDoCurso(idCurso) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase.rpc('listar_turmas_do_curso', {
    p_id_curso: idCurso,
  })

  if (error) throw error
  return data ?? []
}

export async function listarTurmasAdmin() {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('turmas')
    .select(`
      ${colunas},
      cursos ( titulo ),
      matriculas ( status )
    `)
    .order('data_inicio', { ascending: false })

  if (error) throw error
  return (data ?? []).map((turma) => ({
    ...turma,
    ocupadas: (turma.matriculas ?? []).filter((item) => item.status !== 'cancelada').length,
  }))
}

export async function buscarTurma(id) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('turmas')
    .select(colunas)
    .eq('id_turma', id)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function criarTurma(campos) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('turmas')
    .insert(campos)
    .select(colunas)
    .single()

  if (error) throw error
  return data
}

export async function atualizarTurma(id, campos) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('turmas')
    .update(campos)
    .eq('id_turma', id)
    .select(colunas)
    .single()

  if (error) throw error
  return data
}

export async function excluirTurma(id) {
  const supabase = exigirSupabase()
  const { error } = await supabase.from('turmas').delete().eq('id_turma', id)
  if (error) throw error
}
