import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import EditorProgresso from '../components/EditorProgresso.jsx'
import EstadoRemoto from '../components/EstadoRemoto.jsx'
import Pagina from '../components/Pagina.jsx'
import { listarMinhasMatriculas } from '../services/matriculas.js'

export default function MinhasMatriculasPage() {
  const [sucesso, setSucesso] = useState(null)
  const matriculasQuery = useQuery({
    queryKey: ['minhas-matriculas'],
    queryFn: listarMinhasMatriculas,
  })

  const matriculas = matriculasQuery.data ?? []
  const vazia = !matriculasQuery.isPending && !matriculasQuery.isError && matriculas.length === 0

  return (
    <Pagina
      titulo="Minhas matrículas"
      descricao="Atualize o quanto você já concluiu. Em 100%, a matrícula fica concluída."
      acao={(
        <Link to="/cursos" className="btn-secundario">
          Ver catálogo
        </Link>
      )}
    >
      <EstadoRemoto
        carregando={matriculasQuery.isPending}
        erro={matriculasQuery.isError ? 'Não foi possível carregar suas matrículas.' : null}
        sucesso={sucesso}
        vazio={vazia ? 'Você ainda não se matriculou. Escolha um curso no catálogo.' : ''}
        onTentar={() => matriculasQuery.refetch()}
      >
        <ul className="flex flex-col gap-4">
          {matriculas.map((matricula) => (
            <li key={matricula.id_matricula}>
              <EditorProgresso matricula={matricula} onSucesso={setSucesso} />
            </li>
          ))}
        </ul>
      </EstadoRemoto>
    </Pagina>
  )
}
