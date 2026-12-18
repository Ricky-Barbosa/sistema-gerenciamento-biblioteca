import { api } from './api'; import { env } from '../config/env'; import * as db from './mock/db'
export const advertenciaService = {
  async listar() {
    if (!env.demo) return (await api.get('/advertencias')).data as any[]
    return db.clientes.map(c => ({ cliente: c, total: db.advertencias.filter(a => a.clienteId === c.id).length, motivos: db.advertencias.filter(a => a.clienteId === c.id), bloqueio: db.bloqueioVigente(c.id) })).filter(x => x.total > 0)
  }
}
