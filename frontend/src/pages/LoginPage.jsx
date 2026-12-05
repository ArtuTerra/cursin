import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

function destinoAposLogin(next, perfil) {
  if (next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/login')) {
    return next
  }
  return perfil === 'admin' ? '/admin/cursos' : '/cursos'
}

function mensagemCredencial(falha) {
  const texto = falha?.message ?? ''
  if (/invalid login credentials/i.test(texto)) return 'E-mail ou senha incorretos.'
  if (/failed to fetch|networkerror|load failed/i.test(texto)) {
    return 'Não foi possível falar com o Supabase. Confira a rede e as variáveis do .env.'
  }
  if (/email not confirmed/i.test(texto)) {
    return 'E-mail ainda não confirmado. No Supabase, deixe Confirm email desligado para entrar na hora.'
  }
  if (/already registered/i.test(texto)) return 'Esse e-mail já está cadastrado. Entre com a senha.'
  if (texto) return texto
  return 'Não foi possível concluir. Tente de novo.'
}

export default function LoginPage() {
  const { session, perfil, carregando, erroPerfil, configurado, entrar, cadastrar, sair } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const next = params.get('next')
  const [avisoSaida] = useState(() => {
    const doState = typeof location.state?.aviso === 'string' ? location.state.aviso : ''
    let guardado = ''
    try {
      guardado = sessionStorage.getItem('cursin.avisoSaida') || ''
      if (guardado) sessionStorage.removeItem('cursin.avisoSaida')
    } catch {
      guardado = ''
    }
    return doState || guardado || null
  })
  const erroRef = useRef(null)
  const encerrouPerfil = useRef(false)

  const [modo, setModo] = useState('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState(null)
  const [avisoEmail, setAvisoEmail] = useState(null)
  const [avisoPerfil, setAvisoPerfil] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const mensagemPerfil = session && erroPerfil
    ? 'Não foi possível ler o perfil. Confira se database/schema.sql rodou no Supabase. A sessão foi encerrada.'
    : null
  const textoErro = erro || avisoPerfil || mensagemPerfil

  useEffect(() => {
    if (!textoErro || !erroRef.current) return
    erroRef.current.focus()
  }, [textoErro])

  useEffect(() => {
    if (!session) encerrouPerfil.current = false
  }, [session])

  useEffect(() => {
    if (carregando || !session || !perfil) return undefined
    navigate(destinoAposLogin(next, perfil.perfil), { replace: true })
    return undefined
  }, [carregando, session, perfil, next, navigate])

  useEffect(() => {
    if (carregando || !session || !erroPerfil || encerrouPerfil.current) return undefined
    encerrouPerfil.current = true
    sair()
      .then(() => {
        setAvisoPerfil('Não foi possível ler o perfil. Confira se database/schema.sql rodou no Supabase. A sessão foi encerrada.')
      })
      .catch(() => {
        setAvisoPerfil('Não foi possível ler o perfil. Confira se database/schema.sql rodou no Supabase. Não consegui encerrar a sessão; tente de novo.')
      })
    return undefined
  }, [carregando, session, erroPerfil, sair])

  function trocarModo(proximo) {
    setModo(proximo)
    setErro(null)
    setAvisoEmail(null)
  }

  async function aoEnviar(event) {
    event.preventDefault()
    setErro(null)
    setAvisoEmail(null)

    const emailLimpo = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      setErro('Informe um e-mail válido.')
      return
    }
    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.')
      return
    }
    if (modo === 'cadastrar' && nome.trim().length === 0) {
      setErro('Informe o nome.')
      return
    }

    setEnviando(true)
    try {
      if (modo === 'cadastrar') {
        const data = await cadastrar(emailLimpo, senha, nome.trim())
        if (!data.session) {
          setAvisoEmail('A conta foi criada, mas o Supabase não devolveu uma sessão. Em Authentication → Providers → Email, deixe Confirm email desligado para entrar na hora.')
          setEnviando(false)
        }
        return
      }
      await entrar(emailLimpo, senha)
    } catch (falha) {
      setErro(mensagemCredencial(falha))
      setEnviando(false)
    }
  }

  if (!configurado) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-12">
        <h1 className="text-4xl text-balance">CursIn</h1>
        <p className="mt-3 text-lg leading-snug">
          Copie <code className="font-semibold">.env.example</code> para <code className="font-semibold">.env</code> e
          preencha <code className="font-semibold">VITE_SUPABASE_URL</code> e{' '}
          <code className="font-semibold">VITE_SUPABASE_PUBLISHABLE_KEY</code> com a chave pública. Não use a service_role.
        </p>
      </main>
    )
  }

  if (carregando && !session) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-12">
        <h1 className="text-4xl text-balance">CursIn</h1>
        <p className="mt-4" role="status">Carregando sessão…</p>
      </main>
    )
  }

  const cadastrando = modo === 'cadastrar'

  return (
    <main className="mx-auto w-full max-w-md px-4 py-12">
      <p className="text-sm font-semibold tracking-wide text-marca uppercase">Plataforma de cursos</p>
      <h1 className="mt-2 text-4xl text-balance">CursIn</h1>
      <p className="mt-3 text-lg leading-snug">
        Entre para ver os cursos e acompanhar suas matrículas. Uma conta nova nasce como aluno.
      </p>

      <form className="painel mt-8 p-5" onSubmit={aoEnviar} noValidate>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Entrar ou cadastrar">
          <button
            type="button"
            className={`${modo === 'entrar' ? 'btn-acao' : 'btn-secundario'} w-full`}
            aria-pressed={modo === 'entrar'}
            onClick={() => trocarModo('entrar')}
          >
            Entrar
          </button>
          <button
            type="button"
            className={`${modo === 'cadastrar' ? 'btn-acao' : 'btn-secundario'} w-full`}
            aria-pressed={modo === 'cadastrar'}
            onClick={() => trocarModo('cadastrar')}
          >
            Cadastrar
          </button>
        </div>

        {cadastrando ? (
          <div className="mt-5">
            <label className="rotulo" htmlFor="nome">Nome</label>
            <input
              id="nome"
              name="nome"
              type="text"
              autoComplete="name"
              required
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              className="campo"
            />
          </div>
        ) : null}

        <div className="mt-4">
          <label className="rotulo" htmlFor="email">E-mail</label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="campo"
          />
        </div>

        <div className="mt-4">
          <label className="rotulo" htmlFor="senha">Senha</label>
          <input
            id="senha"
            name="senha"
            type="password"
            autoComplete={cadastrando ? 'new-password' : 'current-password'}
            minLength={6}
            required
            aria-describedby="senha-ajuda"
            value={senha}
            onChange={(event) => setSenha(event.target.value)}
            className="campo"
          />
          <p id="senha-ajuda" className="mt-1 text-sm text-tinta/70">Mínimo de 6 caracteres.</p>
        </div>

        {avisoSaida ? (
          <p className="mt-4 text-terracota" role="alert">{avisoSaida}</p>
        ) : null}

        {textoErro ? (
          <p
            ref={erroRef}
            id="login-erro"
            tabIndex={-1}
            role="alert"
            className="mt-4 text-terracota outline-none"
          >
            {textoErro}
          </p>
        ) : null}

        {avisoEmail ? (
          <p className="mt-4" role="status">{avisoEmail}</p>
        ) : null}

        <button type="submit" className="btn-acao mt-5 w-full" disabled={enviando && !textoErro}>
          {enviando ? 'Aguarde…' : cadastrando ? 'Cadastrar' : 'Entrar'}
        </button>
      </form>
    </main>
  )
}
