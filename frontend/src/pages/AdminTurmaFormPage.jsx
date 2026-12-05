import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import EstadoRemoto from '../components/EstadoRemoto.jsx'
import FormularioTurma from '../components/FormularioTurma.jsx'
import Pagina from '../components/Pagina.jsx'
import { mensagemBanco, STATUS_TURMA } from '../lib/rotulos.js'
import { listarCursosAdmin } from '../services/cursos.js'
import { atualizarTurma, buscarTurma, criarTurma } from '../services/turmas.js'

const vazios = {
  id_curso: '',
  nome: '',
  data_inicio: '',
  data_fim: '',
  vaga: '',
  status: 'aberta',
}

export default function AdminTurmaFormPage() {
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

  const turmaQuery = useQuery({
    queryKey: ['turmas-admin', id],
    queryFn: () => buscarTurma(id),
    enabled: editando,
  })

  const cursos = cursosQuery.data ?? []
  const dados = turmaQuery.data

  if (!editando && cursos.length > 0 && cursos !== cursosVistos && valores.id_curso === '') {
    setCursosVistos(cursos)
    setValores((atual) => ({ ...atual, id_curso: atual.id_curso || cursos[0].id_curso }))
  }

  if (dados && dados !== aplicado) {
    setAplicado(dados)
    setValores({
      id_curso: dados.id_curso ?? '',
      nome: dados.nome ?? '',
      data_inicio: dados.data_inicio ?? '',
      data_fim: dados.data_fim ?? '',
      vaga: dados.vaga ?? '',
      status: dados.status ?? 'aberta',
    })
  }

  const salvar = useMutation({
    mutationFn: (campos) => (editando ? atualizarTurma(id, campos) : criarTurma(campos)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['turmas-admin'] })
      await queryClient.invalidateQueries({ queryKey: ['turmas'] })
      navigate('/admin/turmas', {
        state: { sucesso: editando ? 'Turma atualizada.' : 'Turma criada.' },
      })
    },
    onError: (falha) => {
      setErro(mensagemBanco(falha, 'Não foi possível salvar a turma.'))
    },
  })

  function aoMudar(novos) {
    setValores(novos)
    if (erro) setErro('')
  }

  function aoEnviar() {
    const nome = valores.nome.trim()
    const vaga = Number(valores.vaga)
    if (!valores.id_curso) {
      setErro('Escolha o curso da turma.')
      return
    }
    if (nome === '') {
      setErro('Informe o nome da turma.')
      return
    }
    if (!valores.data_inicio || !valores.data_fim) {
      setErro('Informe o início e o fim da turma.')
      return
    }
    if (valores.data_fim < valores.data_inicio) {
      setErro('A data de fim não pode ser anterior à data de início.')
      return
    }
    if (!Number.isInteger(vaga) || vaga <= 0) {
      setErro('As vagas precisam ser um número inteiro maior que zero.')
      return
    }
    if (!STATUS_TURMA.some((item) => item.valor === valores.status)) {
      setErro('Escolha a situação da turma.')
      return
    }
    setErro('')
    salvar.mutate({
      id_curso: valores.id_curso,
      nome,
      data_inicio: valores.data_inicio,
      data_fim: valores.data_fim,
      vaga,
      status: valores.status,
    })
  }

  const carregando = cursosQuery.isLoading || (editando && turmaQuery.isLoading)
  const semCurso = !cursosQuery.isLoading && !cursosQuery.isError && cursos.length === 0
  const sumiu = editando && !turmaQuery.isLoading && (turmaQuery.isError || turmaQuery.data == null)
  const erroCarga = cursosQuery.isError
    ? 'Não foi possível carregar os cursos.'
    : sumiu
      ? 'Turma não encontrada.'
      : null

  return (
    <Pagina titulo={editando ? 'Editar turma' : 'Nova turma'}>
      <EstadoRemoto
        carregando={carregando}
        erro={erroCarga}
        onTentar={() => {
          cursosQuery.refetch()
          if (editando) turmaQuery.refetch()
        }}
      >
        {semCurso ? (
          <p className="painel px-4 py-5">
            Cadastre um curso antes de abrir uma turma.{' '}
            <Link to="/admin/cursos/novo" className="font-semibold text-marca underline decoration-marca/40 underline-offset-4">
              Novo curso
            </Link>
          </p>
        ) : (
          <div className="painel max-w-xl p-5">
            <FormularioTurma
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
        to="/admin/turmas"
        className="inline-flex min-h-11 items-center self-start font-semibold text-marca underline decoration-marca/40 underline-offset-4"
      >
        Voltar à lista
      </Link>
    </Pagina>
  )
}
