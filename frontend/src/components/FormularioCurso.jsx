import Campo from './Campo.jsx'
import { NIVEIS } from '../lib/rotulos.js'

export default function FormularioCurso({ valores, onChange, onSubmit, enviando, erro }) {
  function mudar(campo, valor) {
    onChange({ ...valores, [campo]: valor })
  }

  function aoEnviar(event) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form onSubmit={aoEnviar} noValidate>
      <Campo id="titulo" rotulo="Título">
        <input
          id="titulo"
          className="campo"
          value={valores.titulo}
          onChange={(event) => mudar('titulo', event.target.value)}
          required
        />
      </Campo>
      <Campo id="descricao" rotulo="Descrição">
        <textarea
          id="descricao"
          className="campo"
          value={valores.descricao}
          onChange={(event) => mudar('descricao', event.target.value)}
        />
      </Campo>
      <Campo id="carga_horaria" rotulo="Carga horária" ajuda="Em horas, número inteiro maior que zero.">
        <input
          id="carga_horaria"
          className="campo"
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          aria-describedby="carga_horaria-ajuda"
          value={valores.carga_horaria}
          onChange={(event) => mudar('carga_horaria', event.target.value)}
          required
        />
      </Campo>
      <Campo id="nivel" rotulo="Nível">
        <select
          id="nivel"
          className="campo"
          value={valores.nivel}
          onChange={(event) => mudar('nivel', event.target.value)}
        >
          {NIVEIS.map((nivel) => (
            <option key={nivel.valor} value={nivel.valor}>{nivel.rotulo}</option>
          ))}
        </select>
      </Campo>
      <div className="mt-4 flex items-center gap-3">
        <input
          id="ativo"
          type="checkbox"
          className="size-5 accent-marca"
          checked={Boolean(valores.ativo)}
          onChange={(event) => mudar('ativo', event.target.checked)}
        />
        <label htmlFor="ativo" className="font-semibold">Visível no catálogo</label>
      </div>
      {erro ? <p className="mt-4 text-terracota" role="alert">{erro}</p> : null}
      <button type="submit" className="btn-acao mt-5" disabled={enviando}>
        {enviando ? 'Salvando…' : 'Salvar'}
      </button>
    </form>
  )
}
