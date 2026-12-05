import Campo from './Campo.jsx'
import { STATUS_TURMA } from '../lib/rotulos.js'

export default function FormularioTurma({ valores, cursos, onChange, onSubmit, enviando, erro }) {
  function mudar(campo, valor) {
    onChange({ ...valores, [campo]: valor })
  }

  function aoEnviar(event) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form onSubmit={aoEnviar} noValidate>
      <Campo id="id_curso" rotulo="Curso">
        <select
          id="id_curso"
          className="campo"
          value={valores.id_curso}
          onChange={(event) => mudar('id_curso', event.target.value)}
          required
        >
          {cursos.map((curso) => (
            <option key={curso.id_curso} value={curso.id_curso}>{curso.titulo}</option>
          ))}
        </select>
      </Campo>
      <Campo id="nome" rotulo="Nome da turma">
        <input
          id="nome"
          className="campo"
          value={valores.nome}
          onChange={(event) => mudar('nome', event.target.value)}
          required
        />
      </Campo>
      <div className="grid gap-0 sm:grid-cols-2 sm:gap-3">
        <Campo id="data_inicio" rotulo="Início">
          <input
            id="data_inicio"
            className="campo"
            type="date"
            value={valores.data_inicio}
            onChange={(event) => mudar('data_inicio', event.target.value)}
            required
          />
        </Campo>
        <Campo id="data_fim" rotulo="Fim">
          <input
            id="data_fim"
            className="campo"
            type="date"
            value={valores.data_fim}
            onChange={(event) => mudar('data_fim', event.target.value)}
            required
          />
        </Campo>
      </div>
      <Campo id="vaga" rotulo="Vagas" ajuda="Quantidade de matrículas ativas que a turma aceita.">
        <input
          id="vaga"
          className="campo"
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          aria-describedby="vaga-ajuda"
          value={valores.vaga}
          onChange={(event) => mudar('vaga', event.target.value)}
          required
        />
      </Campo>
      <Campo id="status" rotulo="Situação">
        <select
          id="status"
          className="campo"
          value={valores.status}
          onChange={(event) => mudar('status', event.target.value)}
        >
          {STATUS_TURMA.map((status) => (
            <option key={status.valor} value={status.valor}>{status.rotulo}</option>
          ))}
        </select>
      </Campo>
      {erro ? <p className="mt-4 text-terracota" role="alert">{erro}</p> : null}
      <button type="submit" className="btn-acao mt-5" disabled={enviando}>
        {enviando ? 'Salvando…' : 'Salvar'}
      </button>
    </form>
  )
}
