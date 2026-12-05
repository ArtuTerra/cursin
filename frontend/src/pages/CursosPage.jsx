import { useQuery } from '@tanstack/react-query'
import CartaoCurso from '../components/CartaoCurso.jsx'
import EstadoRemoto from '../components/EstadoRemoto.jsx'
import Pagina from '../components/Pagina.jsx'
import { listarCursosAtivos } from '../services/cursos.js'

export default function CursosPage() {
  const cursosQuery = useQuery({
    queryKey: ['cursos'],
    queryFn: listarCursosAtivos,
  })

  const cursos = cursosQuery.data ?? []
  const semCurso = !cursosQuery.isPending && !cursosQuery.isError && cursos.length === 0

  return (
    <Pagina
      titulo="Cursos"
      descricao="Escolha um curso ativo, veja as turmas com vaga e faça a matrícula."
    >
      <EstadoRemoto
        carregando={cursosQuery.isPending}
        erro={cursosQuery.isError ? 'Não foi possível carregar os cursos.' : null}
        vazio={semCurso ? 'Nenhum curso ativo no momento.' : ''}
        onTentar={() => cursosQuery.refetch()}
      >
        <ul className="grid gap-4 sm:grid-cols-2">
          {cursos.map((curso) => (
            <li key={curso.id_curso}>
              <CartaoCurso curso={curso} />
            </li>
          ))}
        </ul>
      </EstadoRemoto>
    </Pagina>
  )
}
