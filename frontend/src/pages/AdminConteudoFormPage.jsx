import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import EstadoRemoto from '../components/EstadoRemoto.jsx'
import FormularioConteudo from '../components/FormularioConteudo.jsx'
import Pagina from '../components/Pagina.jsx'
import { mensagemBanco, TIPOS_CONTEUDO } from '../lib/rotulos.js'
import { atualizarConteudo, buscarConteudo, criarConteudo } from '../services/conteudos.js'
import { listarCursosAdmin } from '../services/cursos.js'

const vazios = {
  id_curso: '',
  titulo: '',
  descricao: '',
  tipo: 'texto',
  url: '',
  ordem: '1',
}

function urlValida(valor) {
  try {
    const url = new URL(valor)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export default function AdminConteudoFormPage() {
  const { id } = useParams()
  const editando = Boolean(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [valores, setValores] = useState(vazios)
  const [erro, setErro] = useState('')
  const [aplicado, setAplicado] = useState(null)
  const [cursosVistos, setCursosVistos] = useState(null)

  const cursosQuery = useQuery({
    queryKey: ['cursos-admin'],
    queryFn: listarCursosAdmin,
  })

  const conteudoQuery = useQuery({
    queryKey: ['conteudos-admin', id],
    queryFn: () => buscarConteudo(id),
    enabled: editando,
  })

  const cursos = cursosQuery.data ?? []
  const dados = conteudoQuery.data

  if (!editando && cursos.length > 0 && cursos !== cursosVistos && valores.id_curso === '') {
    setCursosVistos(cursos)
    setValores((atual) => ({ ...atual, id_curso: atual.id_curso || cursos[0].id_curso }))
  }

  if (dados && dados !== aplicado) {
    setAplicado(dados)
    setValores({
      id_curso: dados.id_curso ?? '',
      titulo: dados.titulo ?? '',
      descricao: dados.descricao ?? '',
      tipo: dados.tipo ?? 'texto',
      url: dados.url ?? '',
      ordem: dados.ordem ?? '1',
    })
  }

  const salvar = useMutation({
    mutationFn: (campos) => (editando ? atualizarConteudo(id, campos) : criarConteudo(campos)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['conteudos-admin'] })
      await queryClient.invalidateQueries({ queryKey: ['conteudos'] })
      navigate('/admin/conteudos', {
        state: { sucesso: editando ? 'Conteúdo atualizado.' : 'Conteúdo criado.' },
      })
    },
    onError: (falha) => {
      setErro(mensagemBanco(falha, 'Não foi possível salvar o conteúdo.'))
    },
  })

  function aoMudar(novos) {
    setValores(novos)
    if (erro) setErro('')
  }

  function aoEnviar() {
    const titulo = valores.titulo.trim()
    const ordem = Number(valores.ordem)
    const url = valores.url.trim()
    const pedeUrl = valores.tipo === 'video' || valores.tipo === 'link'

    if (!valores.id_curso) {
      setErro('Escolha o curso do conteúdo.')
      return
    }
    if (titulo === '') {
      setErro('Informe o título do conteúdo.')
      return
    }
    if (!TIPOS_CONTEUDO.some((item) => item.valor === valores.tipo)) {
      setErro('Escolha o tipo do conteúdo.')
      return
    }
    if (!Number.isInteger(ordem) || ordem <= 0) {
      setErro('A ordem precisa ser um número inteiro maior que zero.')
      return
    }
    if (pedeUrl && !urlValida(url)) {
      setErro('Informe uma URL http ou https.')
      return
    }
    if (url !== '' && !urlValida(url)) {
      setErro('A URL precisa começar com http:// ou https://.')
      return
    }

    setErro('')
    salvar.mutate({
      id_curso: valores.id_curso,
      titulo,
      descricao: valores.descricao.trim() === '' ? null : valores.descricao.trim(),
      tipo: valores.tipo,
      url: url === '' ? null : url,
      ordem,
    })
  }

  const carregando = cursosQuery.isLoading || (editando && conteudoQuery.isLoading)
  const semCurso = !cursosQuery.isLoading && !cursosQuery.isError && cursos.length === 0
  const sumiu = editando && !conteudoQuery.isLoading && (conteudoQuery.isError || conteudoQuery.data == null)
  const erroCarga = cursosQuery.isError
    ? 'Não foi possível carregar os cursos.'
    : sumiu
      ? 'Conteúdo não encontrado.'
      : null

  return (
    <Pagina titulo={editando ? 'Editar conteúdo' : 'Novo conteúdo'}>
      <EstadoRemoto
        carregando={carregando}
        erro={erroCarga}
        onTentar={() => {
          cursosQuery.refetch()
          if (editando) conteudoQuery.refetch()
        }}
      >
        {semCurso ? (
          <p className="painel px-4 py-5">
            Cadastre um curso antes de publicar um conteúdo.{' '}
            <Link to="/admin/cursos/novo" className="font-semibold text-marca underline decoration-marca/40 underline-offset-4">
              Novo curso
            </Link>
          </p>
        ) : (
          <div className="painel max-w-xl p-5">
            <FormularioConteudo
              valores={valores}
              cursos={cursos}
              onChange={aoMudar}
              onSubmit={aoEnviar}
              enviando={salvar.isPending}
              erro={erro}
            />
          </div>
        )}
      </EstadoRemoto>
      <Link
        to="/admin/conteudos"
        className="inline-flex min-h-11 items-center self-start font-semibold text-marca underline decoration-marca/40 underline-offset-4"
      >
        Voltar à lista
      </Link>
    </Pagina>
  )
}
