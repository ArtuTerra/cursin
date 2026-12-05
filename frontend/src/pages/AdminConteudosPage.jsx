import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import ConfirmarExclusao from '../components/ConfirmarExclusao.jsx'
import EstadoRemoto from '../components/EstadoRemoto.jsx'
import Pagina from '../components/Pagina.jsx'
import Selo from '../components/Selo.jsx'
import { mensagemBanco, rotuloDe, TIPOS_CONTEUDO } from '../lib/rotulos.js'
import { excluirConteudo, listarConteudosAdmin } from '../services/conteudos.js'

export default function AdminConteudosPage() {
  const location = useLocation()
  const aviso = typeof location.state?.sucesso === 'string' ? location.state.sucesso : null
  const [sucesso, setSucesso] = useState(aviso)
  const [erroAcao, setErroAcao] = useState(null)
  const [alvo, setAlvo] = useState(null)
  const queryClient = useQueryClient()

  const conteudosQuery = useQuery({
    queryKey: ['conteudos-admin'],
    queryFn: listarConteudosAdmin,
  })

  const excluir = useMutation({
    mutationFn: excluirConteudo,
    onSuccess: async () => {
      setAlvo(null)
      setErroAcao(null)
      setSucesso('Conteúdo excluído.')
      await queryClient.invalidateQueries({ queryKey: ['conteudos-admin'] })
      await queryClient.invalidateQueries({ queryKey: ['conteudos'] })
    },
    onError: (erro) => {
      setSucesso(null)
      setErroAcao(mensagemBanco(erro, 'Não foi possível excluir o conteúdo.'))
    },
  })

  const conteudos = conteudosQuery.data ?? []

  return (
    <Pagina
      titulo="Conteúdos"
      descricao="Materiais do curso. O aluno só vê o conteúdo depois de se matricular."
      acao={<Link to="/admin/conteudos/novo" className="btn-acao">Novo conteúdo</Link>}
    >
      {erroAcao ? <p className="text-terracota" role="alert">{erroAcao}</p> : null}
      <EstadoRemoto
        carregando={conteudosQuery.isPending}
        erro={conteudosQuery.isError ? 'Não foi possível carregar os conteúdos.' : null}
        sucesso={sucesso}
        vazio={!conteudosQuery.isPending && !conteudosQuery.isError && conteudos.length === 0 ? 'Nenhum conteúdo cadastrado.' : ''}
        onTentar={() => conteudosQuery.refetch()}
      >
        <ul className="flex flex-col gap-3">
          {conteudos.map((conteudo) => (
            <li key={conteudo.id_conteudo} className="painel p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Selo>Ordem {conteudo.ordem}</Selo>
                <Selo tom="marca">{rotuloDe(TIPOS_CONTEUDO, conteudo.tipo)}</Selo>
              </div>
              <h2 className="mt-3 text-xl font-semibold">{conteudo.titulo}</h2>
              <p className="mt-1 text-tinta/80">{conteudo.cursos?.titulo ?? 'Curso removido'}</p>
              <p className="mt-2 line-clamp-2">
                {conteudo.descricao?.trim() ? conteudo.descricao : 'Sem descrição.'}
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Link to={`/admin/conteudos/${conteudo.id_conteudo}`} className="btn-secundario">Editar</Link>
                <button
                  type="button"
                  className="btn-perigo"
                  onClick={() => {
                    setSucesso(null)
                    setErroAcao(null)
                    setAlvo(conteudo)
                  }}
                  disabled={excluir.isPending}
                >
                  Excluir
                </button>
              </div>
              <ConfirmarExclusao
                aberto={alvo?.id_conteudo === conteudo.id_conteudo}
                titulo={`Excluir "${conteudo.titulo}"?`}
                descricao="O material deixa de aparecer para quem está matriculado."
                enviando={excluir.isPending}
                onConfirmar={() => excluir.mutate(conteudo.id_conteudo)}
                onCancelar={() => setAlvo(null)}
              />
            </li>
          ))}
        </ul>
      </EstadoRemoto>
    </Pagina>
  )
}
