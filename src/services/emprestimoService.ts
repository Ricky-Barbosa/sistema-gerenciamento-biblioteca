import { api } from './api'; import { env } from '../config/env'; import * as db from './mock/db'; import type { Emprestimo } from '../types'; import { diasAtraso } from '../utils/format'
export type EmprestimoView = Emprestimo & { cliente: string; livro: string; exemplar: string; atraso: number }
export const emprestimoService = {
  async listar(): Promise<EmprestimoView[]> {
    if (!env.demo) return (await api.get('/emprestimos')).data
    return [...db.emprestimos].reverse().map(e => ({ ...e, status: db.statusEfetivo(e), cliente: db.clientes.find(c => c.id === e.clienteId)!.nome, livro: db.livros.find(l => l.id === db.exemplares.find(x => x.id === e.exemplarId)?.livroId)!.titulo, exemplar: db.exemplares.find(x => x.id === e.exemplarId)?.codigoPatrimonio ?? '', atraso: e.status === 'devolvido' ? diasAtraso(e.dataPrevistaDevolucao, e.dataDevolucao!) : diasAtraso(e.dataPrevistaDevolucao) }))
  },
  async criar(clienteId: number, exemplarIds: number[]) { if (!env.demo) return (await api.post('/emprestimos', { clienteId, exemplarIds })).data; return db.emprestar(clienteId, exemplarIds) },
async devolver(
  id: number,
  estado: 'novo' | 'bom' | 'regular' | 'danificado',
  observacao: string
) {
  if (!env.demo) {
    const dados = JSON.stringify({
      estado,
      observacao
    });

    return (
      await api.post(
        `/emprestimos/${id}/devolucao`,
        dados,
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      )
    ).data;
  }

  return db.devolver(id);
},

prazoPadrao: async () =>
  env.demo
    ? db.config.prazoEmprestimoDias
    : (await api.get('/configuracoes')).data.prazoEmprestimoDias as number

}