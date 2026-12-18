import { useEffect, useState } from 'react'; import { Plus, Pencil, Trash2, Search, Loader2 } from 'lucide-react'
import { Card, Table, Badge, Loading, Alert, Modal, PageHeader, useAsync } from '../components/ui'; import LivroFormModal from '../components/forms/LivroFormModal'; import { livroService } from '../services/livroService'; import type { Livro } from '../types'
export default function Livros() {
  const [input, setInput] = useState(''); const [busca, setBusca] = useState('')
  useEffect(() => { const t = setTimeout(() => setBusca(input.trim()), 300); return () => clearTimeout(t) }, [input])
  const { data, loading, error, reload } = useAsync(() => livroService.listar(busca), [busca])
  const [form, setForm] = useState<{ open: boolean; livro: Livro | null }>({ open: false, livro: null })
  const [del, setDel] = useState<Livro | null>(null); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [erroDel, setErroDel] = useState('')
  const excluir = async () => { if (!del || busy) return; setBusy(true); setErroDel(''); try { await livroService.excluir(del.id); setMsg(`Livro "${del.titulo}" excluído com sucesso.`); setDel(null); reload() } catch (e: any) { setErroDel(e.message) } finally { setBusy(false) } }
  return <>
    <PageHeader titulo="Livros" sub="Catálogo bibliográfico do acervo" action={<button className="btn" onClick={() => setForm({ open: true, livro: null })}><Plus size={16} />Novo livro</button>} />
    {msg && <Alert tipo="sucesso">{msg}</Alert>}
    <Card>
      <div className="relative mb-4 max-w-sm"><Search size={16} className="pointer-events-none absolute left-3.5 top-3 text-stone-400" /><input aria-label="Buscar livros" placeholder="Título, autor ou ISBN" className="inp pl-10 pr-9" value={input} onChange={e => setInput(e.target.value)} />{loading && !!data && <Loader2 size={16} className="absolute right-3 top-3 animate-spin text-brand" />}</div>
      {loading && !data ? <Loading /> : error ? <Alert tipo="erro">{error}</Alert> : <Table rows={data ?? []} vazio={busca ? `Nenhum livro encontrado para "${busca}".` : 'Nenhum livro cadastrado ainda. Clique em "Novo livro" para começar.'} cols={[
        { h: 'Título', r: l => <b className="text-ink">{l.titulo}</b> }, { h: 'Autor', r: l => l.autores }, { h: 'Categoria', r: l => l.categoria || '—' }, { h: 'ISBN', r: l => l.isbn || '—' }, { h: 'Total', r: l => l.quantidadeTotal }, { h: 'Disp.', r: l => l.disponiveis }, { h: 'Emprest.', r: l => l.quantidadeTotal - (l.disponiveis ?? 0) },
        { h: 'Situação', r: l => l.quantidadeTotal === 0 ? '—' : <Badge s={l.disponiveis ? 'disponivel' : 'emprestado'} /> },
        { h: 'Ações', r: l => <div className="flex gap-1"><button aria-label={`Editar ${l.titulo}`} title="Editar" className="btn-ghost !p-2" onClick={() => setForm({ open: true, livro: l })}><Pencil size={15} /></button><button aria-label={`Excluir ${l.titulo}`} title="Excluir" className="btn-ghost !p-2 !text-red-600 hover:!bg-red-50" onClick={() => { setErroDel(''); setDel(l) }}><Trash2 size={15} /></button></div> }]} />}
    </Card>
    <LivroFormModal open={form.open} livro={form.livro} onClose={() => setForm({ open: false, livro: null })} onSaved={m => { setForm({ open: false, livro: null }); setMsg(m); reload() }} />
    <Modal open={!!del} titulo="Excluir livro" onClose={() => !busy && setDel(null)}>{del && <div className="space-y-4"><p className="text-sm">Deseja realmente excluir <b>{del.titulo}</b> ({del.autores})? Esta ação não pode ser desfeita.</p>{erroDel && <Alert tipo="erro">{erroDel}</Alert>}
      <div className="flex justify-end gap-2"><button className="btn-ghost" disabled={busy} onClick={() => setDel(null)}>Cancelar</button><button className="btn-danger" disabled={busy} onClick={excluir}>{busy ? <><Loader2 size={16} className="animate-spin" />Excluindo…</> : <><Trash2 size={16} />Excluir</>}</button></div></div>}</Modal></>
}
