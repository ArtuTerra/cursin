import { exigirSupabase } from './supabase.js'

const colunas = 'id_conteudo, id_curso, titulo, descricao, tipo, url, ordem'

export async function listarConteudosDoCurso(idCurso) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('conteudos')
    .select(colunas)
    .eq('id_curso', idCurso)
    .order('ordem')

  if (error) throw error
  return data ?? []
}

export async function listarConteudosAdmin() {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('conteudos')
    .select(`
      ${colunas},
      cursos ( titulo )
    `)
    .order('ordem')

  if (error) throw error
  return (data ?? []).slice().sort((a, b) => {
    const cursoA = a.cursos?.titulo ?? ''
    const cursoB = b.cursos?.titulo ?? ''
    const porCurso = cursoA.localeCompare(cursoB, 'pt-BR')
    if (porCurso !== 0) return porCurso
    return Number(a.ordem) - Number(b.ordem)
  })
}

export async function buscarConteudo(id) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('conteudos')
    .select(colunas)
    .eq('id_conteudo', id)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function criarConteudo(campos) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('conteudos')
    .insert(campos)
    .select(colunas)
    .single()

  if (error) throw error
  return data
}

export async function atualizarConteudo(id, campos) {
  const supabase = exigirSupabase()
  const { data, error } = await supabase
    .from('conteudos')
    .update(campos)
    .eq('id_conteudo', id)
    .select(colunas)
    .single()

  if (error) throw error
  return data
}

export async function excluirConteudo(id) {
  const supabase = exigirSupabase()
  const { error } = await supabase.from('conteudos').delete().eq('id_conteudo', id)
  if (error) throw error
}
