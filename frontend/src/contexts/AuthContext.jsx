import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { buscarPerfil, cadastrar, entrar, sair as sairNoSupabase } from '../services/auth.js'
import { supabase, supabaseConfigurado } from '../services/supabase.js'

// Context da sessão: login, perfil e sair ficam aqui. A tela lê com useAuth.
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [carregando, setCarregando] = useState(() => Boolean(supabase))
  const [erroPerfil, setErroPerfil] = useState(null)
  const perfilResolvidoPara = useRef(null)

  useEffect(() => {
    if (!supabase) return undefined

    let ativo = true
    let geracao = 0
    let ciclo = 0

    function limparSessao() {
      perfilResolvidoPara.current = null
      setSession(null)
      setPerfil(null)
      setErroPerfil(null)
      setCarregando(false)
    }

    async function sincronizar(proxima, erroSessao) {
      const atual = ++geracao
      if (!ativo) return

      if (erroSessao) {
        perfilResolvidoPara.current = null
        setSession(null)
        setPerfil(null)
        setErroPerfil(erroSessao)
        setCarregando(false)
        return
      }

      const sessao = proxima ?? null
      setSession(sessao)

      const uid = sessao?.user?.id ?? null
      if (!uid) {
        limparSessao()
        return
      }

      // Token renovado não busca de novo: senão a rota pisca "Carregando sessão…".
      if (perfilResolvidoPara.current === uid) {
        setCarregando(false)
        return
      }

      setCarregando(true)
      try {
        const dados = await buscarPerfil(uid)
        if (!ativo || atual !== geracao) return
        setPerfil(dados)
        setErroPerfil(null)
        perfilResolvidoPara.current = uid
      } catch (erro) {
        if (!ativo || atual !== geracao) return
        setPerfil(null)
        // O schema pode não ter rodado: a rota admin mostra o que conferir.
        setErroPerfil(erro)
        perfilResolvidoPara.current = uid
      } finally {
        if (ativo && atual === geracao) setCarregando(false)
      }
    }

    supabase.auth.getSession().then(({ data, error }) => {
      sincronizar(data?.session ?? null, error ?? null)
    })

    const { data } = supabase.auth.onAuthStateChange((evento, proxima) => {
      // getSession já leu a sessão gravada. INITIAL_SESSION repetiria o mesmo instante.
      if (evento === 'INITIAL_SESSION') return
      const este = ++ciclo
      if (!proxima) {
        if (!ativo) return
        limparSessao()
        return
      }
      // O callback segura o lock do Auth. O fetch do perfil sai dele.
      // Se a sessão mudar antes do tick, este ciclo fica para trás e não restaura a antiga.
      setTimeout(() => {
        if (!ativo || este !== ciclo) return
        sincronizar(proxima, null)
      }, 0)
    })

    return () => {
      ativo = false
      // Cleanup do listener: sem unsubscribe o callback segue depois que o provider sai.
      data.subscription.unsubscribe()
    }
  }, [])

  const sair = useCallback(async () => {
    try {
      await sairNoSupabase()
    } catch (erro) {
      if (supabase) {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
      }
      perfilResolvidoPara.current = null
      setSession(null)
      setPerfil(null)
      setErroPerfil(null)
      throw erro
    }
  }, [])

  const valor = useMemo(
    () => ({
      session,
      perfil,
      carregando,
      erroPerfil,
      configurado: supabaseConfigurado,
      entrar,
      cadastrar,
      sair,
    }),
    [session, perfil, carregando, erroPerfil, sair],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

// useAuth fica neste arquivo de propósito, junto do provider.
// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) {
    throw new Error('useAuth só funciona dentro de AuthProvider.')
  }
  return contexto
}
