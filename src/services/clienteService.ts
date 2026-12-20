import { api } from './api'; import { env } from '../config/env'; import * as db from './mock/db'; import type { Cliente } from '../types'
export type ClienteLista = Cliente & { emprestimosAtivos: number; advertencias: number }
export const clienteService = {
  async listar(busca = '', status = ''): Promise<ClienteLista[]> {
    if (!env.demo) return (await api.get('/clientes', { params: { busca, status } })).data
    return db.clientes.map(c => ({ ...c, status: db.situacaoCliente(c), emprestimosAtivos: db.emprestimos.filter(e => e.clienteId === c.id && e.status === 'ativo').length, advertencias: db.advertencias.filter(a => a.clienteId === c.id).length }))
      .filter(c => (!busca || (c.nome + c.cpf + c.id).toLowerCase().includes(busca.toLowerCase())) && (!status || c.status === status))
  },
  async criar(d: Omit<Cliente, 'id' | 'dataCadastro' | 'status'>): Promise<Cliente> {
    if (!env.demo) return (await api.post('/clientes', d)).data
    if (db.clientes.some(c => c.cpf === d.cpf.replace(/\D/g, ''))) throw new Error('CPF já cadastrado.')
    const c: Cliente = { ...d, cpf: d.cpf.replace(/\D/g, ''), id: db.clientes.length + 1, dataCadastro: new Date().toISOString(), status: 'ativo' }; db.clientes.push(c); return c
  },
  
    async atualizar(id: number, d: Omit<Cliente, 'id' | 'dataCadastro' | 'status'>): Promise<Cliente> {
    if (!env.demo) return (await api.put(`/clientes/${id}`, d)).data

    const cliente = db.clientes.find(c => c.id === id)

    if (!cliente) throw new Error('Cliente não encontrado.')

    const cpf = d.cpf.replace(/\D/g, '')

    if (db.clientes.some(c => c.id !== id && c.cpf === cpf)) {
      throw new Error('CPF já cadastrado.')
    }

    Object.assign(cliente, { ...d, cpf })

    return cliente
  },

  async alterarStatus(id: number, status: 'ativo' | 'inativo') { if (!env.demo) return api.patch(`/clientes/${id}/status`, { status }); db.clientes.find(c => c.id === id)!.status = status }
}
