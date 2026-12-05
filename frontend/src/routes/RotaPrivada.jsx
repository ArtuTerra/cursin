import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

export default function RotaPrivada() {
  const { session, carregando, configurado } = useAuth()
  const location = useLocation()

  if (!configurado) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-12">
        <h1 className="text-3xl text-balance">Supabase sem configuração</h1>
        <p className="mt-3 text-lg leading-snug">
          Copie <code className="font-semibold">.env.example</code> para <code className="font-semibold">.env</code> e
          preencha <code className="font-semibold">VITE_SUPABASE_URL</code> e{' '}
          <code className="font-semibold">VITE_SUPABASE_PUBLISHABLE_KEY</code> com a chave pública.
        </p>
      </main>
    )
  }

  if (carregando) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-12">
        <p role="status">Carregando sessão…</p>
      </main>
    )
  }

  if (!session) {
    const next = encodeURIComponent(location.pathname)
    return <Navigate to={`/login?next=${next}`} replace />
  }

  return <Outlet />
}
