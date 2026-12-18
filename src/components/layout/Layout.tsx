import { useEffect, useState } from 'react'; import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LayoutDashboard, Users, BookOpen, ArrowRightLeft, AlertTriangle, Library, PanelLeftClose, PanelLeftOpen, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
const grupos = [['Principal', [['/', 'Dashboard', LayoutDashboard]]], ['Acervo', [['/clientes', 'Clientes', Users], ['/livros', 'Livros', BookOpen], ['/exemplares', 'Exemplares', Library]]], ['Operações', [['/emprestimos', 'Empréstimos e devoluções', ArrowRightLeft]]], ['Controle', [['/advertencias', 'Advertências', AlertTriangle]]]] as const
export default function Layout() {
  const { user, logout } = useAuth(); const [open, setOpen] = useState(true); const [mobile, setMobile] = useState(false); const loc = useLocation()
  useEffect(() => setMobile(false), [loc.pathname]) 
  const full = open || mobile
  return <div className="flex min-h-screen">
    {mobile && <div className="anim-fade fixed inset-0 z-40 bg-ink/40 lg:hidden" onClick={() => setMobile(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex h-screen flex-col border-r border-plum/10 bg-white transition-all duration-300 lg:sticky lg:top-0 lg:translate-x-0 ${mobile ? 'w-72 translate-x-0' : '-translate-x-full'} ${open ? 'lg:w-64' : 'lg:w-[76px]'} shrink-0`}>
      <div className="flex h-16 items-center gap-3 border-b border-plum/10 px-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-plum text-mint"><BookOpen size={20} /></span>{full && <div className="leading-tight"><p className="font-bold text-ink">Biblioteca</p><p className="text-[11px] text-stone-500">Painel do bibliotecário</p></div>}
        <button aria-label="Fechar menu" className="ml-auto lg:hidden" onClick={() => setMobile(false)}><X size={20} /></button></div>
      <nav aria-label="Menu principal" className="flex-1 space-y-4 overflow-y-auto p-3">{grupos.map(([g, itens]) => <div key={g}>{full ? <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-stone-400">{g}</p> : <hr className="mx-2 mb-2 border-plum/10" />}
        <div className="space-y-1">{itens.map(([to, l, I]) => <NavLink key={to} to={to} end={to === '/'} title={l} className={({ isActive }) => `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${isActive ? 'bg-mint text-ink shadow-sm' : 'text-stone-600 hover:bg-plum-50 hover:text-plum'}`}>{({ isActive }) => <>{isActive && <span className="absolute -left-3 h-6 w-1 rounded-r-full bg-brand" />}<I size={19} className={`shrink-0 transition ${isActive ? 'text-plum' : 'group-hover:scale-110'}`} />{full && <span className="truncate">{l}</span>}</>}</NavLink>)}</div></div>)}</nav>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-plum/10 bg-white/85 px-4 backdrop-blur md:px-6">
        <div><button aria-label="Abrir menu" className="btn-ghost !p-2 lg:hidden" onClick={() => setMobile(true)}><Menu size={18} /></button>
          <button aria-label={open ? 'Recolher menu' : 'Expandir menu'} className="btn-ghost hidden !p-2 lg:inline-flex" onClick={() => setOpen(!open)}>{open ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}</button></div>
        <div className="flex items-center gap-3 text-sm">
          <div className="flex items-center gap-2 border-l border-plum/15 pl-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-plum text-sm font-bold text-mint">{user?.nome[0]}</span><div className="hidden leading-tight sm:block"><p className="font-semibold text-ink">{user?.nome}</p><p className="text-xs capitalize text-stone-500">{user?.perfil}</p></div></div>
          <button onClick={logout} className="btn-ghost !px-3"><LogOut size={16} /><span className="hidden sm:inline">Sair</span></button></div>
      </header>
      <main className="mx-auto max-w-7xl space-y-5 p-4 md:p-8"><Outlet /></main>
    </div></div>
}
