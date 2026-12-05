import { exigirSupabase } from './supabase.js'

const colunas = 'id_curso, titulo, descricao, carga_horaria, nivel, ativo'

export async function listarCursosAtivos() {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('cursos')
    .select(colunas)
    .eq('ativo', true)
    .order('titulo')

  if (error) throw error
  return data ?? []
}

export async function listarCursosAdmin() {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('cursos')
    .select(colunas)
    .order('titulo')

  if (error) throw error
  return data ?? []
}

export async function buscarCurso(id) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('cursos')
    .select(colunas)
    .eq('id_curso', id)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function criarCurso(campos) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('cursos')
    .insert(campos)
    .select(colunas)
    .single()

  if (error) throw error
  return data
}

export async function atualizarCurso(id, campos) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('cursos')
    .update(campos)
    .eq('id_curso', id)
    .select(colunas)
    .single()

  if (error) throw error
  return data
}

export async function excluirCurso(id) {
  const supabase = exigirSupabase()
  const { error } = await supabase.from('cursos').delete().eq('id_curso', id)
  if (error) throw error
}
