import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import EstadoRemoto from '../components/EstadoRemoto.jsx'
import FormularioCurso from '../components/FormularioCurso.jsx'
import Pagina from '../components/Pagina.jsx'
import { mensagemBanco, NIVEIS } from '../lib/rotulos.js'
import { atualizarCurso, buscarCurso, criarCurso } from '../services/cursos.js'

const vazios = {
  titulo: '',
  descricao: '',
  carga_horaria: '',
  nivel: 'iniciante',
  ativo: true,
}

export default function AdminCursoFormPage() {
  const { id } = useParams()
  const editando = Boolean(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [valores, setValores] = useState(vazios)
  const [erro, setErro] = useState('')
  const [aplicado, setAplicado] = useState(null)

  const cursoQuery = useQuery({
    queryKey: ['cursos-admin', id],
    queryFn: () => buscarCurso(id),
    enabled: editando,
  })

  const dados = cursoQuery.data
  if (dados && dados !== aplicado) {
    setAplicado(dados)
    setValores({
      titulo: dados.titulo ?? '',
      descricao: dados.descricao ?? '',
      carga_horaria: dados.carga_horaria ?? '',
      nivel: dados.nivel ?? 'iniciante',
      ativo: dados.ativo !== false,
    })
  }

  const salvar = useMutation({
    mutationFn: (campos) => (editando ? atualizarCurso(id, campos) : criarCurso(campos)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cursos-admin'] })
      await queryClient.invalidateQueries({ queryKey: ['cursos'] })
      navigate('/admin/cursos', {
        state: { sucesso: editando ? 'Curso atualizado.' : 'Curso criado.' },
      })
    },
    onError: (falha) => {
      setErro(mensagemBanco(falha, 'Não foi possível salvar o curso.'))
    },
  })

  function aoMudar(novos) {
    setValores(novos)
    if (erro) setErro('')
  }

  function aoEnviar() {
    const titulo = valores.titulo.trim()
    const carga = Number(valores.carga_horaria)
    if (titulo === '') {
      setErro('Informe o título do curso.')
      return
    }
    if (!Number.isInteger(carga) || carga <= 0) {
      setErro('A carga horária precisa ser um número inteiro maior que zero.')
      return
    }
    if (!NIVEIS.some((item) => item.valor === valores.nivel)) {
      setErro('Escolha o nível do curso.')
      return
    }
    setErro('')
    salvar.mutate({
      titulo,
      descricao: valores.descricao.trim() === '' ? null : valores.descricao.trim(),
      carga_horaria: carga,
      nivel: valores.nivel,
      ativo: Boolean(valores.ativo),
    })
  }

  const carregando = editando && cursoQuery.isLoading
  const sumiu = editando && !cursoQuery.isLoading && (cursoQuery.isError || cursoQuery.data == null)

  return (
    <Pagina titulo={editando ? 'Editar curso' : 'Novo curso'}>
      <EstadoRemoto
        carregando={carregando}
        erro={sumiu ? 'Curso não encontrado.' : null}
        onTentar={editando ? () => cursoQuery.refetch() : undefined}
      >
        <div className="painel max-w-xl p-5">
          <FormularioCurso
            valores={valores}
            onChange={aoMudar}
            onSubmit={aoEnviar}
            enviando={salvar.isPending}
            erro={erro}
          />
        </div>
      </EstadoRemoto>
      <Link
        to="/admin/cursos"
        className="inline-flex min-h-11 items-center self-start font-semibold text-marca underline decoration-marca/40 underline-offset-4"
      >
        Voltar à lista
      </Link>
    </Pagina>
  )
}
