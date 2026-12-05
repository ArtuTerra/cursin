import { useQuery } from '@tanstack/react-query'
import BarraProgresso from '../components/BarraProgresso.jsx'
import EstadoRemoto from '../components/EstadoRemoto.jsx'
import Pagina from '../components/Pagina.jsx'
import Selo from '../components/Selo.jsx'
import { formatarDataHora, rotuloDe, STATUS_MATRICULA } from '../lib/rotulos.js'
import { listarMatriculasAdmin } from '../services/matriculas.js'

function tomMatricula(status) {
  if (status === 'concluida') return 'sucesso'
  if (status === 'cancelada') return 'alerta'
  return 'marca'
}

export default function AdminMatriculasPage() {
  const matriculasQuery = useQuery({
    queryKey: ['matriculas-admin'],
    queryFn: listarMatriculasAdmin,
  })

  const matriculas = matriculasQuery.data ?? []

  return (
    <Pagina
      titulo="Matrículas"
      descricao="Leitura de todas as matrículas. O progresso é atualizado pelo próprio aluno."
    >
      <EstadoRemoto
        carregando={matriculasQuery.isPending}
        erro={matriculasQuery.isError ? 'Não foi possível carregar as matrículas.' : null}
        vazio={!matriculasQuery.isPending && !matriculasQuery.isError && matriculas.length === 0 ? 'Nenhuma matrícula registrada.' : ''}
        onTentar={() => matriculasQuery.refetch()}
      >
        <ul className="flex flex-col gap-3">
          {matriculas.map((matricula) => (
            <li key={matricula.id_matricula} className="painel p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">{matricula.aluno}</h2>
                  <p className="mt-1 text-tinta/80">
                    {matricula.turmas?.cursos?.titulo ?? 'Curso'} · {matricula.turmas?.nome ?? 'Turma'}
                  </p>
                </div>
                <Selo tom={tomMatricula(matricula.status)}>
                  {rotuloDe(STATUS_MATRICULA, matricula.status)}
                </Selo>
              </div>
              <div className="mt-4 max-w-md">
                <BarraProgresso valor={matricula.progresso} />
                <p className="mt-2 text-sm text-tinta/70">
                  {matricula.progresso}% · {formatarDataHora(matricula.data_matricula)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </EstadoRemoto>
    </Pagina>
  )
}
