import { useEffect, useState } from 'react'; import { useForm } from 'react-hook-form'; import { zodResolver } from '@hookform/resolvers/zod'; import { Loader2, Save } from 'lucide-react'
import { Alert, Modal } from '../ui'; import { livroService } from '../../services/livroService'; import { livroSchema, toPayload, LivroFormData } from '../../schemas/livro'; import type { Livro } from '../../types'
const vazio: LivroFormData = { titulo: '', autores: '', isbn: '', editora: '', anoPublicacao: '', categoria: '', descricao: '' }
const deLivro = (l: Livro): LivroFormData => ({ titulo: l.titulo, autores: l.autores, isbn: l.isbn ?? '', editora: l.editora ?? '', anoPublicacao: l.anoPublicacao ? String(l.anoPublicacao) : '', categoria: l.categoria ?? '', descricao: l.descricao ?? '' })
export default function LivroFormModal({ open, livro, onClose, onSaved }: { open: boolean; livro: Livro | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const [erro, setErro] = useState('')
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<LivroFormData>({ resolver: zodResolver(livroSchema), defaultValues: vazio })
  useEffect(() => { if (open) { setErro(''); reset(livro ? deLivro(livro) : vazio) } }, [open, livro, reset])
  const salvar = handleSubmit(async d => {
    setErro('')
    try { livro ? await livroService.atualizar(livro.id, toPayload(d)) : await livroService.criar(toPayload(d)); onSaved(livro ? 'Livro atualizado com sucesso.' : 'Livro cadastrado com sucesso.') }
    catch (e: any) { setErro(e.message) } // mantém os dados preenchidos
  })
  const C = (n: keyof LivroFormData, l: string, o: { req?: boolean; ph?: string; area?: boolean; cls?: string } = {}) => <div className={o.cls}><label htmlFor={`lv-${n}`} className="mb-1 block text-sm font-medium">{l}{o.req && <span className="text-red-600"> *</span>}</label>
    {o.area ? <textarea id={`lv-${n}`} rows={3} className="inp" aria-invalid={!!errors[n]} {...register(n)} /> : <input id={`lv-${n}`} className="inp" placeholder={o.ph} aria-invalid={!!errors[n]} {...register(n)} />}
    {errors[n] && <p className="mt-1 text-xs text-red-600" role="alert">{errors[n]!.message}</p>}</div>
  return <Modal open={open} largo titulo={livro ? 'Editar livro' : 'Novo livro'} onClose={() => !isSubmitting && onClose()}>
    <form onSubmit={salvar} noValidate className="space-y-4">{erro && <Alert tipo="erro">{erro}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">{C('titulo', 'Título', { req: true, cls: 'sm:col-span-2' })}{C('autores', 'Autor(es)', { req: true })}{C('isbn', 'ISBN', { ph: '978-85-359-1166-4' })}{C('editora', 'Editora')}{C('anoPublicacao', 'Ano de publicação', { ph: 'AAAA' })}{C('categoria', 'Categoria / gênero', { cls: 'sm:col-span-2' })}{C('descricao', 'Descrição', { area: true, cls: 'sm:col-span-2' })}</div>
      <div className="flex justify-end gap-2 border-t border-plum/10 pt-4"><button type="button" className="btn-ghost" disabled={isSubmitting} onClick={onClose}>Cancelar</button>
        <button className="btn" disabled={isSubmitting}>{isSubmitting ? <><Loader2 size={16} className="animate-spin" />Salvando…</> : <><Save size={16} />{livro ? 'Salvar alterações' : 'Cadastrar livro'}</>}</button></div></form></Modal>
}
