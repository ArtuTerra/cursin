import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

export default function RotaAdmin() {
  const { perfil, erroPerfil, carregando } = useAuth()

  if (carregando) {
    return (
      <main className="px-4 py-8">
        <p role="status">Carregando sessão…</p>
      </main>
    )
  }

  if (erroPerfil) {
    return (
      <main className="mx-auto w-full max-w-xl px-4 py-8">
        <h1 className="text-3xl text-balance">Perfil indisponível</h1>
        <p className="mt-3 text-lg leading-snug text-terracota" role="alert">
          Não foi possível ler o perfil. Confira se database/schema.sql rodou no Supabase.
        </p>
      </main>
    )
  }

  if (perfil?.perfil !== 'admin') {
    return <Navigate to="/cursos" replace />
  }

  return <Outlet />
}
