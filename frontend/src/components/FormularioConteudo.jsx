import Campo from './Campo.jsx'
import { TIPOS_CONTEUDO } from '../lib/rotulos.js'

export default function FormularioConteudo({ valores, cursos, onChange, onSubmit, enviando, erro }) {
  function mudar(campo, valor) {
    onChange({ ...valores, [campo]: valor })
  }

  function aoEnviar(event) {
    event.preventDefault()
    onSubmit()
  }

  const pedeUrl = valores.tipo === 'video' || valores.tipo === 'link'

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
      <div className="grid gap-0 sm:grid-cols-2 sm:gap-3">
        <Campo id="tipo" rotulo="Tipo">
          <select
            id="tipo"
            className="campo"
            value={valores.tipo}
            onChange={(event) => mudar('tipo', event.target.value)}
          >
            {TIPOS_CONTEUDO.map((tipo) => (
              <option key={tipo.valor} value={tipo.valor}>{tipo.rotulo}</option>
            ))}
          </select>
        </Campo>
        <Campo id="ordem" rotulo="Ordem" ajuda="Número usado para ordenar a lista.">
          <input
            id="ordem"
            className="campo"
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            aria-describedby="ordem-ajuda"
            value={valores.ordem}
            onChange={(event) => mudar('ordem', event.target.value)}
            required
          />
        </Campo>
      </div>
      <Campo id="url" rotulo="URL" ajuda={pedeUrl ? 'Obrigatória para vídeo e link. Use http ou https.' : 'Opcional para texto.'}>
        <input
          id="url"
          className="campo"
          type="url"
          inputMode="url"
          placeholder="https://"
          aria-describedby="url-ajuda"
          value={valores.url}
          onChange={(event) => mudar('url', event.target.value)}
          required={pedeUrl}
        />
      </Campo>
      {erro ? <p className="mt-4 text-terracota" role="alert">{erro}</p> : null}
      <button type="submit" className="btn-acao mt-5" disabled={enviando}>
        {enviando ? 'Salvando…' : 'Salvar'}
      </button>
    </form>
  )
}
