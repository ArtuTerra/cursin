import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import ConfirmarExclusao from '../components/ConfirmarExclusao.jsx'
import EstadoRemoto from '../components/EstadoRemoto.jsx'
import Pagina from '../components/Pagina.jsx'
import Selo from '../components/Selo.jsx'
import { mensagemBanco, NIVEIS, rotuloDe } from '../lib/rotulos.js'
import { excluirCurso, listarCursosAdmin } from '../services/cursos.js'

export default function AdminCursosPage() {
  const location = useLocation()
  const aviso = typeof location.state?.sucesso === 'string' ? location.state.sucesso : null
  const [sucesso, setSucesso] = useState(aviso)
  const [erroAcao, setErroAcao] = useState(null)
  const [alvo, setAlvo] = useState(null)
  const queryClient = useQueryClient()

  const cursosQuery = useQuery({
    queryKey: ['cursos-admin'],
    queryFn: listarCursosAdmin,
  })

  const excluir = useMutation({
    mutationFn: excluirCurso,
    onSuccess: async () => {
      setAlvo(null)
      setErroAcao(null)
      setSucesso('Curso excluído.')
      await queryClient.invalidateQueries({ queryKey: ['cursos-admin'] })
      await queryClient.invalidateQueries({ queryKey: ['cursos'] })
    },
    onError: (erro) => {
      setSucesso(null)
      setErroAcao(mensagemBanco(erro, 'Não foi possível excluir o curso.'))
    },
  })

  const cursos = cursosQuery.data ?? []

  return (
    <Pagina
      titulo="Cursos"
      descricao="Cadastre, edite e exclua os cursos. Só os ativos aparecem no catálogo do aluno."
      acao={<Link to="/admin/cursos/novo" className="btn-acao">Novo curso</Link>}
    >
      {erroAcao ? <p className="text-terracota" role="alert">{erroAcao}</p> : null}
      <EstadoRemoto
        carregando={cursosQuery.isPending}
        erro={cursosQuery.isError ? 'Não foi possível carregar os cursos.' : null}
        sucesso={sucesso}
        vazio={!cursosQuery.isPending && !cursosQuery.isError && cursos.length === 0 ? 'Nenhum curso cadastrado.' : ''}
        onTentar={() => cursosQuery.refetch()}
      >
        <ul className="flex flex-col gap-3">
          {cursos.map((curso) => (
            <li key={curso.id_curso} className="painel p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="text-xl font-semibold">{curso.titulo}</h2>
                <Selo tom={curso.ativo ? 'sucesso' : 'alerta'}>{curso.ativo ? 'Ativo' : 'Inativo'}</Selo>
              </div>
              <p className="mt-2 line-clamp-3 text-tinta/80">
                {curso.descricao?.trim() ? curso.descricao : 'Sem descrição.'}
              </p>
              <p className="mt-2 text-sm">
                {rotuloDe(NIVEIS, curso.nivel)} · {curso.carga_horaria} h
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <Link to={`/admin/cursos/${curso.id_curso}`} className="btn-secundario">Editar</Link>
                <Link to={`/cursos/${curso.id_curso}`} className="btn-secundario">Ver página</Link>
                <button
                  type="button"
                  className="btn-perigo"
                  onClick={() => {
                    setSucesso(null)
                    setErroAcao(null)
                    setAlvo(curso)
                  }}
                  disabled={excluir.isPending}
                >
                  Excluir
                </button>
              </div>
              <ConfirmarExclusao
                aberto={alvo?.id_curso === curso.id_curso}
                titulo={`Excluir "${curso.titulo}"?`}
                descricao="As turmas, matrículas e conteúdos deste curso também saem."
                enviando={excluir.isPending}
                onConfirmar={() => excluir.mutate(curso.id_curso)}
                onCancelar={() => setAlvo(null)}
              />
            </li>
          ))}
        </ul>
      </EstadoRemoto>
    </Pagina>
  )
}
