import { api } from './api'; import { env } from '../config/env'; import * as db from './mock/db'; import type { Dashboard } from '../types'
export const dashboardService = {
  async obter(): Promise<Dashboard> {
    if (!env.demo) return (await api.get('/dashboard')).data
    const hoje = new Date().toDateString()
    return { clientes: db.clientes.length, livros: db.livros.length, disponiveis: db.exemplares.filter(e => e.status === 'disponivel').length,
      ativos: db.emprestimos.filter(e => e.status === 'ativo').length, atrasados: db.emprestimos.filter(e => db.statusEfetivo(e) === 'atrasado').length,
      hoje: db.emprestimos.filter(e => e.status === 'ativo' && new Date(e.dataPrevistaDevolucao).toDateString() === hoje).length,
      bloqueados: db.bloqueios.filter(b => b.status === 'ativo' && new Date(b.dataFim) > new Date()).length, advertencias: db.advertencias.length }
  }
}
