import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import LayoutApp from './components/LayoutApp.jsx'
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NaoEncontrada from './pages/NaoEncontrada.jsx'
import RotaPrivada from './routes/RotaPrivada.jsx'

function Entrada() {
  const { session, carregando, configurado } = useAuth()

  if (!configurado || (!carregando && !session)) {
    return <Navigate to="/login" replace />
  }

  if (carregando) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-12">
        <p role="status">Carregando sessão…</p>
      </main>
    )
  }

  return <Navigate to="/cursos" replace />
}

function Inicio() {
  const { perfil } = useAuth()
  const papel = perfil?.perfil === 'admin' ? 'administrador' : 'aluno'

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-4xl text-balance">Olá, {perfil?.nome ?? 'aluno'}</h1>
      <p className="mt-3 text-lg leading-snug">
        Sua sessão está ativa como {papel}. O catálogo de cursos entra na próxima etapa.
      </p>
    </main>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Entrada />} />
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RotaPrivada />}>
            <Route element={<LayoutApp />}>
              <Route path="/cursos" element={<Inicio />} />
            </Route>
          </Route>
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
