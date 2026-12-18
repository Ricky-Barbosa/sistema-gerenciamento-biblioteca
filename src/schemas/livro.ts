import { z } from 'zod'
import type { LivroPayload } from '../types'
export const limparIsbn = (v: string) => v.replace(/[-\s]/g, '')
export const isbnValido = (v: string) => {
  const n = limparIsbn(v)
  if (/^\d{9}[\dXx]$/.test(n)) { let s = 0; for (let i = 0; i < 10; i++) s += (n[i].toUpperCase() === 'X' ? 10 : +n[i]) * (10 - i); return s % 11 === 0 }
  if (/^\d{13}$/.test(n)) { let s = 0; for (let i = 0; i < 12; i++) s += +n[i] * (i % 2 ? 3 : 1); return (10 - (s % 10)) % 10 === +n[12] }
  return false
}
// Estado do formulário (strings) — separado dos dados do servidor.
export const livroSchema = z.object({
  titulo: z.string().trim().min(1, 'Informe o título').max(200, 'Máximo de 200 caracteres'),
  autores: z.string().trim().min(1, 'Informe ao menos um autor').max(200, 'Máximo de 200 caracteres'),
  isbn: z.string().trim().refine(v => !v || isbnValido(v), 'ISBN inválido (10 ou 13 dígitos, com dígito verificador correto)'),
  editora: z.string().trim().max(120, 'Máximo de 120 caracteres'),
  anoPublicacao: z.string().trim().refine(v => !v || (/^\d{4}$/.test(v) && +v >= 1000 && +v <= new Date().getFullYear() + 1), 'Informe um ano válido com 4 dígitos'),
  categoria: z.string().trim().max(80, 'Máximo de 80 caracteres'),
  descricao: z.string().trim().max(1000, 'Máximo de 1000 caracteres'),
})
export type LivroFormData = z.infer<typeof livroSchema>
export const toPayload = (d: LivroFormData): LivroPayload => ({ titulo: d.titulo, autores: d.autores, isbn: limparIsbn(d.isbn) || undefined, editora: d.editora || undefined, anoPublicacao: d.anoPublicacao ? +d.anoPublicacao : null, categoria: d.categoria || undefined, descricao: d.descricao || undefined })
