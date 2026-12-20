
import { api } from './api';
import { env } from '../config/env';
import * as db from './mock/db';
import type { Exemplar } from '../types';

export type ExemplarView = Exemplar & {
  titulo: string;
  clienteEmprestimo: string;
};

export interface ExemplarPayload {
  livroId: number;
  localizacao: string;
  estado: Exemplar['estado'];
}
export interface ExemplarEdicaoPayload {
  localizacao: string;
  estado: Exemplar['estado'];
}

export interface DevolucaoHistorico {
  id: number;
  emprestimoId: number;
  estado: Exemplar['estado'];
  observacao: string;
  dataRegistro: string;
  bibliotecario: string;
  cliente: string;
}

export const exemplarService = {
  async listar(busca = ''): Promise<ExemplarView[]> {
    if (!env.demo) {
      return (await api.get('/exemplares', { params: { busca } })).data;
    }

    return db.exemplares
      .map(e => {
        const emprestimo = db.emprestimos.find(
          emp => emp.exemplarId === e.id && emp.status === 'ativo'
        );

        const cliente = emprestimo
          ? db.clientes.find(c => c.id === emprestimo.clienteId)
          : undefined;

        return {
          ...e,
          titulo: db.livros.find(l => l.id === e.livroId)!.titulo,
          clienteEmprestimo: cliente?.nome ?? ''
        };
      })
      .filter(e =>
        !busca ||
        (
          e.titulo +
          e.codigoPatrimonio +
          e.localizacao +
          e.clienteEmprestimo
        ).toLowerCase().includes(busca.toLowerCase())
      );
  },

  async criar(p: ExemplarPayload): Promise<Exemplar> {
    if (!env.demo) {
      return (await api.post('/exemplares', p)).data;
    }

    return db.criarExemplar(p);
  },

  async atualizar(
    id: number,
    p: ExemplarEdicaoPayload
  ): Promise<Exemplar> {
    if (!env.demo) {
      return (await api.put(`/exemplares/${id}`, p)).data;
    }

    return db.editarExemplar(id, p);
  },

  async historico(id: number): Promise<DevolucaoHistorico[]> {
    if (!env.demo) {
      return (await api.get(`/exemplares/${id}/historico`)).data;
    }

    return [];
  }
};
