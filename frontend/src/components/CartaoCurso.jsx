import { Link } from 'react-router-dom'
import { NIVEIS, rotuloDe } from '../lib/rotulos.js'
import Selo from './Selo.jsx'

export default function CartaoCurso({ curso }) {
  return (
    <article className="painel flex h-full flex-col p-5">
      <div className="flex flex-wrap gap-2">
        <Selo tom="marca">{rotuloDe(NIVEIS, curso.nivel)}</Selo>
        <Selo>{curso.carga_horaria} h</Selo>
      </div>
      <h2 className="mt-3 text-2xl">{curso.titulo}</h2>
      <p className="mt-2 flex-1 text-tinta/80">
        {curso.descricao?.trim() ? curso.descricao : 'Sem descrição.'}
      </p>
      <Link to={`/cursos/${curso.id_curso}`} className="btn-acao mt-5 self-start">
        Ver turmas
      </Link>
    </article>
  )
}
