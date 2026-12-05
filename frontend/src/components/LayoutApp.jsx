import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

function classeAba({ isActive }) {
  const base = 'inline-flex min-h-11 items-center rounded-full px-4 font-semibold'
  if (isActive) return `${base} bg-marca text-papel`
  return `${base} text-tinta hover:bg-fundo`
}

export default function LayoutApp() {
  const { perfil, erroPerfil, sair } = useAuth()
  const navigate = useNavigate()
  const [menuAberto, setMenuAberto] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const admin = perfil?.perfil === 'admin'
  const papel = admin ? 'Administrador' : 'Aluno'

  async function aoSair() {
    setSaindo(true)
    try {
      await sair()
      navigate('/login', { replace: true })
    } catch {
      const aviso = 'A rede falhou ao sair. A sessão deste aparelho foi encerrada. Se ela voltar, tente de novo.'
      try {
        sessionStorage.setItem('cursin.avisoSaida', aviso)
      } catch {
        // O login ainda abre; só fica sem o texto guardado.
      }
      setSaindo(false)
      navigate('/login', { replace: true, state: { aviso } })
    }
  }

  function fecharMenu() {
    setMenuAberto(false)
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-linha bg-papel/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <NavLink to="/cursos" className="font-display text-2xl leading-none" onClick={fecharMenu}>
            CursIn
          </NavLink>
          <button
            type="button"
            className="btn-secundario md:hidden"
            aria-expanded={menuAberto}
            aria-controls="menu-principal"
            onClick={() => setMenuAberto((aberto) => !aberto)}
          >
            Menu
          </button>
          <div className="hidden items-center gap-3 md:flex">
            <p className="text-sm">
              {perfil ? `${perfil.nome} · ${papel}` : 'Perfil indisponível'}
            </p>
            <button type="button" className="btn-secundario" onClick={aoSair} disabled={saindo}>
              {saindo ? 'Saindo…' : 'Sair'}
            </button>
          </div>
        </div>
        <nav
          id="menu-principal"
          aria-label="Principal"
          className={`${menuAberto ? 'flex' : 'hidden'} mx-auto w-full max-w-5xl flex-col gap-4 px-4 pb-4 md:flex md:flex-row md:items-center md:justify-between`}
        >
          <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
            <NavLink to="/cursos" end className={classeAba} onClick={fecharMenu}>
              Cursos
            </NavLink>
            <NavLink to="/minhas-matriculas" className={classeAba} onClick={fecharMenu}>
              Minhas matrículas
            </NavLink>
            {admin ? (
              <>
                <span className="px-2 text-sm font-semibold text-tinta/60 md:ml-2">Gestão</span>
                <NavLink to="/admin/cursos" className={classeAba} onClick={fecharMenu}>
                  Cursos
                </NavLink>
                <NavLink to="/admin/turmas" className={classeAba} onClick={fecharMenu}>
                  Turmas
                </NavLink>
                <NavLink to="/admin/conteudos" className={classeAba} onClick={fecharMenu}>
                  Conteúdos
                </NavLink>
                <NavLink to="/admin/matriculas" className={classeAba} onClick={fecharMenu}>
                  Matrículas
                </NavLink>
              </>
            ) : null}
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-linha pt-3 md:hidden">
            <p>{perfil ? `${perfil.nome} · ${papel}` : 'Perfil indisponível'}</p>
            <button type="button" className="btn-secundario" onClick={aoSair} disabled={saindo}>
              {saindo ? 'Saindo…' : 'Sair'}
            </button>
          </div>
        </nav>
        {erroPerfil ? (
          <p className="mx-auto w-full max-w-5xl px-4 pb-3 text-terracota" role="alert">
            Não foi possível ler o perfil. Confira se database/schema.sql rodou no Supabase.
          </p>
        ) : null}
      </header>
      <Outlet />
    </div>
  )
}
