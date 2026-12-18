export type StatusCliente = 'ativo' | 'bloqueado' | 'inativo'
export interface Cliente { id: number; nome: string; cpf: string; email: string; telefone: string; dataNascimento: string; dataCadastro: string; status: StatusCliente }
export interface Livro { id: number; titulo: string; autores: string; isbn: string; editora: string; anoPublicacao: number; categoriaId: number; categoria?: string; quantidadeTotal: number; disponiveis?: number; descricao?: string }
export type EstadoExemplar = 'novo' | 'bom' | 'regular' | 'danificado'

export interface Exemplar {
  id: number
  livroId: number
  codigoPatrimonio: string
  localizacao: string
  status: 'disponivel' | 'emprestado' | 'indisponivel'
  estado: EstadoExemplar
}
export type StatusEmprestimo = 'ativo' | 'atrasado' | 'devolvido' | 'cancelado'
export interface Emprestimo { id: number; clienteId: number; exemplarId: number; dataEmprestimo: string; dataPrevistaDevolucao: string; dataDevolucao?: string | null; status: StatusEmprestimo; bibliotecario: string }
export interface Advertencia { id: number; clienteId: number; emprestimoId: number; dataRegistro: string; motivo: string }
export interface Bloqueio { id: number; clienteId: number; dataInicio: string; dataFim: string; motivo: string; status: 'ativo' | 'expirado' }
export interface Configuracoes { prazoEmprestimoDias: number; limiteAdvertencias: number; duracaoBloqueioDias: number }
export interface Usuario { id: number; nome: string; perfil: 'bibliotecario' | 'administrador' }
export interface Dashboard { clientes: number; livros: number; disponiveis: number; ativos: number; atrasados: number; hoje: number; bloqueados: number; advertencias: number }
export interface LivroPayload { titulo: string; autores: string; isbn?: string; editora?: string; anoPublicacao?: number | null; categoria?: string; descricao?: string }
