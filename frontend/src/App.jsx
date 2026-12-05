import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import LayoutApp from './components/LayoutApp.jsx'
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx'
import AdminConteudoFormPage from './pages/AdminConteudoFormPage.jsx'
import AdminConteudosPage from './pages/AdminConteudosPage.jsx'
import AdminCursoFormPage from './pages/AdminCursoFormPage.jsx'
import AdminCursosPage from './pages/AdminCursosPage.jsx'
import AdminMatriculasPage from './pages/AdminMatriculasPage.jsx'
import AdminTurmaFormPage from './pages/AdminTurmaFormPage.jsx'
import AdminTurmasPage from './pages/AdminTurmasPage.jsx'
import CursoDetalhePage from './pages/CursoDetalhePage.jsx'
import CursosPage from './pages/CursosPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MinhasMatriculasPage from './pages/MinhasMatriculasPage.jsx'
import NaoEncontrada from './pages/NaoEncontrada.jsx'
import RotaAdmin from './routes/RotaAdmin.jsx'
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

  return <Navigate to={perfil.perfil === 'admin' ? '/admin/cursos' : '/cursos'} replace />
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
              <Route element={<RotaAdmin />}>
                <Route path="/admin/cursos" element={<AdminCursosPage />} />
                <Route path="/admin/cursos/novo" element={<AdminCursoFormPage />} />
                <Route path="/admin/cursos/:id" element={<AdminCursoFormPage />} />
                <Route path="/admin/turmas" element={<AdminTurmasPage />} />
                <Route path="/admin/turmas/novo" element={<AdminTurmaFormPage />} />
                <Route path="/admin/turmas/:id" element={<AdminTurmaFormPage />} />
                <Route path="/admin/conteudos" element={<AdminConteudosPage />} />
                <Route path="/admin/conteudos/novo" element={<AdminConteudoFormPage />} />
                <Route path="/admin/conteudos/:id" element={<AdminConteudoFormPage />} />
                <Route path="/admin/matriculas" element={<AdminMatriculasPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
