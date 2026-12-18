import { ReactNode, useEffect, useRef, useState } from 'react'
import { Loader2, CheckCircle2, AlertCircle, SearchX, ChevronLeft, ChevronRight, LucideIcon } from 'lucide-react'
import { createPortal } from 'react-dom'

const cores: Record<string, string> = { ativo: 'bg-plum-50 text-plum ring-plum/20', disponivel: 'bg-mint text-emerald-900 ring-lime/50', emprestado: 'bg-amber-50 text-amber-800 ring-amber-200', atrasado: 'bg-red-50 text-red-700 ring-red-200', bloqueado: 'bg-red-50 text-red-700 ring-red-200', devolvido: 'bg-mint text-emerald-900 ring-lime/50', inativo: 'bg-stone-100 text-stone-600 ring-stone-200', pendente: 'bg-yellow-50 text-yellow-800 ring-yellow-200', cancelado: 'bg-stone-100 text-stone-600 ring-stone-200' }
export const Badge = ({ s }: { s: string }) => <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${cores[s] ?? 'bg-stone-50 ring-stone-200'}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{s === 'disponivel' ? 'disponível' : s}</span>
export const PageHeader = ({ titulo, sub, action }: { titulo: string; sub?: string; action?: ReactNode }) => <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold tracking-tight text-ink">{titulo}</h1>{sub && <p className="mt-0.5 text-sm text-stone-500">{sub}</p>}</div>{action}</div>
export const Card = ({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) => <section className="rounded-2xl border border-plum/10 bg-white p-5 shadow-card">{(title || action) && <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-plum" />{title}</h2>{action}</div>}{children}</section>
const tons = { navy: 'bg-plum-50 text-plum', green: 'bg-mint text-brand-dark', red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-600' }
export const StatCard = ({ label, value, icon: I, tom = 'navy' }: { label: string; value: ReactNode; icon: LucideIcon; tom?: keyof typeof tons }) => <div className="group flex items-center gap-4 rounded-2xl border border-plum/10 bg-white p-4 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-lime/60 hover:shadow-md"><div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl transition group-hover:scale-105 ${tons[tom]}`}><I size={22} /></div><div className="min-w-0"><p className="truncate text-xs font-medium uppercase tracking-wide text-stone-500">{label}</p><p className="text-2xl font-bold text-ink">{value}</p></div></div>
export const Alert = ({ tipo, children }: { tipo: 'erro' | 'sucesso'; children: ReactNode }) => { const ok = tipo === 'sucesso'; const I = ok ? CheckCircle2 : AlertCircle; return <div role="alert" className={`anim-pop flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${ok ? 'border-lime/50 bg-mint/60 text-emerald-900' : 'border-red-200 bg-red-50 text-red-700'}`}><I size={18} className="shrink-0" />{children}</div> }
export const Loading = () => <div className="flex items-center justify-center gap-2 p-10 text-stone-500" role="status"><Loader2 className="animate-spin text-brand" size={20} />Carregando…</div>


export function Modal({ open, titulo, onClose, children, largo }: { open: boolean; titulo: string; onClose: () => void; children: ReactNode; largo?: boolean }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    if (open) addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className="anim-fade fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <div className={`anim-pop my-auto max-h-[calc(100vh-2rem)] w-full ${largo ? 'max-w-2xl' : 'max-w-md'} overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl`}>
        <h3 className="mb-4 text-lg font-bold text-ink">{titulo}</h3>
        {children}
      </div>
    </div>,
    document.body
  )
}


export function Table<T>({ cols, rows, vazio = 'Nenhum registro encontrado.', porPagina = 8 }: { cols: { h: string; r: (x: T) => ReactNode }[]; rows: T[]; vazio?: string; porPagina?: number }) {
  const [p, setP] = useState(0); useEffect(() => setP(0), [rows.length])
  if (!rows.length) return <div className="flex flex-col items-center gap-2 py-10 text-stone-400"><span className="grid h-14 w-14 place-items-center rounded-full bg-plum-50 text-plum"><SearchX size={26} /></span><p className="text-sm">{vazio}</p></div>
  const pages = Math.ceil(rows.length / porPagina)
  return <div><div className="overflow-x-auto rounded-xl border border-plum/10"><table className="w-full text-left text-sm"><thead className="bg-[#F3EDF4] text-xs uppercase tracking-wide text-[#6B456C]"><tr>{cols.map(c => <th key={c.h} className="whitespace-nowrap px-4 py-3 font-semibold">{c.h}</th>)}</tr></thead>
    <tbody className="divide-y divide-plum/10">{rows.slice(p * porPagina, (p + 1) * porPagina).map((x, i) => <tr key={i} className="transition-colors duration-150 hover:bg-mint/30">{cols.map(c => <td key={c.h} className="px-4 py-3">{c.r(x)}</td>)}</tr>)}</tbody></table></div>
    {pages > 1 && <div className="flex items-center justify-between pt-3 text-sm text-stone-500"><span>{rows.length} registros</span><div className="flex items-center gap-2"><button aria-label="Página anterior" className="btn-ghost !p-2" disabled={p === 0} onClick={() => setP(p - 1)}><ChevronLeft size={16} /></button><span>{p + 1} / {pages}</span><button aria-label="Próxima página" className="btn-ghost !p-2" disabled={p + 1 >= pages} onClick={() => setP(p + 1)}><ChevronRight size={16} /></button></div></div>}</div>
}
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T>(); const [error, setError] = useState(''); const [loading, setLoading] = useState(true)
  const seq = useRef(0)
  const run = () => { const id = ++seq.current; setLoading(true); setError(''); fn().then(d => id === seq.current && setData(d)).catch(e => id === seq.current && setError(e.message)).finally(() => id === seq.current && setLoading(false)) }
  useEffect(run, deps); return { data, error, loading, reload: run }
}
