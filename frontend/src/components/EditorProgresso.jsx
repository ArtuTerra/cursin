import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { formatarData, mensagemBanco, rotuloDe, STATUS_MATRICULA } from '../lib/rotulos.js'
import { atualizarMinhaMatricula } from '../services/matriculas.js'
import BarraProgresso from './BarraProgresso.jsx'
import Selo from './Selo.jsx'

export default function EditorProgresso({ matricula, onSucesso }) {
  const queryClient = useQueryClient()
  const [progresso, setProgresso] = useState(matricula.progresso)
  const [base, setBase] = useState(matricula.progresso)
  const [erro, setErro] = useState(null)
  const [confirmando, setConfirmando] = useState(false)

  if (matricula.progresso !== base) {
    setBase(matricula.progresso)
    setProgresso(matricula.progresso)
  }

  const salvar = useMutation({
    mutationFn: (campos) => atualizarMinhaMatricula(matricula.id_matricula, campos),
    onSuccess: async (_dados, campos) => {
      setErro(null)
      setConfirmando(false)
      await queryClient.invalidateQueries({ queryKey: ['minhas-matriculas'] })
      await queryClient.invalidateQueries({ queryKey: ['turmas'] })
      if (campos.status === 'cancelada') {
        onSucesso('Matrícula cancelada. A vaga foi liberada.')
        return
      }
      if (campos.status === 'ativa' && matricula.status === 'cancelada') {
        onSucesso('Matrícula retomada.')
        return
      }
      onSucesso(campos.progresso >= 100 ? 'Curso concluído. Progresso em 100%.' : 'Progresso atualizado.')
    },
    onError: (falha) => {
      onSucesso(null)
      setErro(mensagemBanco(falha, 'Não foi possível atualizar a matrícula.'))
    },
  })

  const cancelada = matricula.status === 'cancelada'
  const tituloCurso = matricula.turmas?.cursos?.titulo ?? 'Curso'
  const nomeTurma = matricula.turmas?.nome ?? 'Turma'
  const idProgresso = `progresso-${matricula.id_matricula}`

  function aoMudar(event) {
    setProgresso(Number(event.target.value))
    if (erro) setErro(null)
  }

  function aoSalvar(event) {
    event.preventDefault()
    const numero = Number(progresso)
    if (!Number.isInteger(numero) || numero < 0 || numero > 100) {
      setErro('O progresso precisa ser um número inteiro de 0 a 100.')
      return
    }
    salvar.mutate({
      progresso: numero,
      status: numero >= 100 ? 'concluida' : 'ativa',
    })
  }

  function aoCancelar() {
    salvar.mutate({ status: 'cancelada' })
  }

  function aoRetomar() {
    salvar.mutate({
      status: matricula.progresso >= 100 ? 'concluida' : 'ativa',
    })
  }

  return (
    <article className="painel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl">{tituloCurso}</h2>
          <p className="mt-1 text-tinta/80">
            {nomeTurma}
            {matricula.turmas ? ` · ${formatarData(matricula.turmas.data_inicio)} a ${formatarData(matricula.turmas.data_fim)}` : ''}
          </p>
        </div>
        <Selo tom={cancelada ? 'alerta' : matricula.status === 'concluida' ? 'sucesso' : 'marca'}>
          {rotuloDe(STATUS_MATRICULA, matricula.status)}
        </Selo>
      </div>

      <div className="mt-4">
        <BarraProgresso valor={cancelada ? matricula.progresso : progresso} />
        <p className="mt-2 text-sm text-tinta/70">{cancelada ? matricula.progresso : progresso}%</p>
      </div>

      {cancelada ? (
        <div className="mt-4">
          <p>Esta matrícula não ocupa vaga.</p>
          <button type="button" className="btn-acao mt-3" onClick={aoRetomar} disabled={salvar.isPending}>
            {salvar.isPending ? 'Aguarde…' : 'Retomar matrícula'}
          </button>
        </div>
      ) : (
        <form className="mt-4" onSubmit={aoSalvar}>
          <label className="rotulo" htmlFor={idProgresso}>Atualizar progresso</label>
          <input
            id={idProgresso}
            type="range"
            min="0"
            max="100"
            step="1"
            value={progresso}
            onChange={aoMudar}
            className="w-full accent-marca"
          />
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button type="submit" className="btn-acao" disabled={salvar.isPending}>
              {salvar.isPending ? 'Salvando…' : 'Salvar progresso'}
            </button>
            <button
              type="button"
              className="btn-secundario"
              onClick={() => setConfirmando(true)}
              disabled={salvar.isPending}
            >
              Cancelar matrícula
            </button>
          </div>
        </form>
      )}

      {confirmando && !cancelada ? (
        <div className="mt-4 rounded-xl border border-terracota/30 p-3" role="alertdialog" aria-label="Cancelar matrícula">
          <p className="font-semibold">Cancelar esta matrícula?</p>
          <p className="mt-1">A vaga volta para a turma. O progresso fica guardado.</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button type="button" className="btn-perigo" onClick={aoCancelar} disabled={salvar.isPending}>
              Confirmar cancelamento
            </button>
            <button type="button" className="btn-secundario" onClick={() => setConfirmando(false)} disabled={salvar.isPending}>
              Voltar
            </button>
          </div>
        </div>
      ) : null}

      {erro ? (
        <p className="mt-4 text-terracota" role="alert">{erro}</p>
      ) : null}

      {matricula.turmas?.id_curso ? (
        <Link
          to={`/cursos/${matricula.turmas.id_curso}`}
          className="mt-4 inline-flex min-h-11 items-center font-semibold text-marca underline decoration-marca/40 underline-offset-4"
        >
          Abrir o curso
        </Link>
      ) : null}
    </article>
  )
}
