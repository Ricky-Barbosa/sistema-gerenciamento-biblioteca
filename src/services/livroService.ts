import { api } from './api'; import { env } from '../config/env'; import * as db from './mock/db'; import type { Livro, Exemplar, LivroPayload } from '../types'
export const livroService = {
  async listar(busca = ''): Promise<Livro[]> {
    if (!env.demo) return (await api.get('/livros', { params: { busca } })).data
    return db.livros.map(l => ({ ...l, disponiveis: db.exemplares.filter(e => e.livroId === l.id && e.status === 'disponivel').length }))
      .filter(l => !busca || (l.titulo + l.autores + l.isbn).toLowerCase().includes(busca.toLowerCase()))
  },
  async obter(id: number): Promise<Livro> { if (!env.demo) return (await api.get(`/livros/${id}`)).data; const l = db.livros.find(x => x.id === id); if (!l) throw new Error('Livro não encontrado.'); return l },
  async criar(p: LivroPayload): Promise<Livro> { if (!env.demo) return (await api.post('/livros', p)).data; return db.criarLivro(p) },
  async atualizar(id: number, p: LivroPayload): Promise<Livro> { if (!env.demo) return (await api.put(`/livros/${id}`, p)).data; return db.editarLivro(id, p) },
  async excluir(id: number): Promise<void> { if (!env.demo) { await api.delete(`/livros/${id}`); return } db.excluirLivro(id) },
  async exemplaresDisponiveis(): Promise<(Exemplar & { titulo: string })[]> {
    if (!env.demo) return (await api.get('/exemplares', { params: { status: 'disponivel' } })).data
    return db.exemplares.filter(e => e.status === 'disponivel').map(e => ({ ...e, titulo: db.livros.find(l => l.id === e.livroId)!.titulo }))
  }
}
