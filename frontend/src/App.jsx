import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import LayoutApp from './components/LayoutApp.jsx'
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx'
import CursoDetalhePage from './pages/CursoDetalhePage.jsx'
import CursosPage from './pages/CursosPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MinhasMatriculasPage from './pages/MinhasMatriculasPage.jsx'
import NaoEncontrada from './pages/NaoEncontrada.jsx'
import RotaPrivada from './routes/RotaPrivada.jsx'

function Entrada() {
  const { session, perfil, carregando, configurado, erroPerfil } = useAuth()

  if (!configurado || erroPerfil || (!carregando && !session)) {
    return <Navigate to="/login" replace />
  }

  if (carregando || !perfil) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-12">
        <p role="status">Carregando sessão…</p>
      </main>
    )
  }

  return <Navigate to="/cursos" replace />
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
              <Route path="/cursos" element={<CursosPage />} />
              <Route path="/cursos/:id" element={<CursoDetalhePage />} />
              <Route path="/minhas-matriculas" element={<MinhasMatriculasPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
