import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import ConfirmarExclusao from '../components/ConfirmarExclusao.jsx'
import EstadoRemoto from '../components/EstadoRemoto.jsx'
import Pagina from '../components/Pagina.jsx'
import Selo from '../components/Selo.jsx'
import { formatarData, mensagemBanco, rotuloDe, STATUS_TURMA } from '../lib/rotulos.js'
import { excluirTurma, listarTurmasAdmin } from '../services/turmas.js'

function tomTurma(status) {
  if (status === 'aberta') return 'sucesso'
  if (status === 'encerrada') return 'alerta'
  return 'neutro'
}

export default function AdminTurmasPage() {
  const location = useLocation()
  const aviso = typeof location.state?.sucesso === 'string' ? location.state.sucesso : null
  const [sucesso, setSucesso] = useState(aviso)
  const [erroAcao, setErroAcao] = useState(null)
  const [alvo, setAlvo] = useState(null)
  const queryClient = useQueryClient()

  const turmasQuery = useQuery({
    queryKey: ['turmas-admin'],
    queryFn: listarTurmasAdmin,
  })

  const excluir = useMutation({
    mutationFn: excluirTurma,
    onSuccess: async () => {
      setAlvo(null)
      setErroAcao(null)
      setSucesso('Turma excluída.')
      await queryClient.invalidateQueries({ queryKey: ['turmas-admin'] })
      await queryClient.invalidateQueries({ queryKey: ['turmas'] })
    },
    onError: (erro) => {
      setSucesso(null)
      setErroAcao(mensagemBanco(erro, 'Não foi possível excluir a turma.'))
    },
  })

  const turmas = turmasQuery.data ?? []

  return (
    <Pagina
      titulo="Turmas"
      descricao="Cada turma tem período, vagas e uma situação. Só turma aberta aceita matrícula."
      acao={<Link to="/admin/turmas/novo" className="btn-acao">Nova turma</Link>}
    >
      {erroAcao ? <p className="text-terracota" role="alert">{erroAcao}</p> : null}
      <EstadoRemoto
        carregando={turmasQuery.isPending}
        erro={turmasQuery.isError ? 'Não foi possível carregar as turmas.' : null}
        sucesso={sucesso}
        vazio={!turmasQuery.isPending && !turmasQuery.isError && turmas.length === 0 ? 'Nenhuma turma cadastrada.' : ''}
        onTentar={() => turmasQuery.refetch()}
      >
        <ul className="flex flex-col gap-3">
          {turmas.map((turma) => (
            <li key={turma.id_turma} className="painel p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">{turma.nome}</h2>
                  <p className="mt-1 text-tinta/80">{turma.cursos?.titulo ?? 'Curso removido'}</p>
                </div>
                <Selo tom={tomTurma(turma.status)}>{rotuloDe(STATUS_TURMA, turma.status)}</Selo>
              </div>
              <p className="mt-2">
                {formatarData(turma.data_inicio)} a {formatarData(turma.data_fim)}
                {' · '}
                {turma.ocupadas} de {turma.vaga} vagas
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Link to={`/admin/turmas/${turma.id_turma}`} className="btn-secundario">Editar</Link>
                <button
                  type="button"
                  className="btn-perigo"
                  onClick={() => {
                    setSucesso(null)
                    setErroAcao(null)
                    setAlvo(turma)
                  }}
                  disabled={excluir.isPending}
                >
                  Excluir
                </button>
              </div>
              <ConfirmarExclusao
                aberto={alvo?.id_turma === turma.id_turma}
                titulo={`Excluir "${turma.nome}"?`}
                descricao="As matrículas desta turma também saem."
                enviando={excluir.isPending}
                onConfirmar={() => excluir.mutate(turma.id_turma)}
                onCancelar={() => setAlvo(null)}
              />
            </li>
          ))}
        </ul>
      </EstadoRemoto>
    </Pagina>
  )
}
