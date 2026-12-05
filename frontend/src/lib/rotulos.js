const dataCurta = new Intl.DateTimeFormat('pt-BR')
const dataHora = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
})

export const NIVEIS = [
  { valor: 'iniciante', rotulo: 'Iniciante' },
  { valor: 'intermediario', rotulo: 'Intermediário' },
  { valor: 'avancado', rotulo: 'Avançado' },
]

export const STATUS_TURMA = [
  { valor: 'planejada', rotulo: 'Planejada' },
  { valor: 'aberta', rotulo: 'Aberta' },
  { valor: 'encerrada', rotulo: 'Encerrada' },
]

export const STATUS_MATRICULA = [
  { valor: 'ativa', rotulo: 'Ativa' },
  { valor: 'concluida', rotulo: 'Concluída' },
  { valor: 'cancelada', rotulo: 'Cancelada' },
]

export const TIPOS_CONTEUDO = [
  { valor: 'video', rotulo: 'Vídeo' },
  { valor: 'texto', rotulo: 'Texto' },
  { valor: 'link', rotulo: 'Link' },
]

export function rotuloDe(lista, valor) {
  return lista.find((item) => item.valor === valor)?.rotulo ?? valor ?? '—'
}

export function formatarData(valor) {
  if (!valor) return '—'
  const [ano, mes, dia] = String(valor).slice(0, 10).split('-').map(Number)
  if (!ano || !mes || !dia) return String(valor)
  return dataCurta.format(new Date(ano, mes - 1, dia))
}

export function formatarDataHora(valor) {
  if (!valor) return '—'
  const data = new Date(valor)
  if (Number.isNaN(data.getTime())) return String(valor)
  return dataHora.format(data)
}

export function mensagemBanco(erro, fallback) {
  const texto = erro?.message ?? ''
  if (/não há vagas/i.test(texto)) return 'Não há vagas nesta turma.'
  if (/já está matriculado/i.test(texto) || /duplicate key|matriculas_turma_usuario_unica/i.test(texto)) {
    return 'Você já está matriculado nesta turma.'
  }
  if (/não está aberta/i.test(texto)) return 'Esta turma não está aberta para matrícula.'
  if (/não está aberto/i.test(texto)) return 'Este curso não está aberto para matrícula.'
  if (/mais matrículas do que a nova quantidade/i.test(texto)) {
    return 'A turma já tem mais matrículas do que a nova quantidade de vagas.'
  }
  if (/row-level security|permission denied|42501/i.test(texto)) {
    return 'Você não tem permissão para esta ação.'
  }
  if (/failed to fetch|networkerror|load failed/i.test(texto)) {
    return 'Não foi possível falar com o Supabase. Confira a rede e as variáveis do .env.'
  }
  return fallback
}
