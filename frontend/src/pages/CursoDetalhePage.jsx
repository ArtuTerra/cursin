import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import EstadoRemoto from '../components/EstadoRemoto.jsx'
import Selo from '../components/Selo.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import {
  formatarData,
  mensagemBanco,
  NIVEIS,
  rotuloDe,
  STATUS_TURMA,
  TIPOS_CONTEUDO,
} from '../lib/rotulos.js'
import { listarConteudosDoCurso } from '../services/conteudos.js'
import { buscarCurso } from '../services/cursos.js'
import { atualizarMinhaMatricula, listarMinhasMatriculas, matricular } from '../services/matriculas.js'
import { listarTurmasDoCurso } from '../services/turmas.js'

function tomTurma(status) {
  if (status === 'aberta') return 'sucesso'
  if (status === 'encerrada') return 'alerta'
  return 'neutro'
}

function CartaoTurma({ turma, matricula, enviando, onMatricular, onRetomar }) {
  const aberta = turma.status === 'aberta'
  const lotada = Number(turma.ocupadas) >= Number(turma.vaga)
  const ativa = Boolean(matricula) && matricula.status !== 'cancelada'
  const cancelada = matricula?.status === 'cancelada'
  const restantes = Math.max(Number(turma.vaga) - Number(turma.ocupadas), 0)

  let rotuloBotao = 'Matricular'
  if (enviando) rotuloBotao = 'Aguarde…'
  else if (!aberta) rotuloBotao = 'Matrícula fechada'
  else if (lotada) rotuloBotao = 'Sem vagas'

  return (
    <li className="painel p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold">{turma.nome}</h3>
          <p className="mt-1 text-tinta/80">
            {formatarData(turma.data_inicio)} a {formatarData(turma.data_fim)}
          </p>
        </div>
        <Selo tom={tomTurma(turma.status)}>{rotuloDe(STATUS_TURMA, turma.status)}</Selo>
      </div>
      <p className="mt-3">
        {turma.ocupadas} de {turma.vaga} vagas ocupadas
        {aberta ? ` · ${restantes} ${restantes === 1 ? 'vaga restante' : 'vagas restantes'}` : ''}
      </p>
      <div className="mt-4">
        {ativa ? (
          <p>
            Você está nesta turma.{' '}
            <Link to="/minhas-matriculas" className="font-semibold text-marca underline decoration-marca/40 underline-offset-4">
              Acompanhar progresso
            </Link>
          </p>
        ) : null}
        {cancelada ? (
          <button
            type="button"
            className="btn-acao"
            disabled={enviando || !aberta || lotada}
            onClick={() => onRetomar(matricula)}
          >
            {enviando ? 'Aguarde…' : !aberta || lotada ? rotuloBotao : 'Retomar matrícula'}
          </button>
        ) : null}
        {!matricula ? (
          <button
            type="button"
            className="btn-acao"
            disabled={enviando || !aberta || lotada}
            onClick={() => onMatricular(turma)}
          >
            {rotuloBotao}
          </button>
        ) : null}
      </div>
    </li>
  )
}

export default function CursoDetalhePage() {
  const { id } = useParams()
  const { perfil } = useAuth()
  const admin = perfil?.perfil === 'admin'
  const queryClient = useQueryClient()
  const [sucesso, setSucesso] = useState(null)
  const [erroAcao, setErroAcao] = useState(null)

  const cursoQuery = useQuery({
    queryKey: ['cursos', id],
    queryFn: () => buscarCurso(id),
  })

  const curso = cursoQuery.data ?? null

  const turmasQuery = useQuery({
    queryKey: ['turmas', id],
    queryFn: () => listarTurmasDoCurso(id),
    enabled: Boolean(curso),
  })

  const matriculasQuery = useQuery({
    queryKey: ['minhas-matriculas'],
    queryFn: listarMinhasMatriculas,
  })

  const matriculasDoCurso = (matriculasQuery.data ?? []).filter((item) => item.turmas?.id_curso === id)
  const matriculado = matriculasDoCurso.some((item) => item.status !== 'cancelada')
  const podeVerConteudo = admin || matriculado

  const conteudosQuery = useQuery({
    queryKey: ['conteudos', id],
    queryFn: () => listarConteudosDoCurso(id),
    enabled: Boolean(curso) && podeVerConteudo,
  })

  async function invalidar() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['turmas', id] }),
      queryClient.invalidateQueries({ queryKey: ['minhas-matriculas'] }),
      queryClient.invalidateQueries({ queryKey: ['conteudos', id] }),
    ])
  }

  const inscricao = useMutation({
    mutationFn: (idTurma) => matricular(idTurma),
    onSuccess: async () => {
      setErroAcao(null)
      setSucesso('Matrícula confirmada. Os conteúdos deste curso já estão liberados.')
      await invalidar()
    },
    onError: (erro) => {
      setSucesso(null)
      setErroAcao(mensagemBanco(erro, 'Não foi possível concluir a matrícula.'))
    },
  })

  const retomar = useMutation({
    mutationFn: (matricula) => atualizarMinhaMatricula(matricula.id_matricula, {
      status: matricula.progresso >= 100 ? 'concluida' : 'ativa',
    }),
    onSuccess: async () => {
      setErroAcao(null)
      setSucesso('Matrícula retomada.')
      await invalidar()
    },
    onError: (erro) => {
      setSucesso(null)
      setErroAcao(mensagemBanco(erro, 'Não foi possível retomar a matrícula.'))
    },
  })

  const turmas = turmasQuery.data ?? []
  const conteudos = conteudosQuery.data ?? []
  const enviando = inscricao.isPending || retomar.isPending
  const cursoSumiu = !cursoQuery.isPending && !cursoQuery.isError && !curso

  function matriculaDaTurma(idTurma) {
    return matriculasDoCurso.find((item) => item.id_turma === idTurma) ?? null
  }

  function aoMatricular(turma) {
    setSucesso(null)
    setErroAcao(null)
    inscricao.mutate(turma.id_turma)
  }

  function aoRetomar(matricula) {
    setSucesso(null)
    setErroAcao(null)
    retomar.mutate(matricula)
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <Link
        to="/cursos"
        className="inline-flex min-h-11 items-center font-semibold text-marca underline decoration-marca/40 underline-offset-4"
      >
        Voltar ao catálogo
      </Link>

      <div className="mt-4">
        <EstadoRemoto
          carregando={cursoQuery.isPending}
          erro={cursoQuery.isError ? 'Não foi possível carregar o curso.' : null}
          sucesso={sucesso}
          vazio={cursoSumiu ? 'Curso não encontrado ou indisponível.' : ''}
          onTentar={() => cursoQuery.refetch()}
        >
          {curso ? (
            <>
              <header>
                <div className="flex flex-wrap gap-2">
                  <Selo tom="marca">{rotuloDe(NIVEIS, curso.nivel)}</Selo>
                  <Selo>{curso.carga_horaria} h</Selo>
                  {!curso.ativo ? <Selo tom="alerta">Inativo no catálogo</Selo> : null}
                </div>
                <h1 className="mt-3 text-3xl text-balance sm:text-4xl">{curso.titulo}</h1>
                <p className="mt-3 max-w-3xl text-lg leading-snug text-tinta/80">
                  {curso.descricao?.trim() ? curso.descricao : 'Sem descrição.'}
                </p>
              </header>

              {erroAcao ? (
                <p className="mt-4 text-terracota" role="alert">{erroAcao}</p>
              ) : null}

              <section className="mt-8" aria-labelledby="titulo-turmas">
                <h2 id="titulo-turmas" className="text-2xl">Turmas</h2>
                <div className="mt-4">
                  <EstadoRemoto
                    carregando={turmasQuery.isPending}
                    erro={turmasQuery.isError ? 'Não foi possível carregar as turmas.' : null}
                    vazio={!turmasQuery.isPending && !turmasQuery.isError && turmas.length === 0 ? 'Este curso ainda não tem turmas.' : ''}
                    onTentar={() => turmasQuery.refetch()}
                  >
                    <ul className="flex flex-col gap-3">
                      {turmas.map((turma) => (
                        <CartaoTurma
                          key={turma.id_turma}
                          turma={turma}
                          matricula={matriculaDaTurma(turma.id_turma)}
                          enviando={enviando}
                          onMatricular={aoMatricular}
                          onRetomar={aoRetomar}
                        />
                      ))}
                    </ul>
                  </EstadoRemoto>
                </div>
              </section>

              <section className="mt-8" aria-labelledby="titulo-conteudos">
                <h2 id="titulo-conteudos" className="text-2xl">Conteúdos</h2>
                <div className="mt-4">
                  {!admin && matriculasQuery.isPending ? (
                    <p className="painel px-4 py-5" role="status">Carregando sua matrícula…</p>
                  ) : null}
                  {!admin && matriculasQuery.isError ? (
                    <div className="painel px-4 py-5" role="alert">
                      <p className="text-terracota">Não foi possível verificar sua matrícula.</p>
                      <button type="button" className="btn-acao mt-4" onClick={() => matriculasQuery.refetch()}>
                        Tentar novamente
                      </button>
                    </div>
                  ) : null}
                  {!matriculasQuery.isPending && !matriculasQuery.isError && !podeVerConteudo ? (
                    <p className="painel px-4 py-5">
                      Matricule-se em uma turma aberta para ver os conteúdos.
                    </p>
                  ) : null}
                  {podeVerConteudo ? (
                    <EstadoRemoto
                      carregando={conteudosQuery.isPending}
                      erro={conteudosQuery.isError ? 'Não foi possível carregar os conteúdos.' : null}
                      vazio={!conteudosQuery.isPending && !conteudosQuery.isError && conteudos.length === 0 ? 'Este curso ainda não tem conteúdos publicados.' : ''}
                      onTentar={() => conteudosQuery.refetch()}
                    >
                      <ol className="flex flex-col gap-3">
                        {conteudos.map((conteudo) => (
                          <li key={conteudo.id_conteudo} className="painel p-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <Selo>Ordem {conteudo.ordem}</Selo>
                              <Selo tom="marca">{rotuloDe(TIPOS_CONTEUDO, conteudo.tipo)}</Selo>
                            </div>
                            <h3 className="mt-3 text-xl font-semibold">{conteudo.titulo}</h3>
                            <p className="mt-1 text-tinta/80">
                              {conteudo.descricao?.trim() ? conteudo.descricao : 'Sem descrição.'}
                            </p>
                            {conteudo.url ? (
                              <a
                                href={conteudo.url}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-3 inline-flex min-h-11 items-center font-semibold text-marca underline decoration-marca/40 underline-offset-4"
                              >
                                Abrir material
                              </a>
                            ) : null}
                          </li>
                        ))}
                      </ol>
                    </EstadoRemoto>
                  ) : null}
                </div>
              </section>
            </>
          ) : null}
        </EstadoRemoto>
      </div>
    </main>
  )
}
