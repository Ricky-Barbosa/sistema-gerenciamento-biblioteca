// DADOS SIMULADOS — usados apenas com VITE_DEMO_MODE=true. Regras reais ficam no back-end.
import type { LivroPayload, Advertencia, Bloqueio, Cliente, Configuracoes, Emprestimo, Exemplar, Livro } from '../../types'
import { addDias, diasAtraso } from '../../utils/format'
const now = () => new Date().toISOString(); const ago = (d: number) => addDias(now(), -d)
export const config: Configuracoes = { prazoEmprestimoDias: 7, limiteAdvertencias: 3, duracaoBloqueioDias: 15 }
export const clientes: Cliente[] = [
 { id: 1, nome: 'Ana Souza', cpf: '52998224725', email: 'ana@email.com', telefone: '(77) 99999-0001', dataNascimento: '1990-03-10', dataCadastro: ago(200), status: 'ativo' },
 { id: 2, nome: 'Carlos Lima', cpf: '11144477735', email: 'carlos@email.com', telefone: '(77) 99999-0002', dataNascimento: '1985-07-22', dataCadastro: ago(150), status: 'ativo' },
 { id: 3, nome: 'Marina Alves', cpf: '39053344705', email: 'marina@email.com', telefone: '(77) 99999-0003', dataNascimento: '1998-11-02', dataCadastro: ago(90), status: 'inativo' }]
export const livros: Livro[] = [
 { id: 1, titulo: 'Dom Casmurro', autores: 'Machado de Assis', isbn: '9788535911664', editora: 'Companhia das Letras', anoPublicacao: 1899, categoriaId: 1, categoria: 'Romance', quantidadeTotal: 3 },
 { id: 2, titulo: 'Capitães da Areia', autores: 'Jorge Amado', isbn: '9788535914061', editora: 'Companhia das Letras', anoPublicacao: 1937, categoriaId: 1, categoria: 'Romance', quantidadeTotal: 2 },
 { id: 3, titulo: 'Sapiens', autores: 'Yuval Harari', isbn: '9788525432186', editora: 'L&PM', anoPublicacao: 2011, categoriaId: 2, categoria: 'História', quantidadeTotal: 2 }]
export const exemplares: Exemplar[] = livros.flatMap(l =>
  Array.from({ length: l.quantidadeTotal }, (_, i) => ({
    id: l.id * 10 + i,
    livroId: l.id,
    codigoPatrimonio: `PAT-${l.id}${i + 1}`,
    localizacao: `Estante ${l.id}-${i + 1}`,
    status: 'disponivel' as const,
    estado: 'bom' as const
  }))
)
export const emprestimos: Emprestimo[] = [
 { id: 1, clienteId: 2, exemplarId: 10, dataEmprestimo: ago(12), dataPrevistaDevolucao: ago(5), status: 'ativo', bibliotecario: 'Bibliotecário Demo' },
 { id: 2, clienteId: 1, exemplarId: 20, dataEmprestimo: ago(5), dataPrevistaDevolucao: addDias(now(), 2), status: 'ativo', bibliotecario: 'Bibliotecário Demo' }]
exemplares.find(e => e.id === 10)!.status = 'emprestado'; exemplares.find(e => e.id === 20)!.status = 'emprestado'
export const advertencias: Advertencia[] = []
export const bloqueios: Bloqueio[] = []
export const statusEfetivo = (e: Emprestimo) => e.status === 'ativo' && new Date(e.dataPrevistaDevolucao) < new Date() ? 'atrasado' : e.status
export const bloqueioVigente = (cid: number) => bloqueios.find(b => b.clienteId === cid && b.status === 'ativo' && new Date(b.dataFim) > new Date())
export const situacaoCliente = (c: Cliente): Cliente["status"] => c.status === 'inativo' ? 'inativo' : bloqueioVigente(c.id) ? 'bloqueado' : 'ativo'
export function emprestar(clienteId: number, exemplarIds: number[]) {
  const c = clientes.find(x => x.id === clienteId); if (!c || situacaoCliente(c) === 'inativo') throw new Error('Cliente inativo ou inexistente.')
  const b = bloqueioVigente(clienteId); if (b) throw new Error(`Cliente bloqueado até ${new Date(b.dataFim).toLocaleDateString('pt-BR')}.`)
  const ex = exemplarIds.map(id => exemplares.find(e => e.id === id)); if (!ex.length || ex.some(e => !e || e.status !== 'disponivel')) throw new Error('Exemplar indisponível.')
  return ex.map(e => { e!.status = 'emprestado'; const emp: Emprestimo = { id: Math.max(0, ...emprestimos.map(x => x.id)) + 1, clienteId, exemplarId: e!.id, dataEmprestimo: now(), dataPrevistaDevolucao: addDias(now(), config.prazoEmprestimoDias), status: 'ativo', bibliotecario: 'Bibliotecário Demo' }; emprestimos.push(emp); return emp })
}
export function devolver(id: number) {
  const e = emprestimos.find(x => x.id === id); if (!e || e.status === 'devolvido') throw new Error('Empréstimo não encontrado ou já devolvido.')
  const atraso = diasAtraso(e.dataPrevistaDevolucao); e.dataDevolucao = now(); e.status = 'devolvido'; exemplares.find(x => x.id === e.exemplarId)!.status = 'disponivel'
  if (atraso > 0 && !advertencias.some(a => a.emprestimoId === id)) {
    advertencias.push({ id: advertencias.length + 1, clienteId: e.clienteId, emprestimoId: id, dataRegistro: now(), motivo: `Devolução com ${atraso} dia(s) de atraso` })
    const n = advertencias.filter(a => a.clienteId === e.clienteId).length
    if (n % config.limiteAdvertencias === 0 && !bloqueioVigente(e.clienteId)) bloqueios.push({ id: bloqueios.length + 1, clienteId: e.clienteId, dataInicio: now(), dataFim: addDias(now(), config.duracaoBloqueioDias), motivo: `${n} advertências acumuladas`, status: 'ativo' })
  }
  return e
}
// --- CRUD de livros (simulado). Livro = obra; exemplares são cadastrados à parte. ---
const catId = (c?: string) => !c ? 0 : (livros.find(l => l.categoria === c)?.categoriaId ?? Math.max(0, ...livros.map(l => l.categoriaId)) + 1)
const semIsbnDuplicado = (isbn: string | undefined, ignorar?: number) => { if (isbn && livros.some(l => l.isbn === isbn && l.id !== ignorar)) throw new Error('Já existe um livro cadastrado com este ISBN.') }
export function criarLivro(p: LivroPayload): Livro {
  semIsbnDuplicado(p.isbn)
  const l: Livro = { id: Math.max(0, ...livros.map(x => x.id)) + 1, titulo: p.titulo, autores: p.autores, isbn: p.isbn ?? '', editora: p.editora ?? '', anoPublicacao: p.anoPublicacao ?? 0, categoriaId: catId(p.categoria), categoria: p.categoria ?? '', descricao: p.descricao ?? '', quantidadeTotal: 0 }
  livros.push(l); return l
}
export function editarLivro(id: number, p: LivroPayload): Livro {
  const l = livros.find(x => x.id === id); if (!l) throw new Error('Livro não encontrado.')
  semIsbnDuplicado(p.isbn, id)
  Object.assign(l, { titulo: p.titulo, autores: p.autores, isbn: p.isbn ?? '', editora: p.editora ?? '', anoPublicacao: p.anoPublicacao ?? 0, categoriaId: catId(p.categoria), categoria: p.categoria ?? '', descricao: p.descricao ?? '' })
  return l
}
export function excluirLivro(id: number) {
  const i = livros.findIndex(x => x.id === id); if (i < 0) throw new Error('Livro não encontrado.')
  if (emprestimos.some(e => exemplares.find(x => x.id === e.exemplarId)?.livroId === id)) throw new Error('Não é possível excluir: o livro possui empréstimos ou histórico vinculados.')
  for (let k = exemplares.length - 1; k >= 0; k--) if (exemplares[k].livroId === id) exemplares.splice(k, 1)
  livros.splice(i, 1)
}
export function criarExemplar(p: {
  livroId: number;
  localizacao: string;
  estado: Exemplar['estado'];
}): Exemplar {
  const l = livros.find(x => x.id === p.livroId);
  if (!l) throw new Error('Livro não encontrado.');

  const id = Math.max(0, ...exemplares.map(x => x.id)) + 1;

  const base = `PAT-${String(id).padStart(6, '0')}`;
  let codigoPatrimonio = base;
  let sufixo = 1;

  while (exemplares.some(e => e.codigoPatrimonio === codigoPatrimonio)) {
    codigoPatrimonio = `${base}-${sufixo}`;
    sufixo++;
  }

  const e: Exemplar = {
    id,
    livroId: p.livroId,
    codigoPatrimonio,
    localizacao: p.localizacao,
    status: 'disponivel',
    estado: p.estado
  };

  exemplares.push(e);
  l.quantidadeTotal += 1;

  return e;
}

export function editarExemplar(
  id: number,
  p: {
    localizacao: string;
    estado: Exemplar['estado'];
  }
): Exemplar {
  const e = exemplares.find(x => x.id === id);

  if (!e) {
    throw new Error('Exemplar não encontrado.');
  }

  e.localizacao = p.localizacao;
  e.estado = p.estado;

  return e;
}