 
import { useState } from 'react'
import { Pencil, UserX, UserCheck } from 'lucide-react'
import type { ClienteLista } from '../services/clienteService'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

import {
  Card,
  Table,
  Badge,
  Loading,
  Alert,
  Modal,
  useAsync
} from '../components/ui'

import { clienteService } from '../services/clienteService'
import { cpfValido, fmtData, maskCpf } from '../utils/format'

const schema = z.object({
  nome: z.string().min(3, 'Informe o nome completo'),
  cpf: z.string().refine(cpfValido, 'CPF inválido'),
  email: z.string().email('E-mail inválido'),
  telefone: z.string().min(10, 'Telefone inválido'),
  dataNascimento: z.string().min(1, 'Informe a data')
})

export default function Clientes() {
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('')
  const [modal, setModal] = useState(false)
  const [msg, setMsg] = useState('')
  const [erro, setErro] = useState('')
  const [clienteEditando, setClienteEditando] = useState<ClienteLista | null>(null)

  const { data, loading, error, reload } = useAsync(
    () => clienteService.listar(busca, status),
    [busca, status]
  )

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema)
  })

  // Salvar cadastro ou edição
  const salvar = handleSubmit(async d => {
    setErro('')

    try {
      if (clienteEditando) {
        await clienteService.atualizar(clienteEditando.id, d)
        setMsg('Cliente atualizado com sucesso.')
      } else {
        await clienteService.criar(d)
        setMsg('Cliente cadastrado com sucesso.')
      }

      setModal(false)
      setClienteEditando(null)
      reset()
      reload()
    } catch (e: any) {
      setErro(e.message)
    }
  })

  // Abrir formulário para editar cliente
  const editarCliente = (c: ClienteLista) => {
    setClienteEditando(c)
    setErro('')

    reset({
      nome: c.nome,
      cpf: c.cpf,
      email: c.email,
      telefone: c.telefone,
      dataNascimento: c.dataNascimento.slice(0, 10)
    })

    setModal(true)
  }

  // Campos do formulário
  const F = (
    n: keyof z.infer<typeof schema>,
    l: string,
    t = 'text'
  ) => (
    <div>
      <label className="text-sm font-medium" htmlFor={n}>
        {l}
      </label>

      <input
        id={n}
        type={t}
        className="inp"
        {...register(n)}
      />

      {errors[n] && (
        <p className="text-xs text-red-600">
          {errors[n]!.message}
        </p>
      )}
    </div>
  )

  return (
    <Card
      title="Clientes"
      action={
        <button
          className="btn"
          onClick={() => {
            setClienteEditando(null)
            setErro('')
            reset()
            setModal(true)
          }}
        >
          Novo cliente
        </button>
      }
    >
      {msg && <Alert tipo="sucesso">{msg}</Alert>}

      {/* Busca e filtro */}
      <div className="my-3 flex flex-wrap gap-2">
        <input
          aria-label="Buscar"
          placeholder="Buscar por nome, CPF ou código"
          className="inp max-w-xs"
          value={busca}
          onChange={e => setBusca(e.target.value)}
        />

        <select
          aria-label="Situação"
          className="inp max-w-[10rem]"
          value={status}
          onChange={e => setStatus(e.target.value)}
        >
          <option value="">Todas</option>
          <option value="ativo">Ativo</option>
          <option value="bloqueado">Bloqueado</option>
          <option value="inativo">Inativo</option>
        </select>
      </div>

      {/* Tabela de clientes */}
      {loading ? (
        <Loading />
      ) : error ? (
        <Alert tipo="erro">{error}</Alert>
      ) : (
        <Table
          rows={data!}
          cols={[
            { h: 'Nome', r: c => c.nome },
            { h: 'CPF', r: c => maskCpf(c.cpf) },
            { h: 'Telefone', r: c => c.telefone },
            { h: 'Cadastro', r: c => fmtData(c.dataCadastro) },
            { h: 'Ativos', r: c => c.emprestimosAtivos },
            { h: 'Advert.', r: c => c.advertencias },
            { h: 'Situação', r: c => <Badge s={c.status} /> },

            {
              h: 'Ações',
              r: c => (
                <div className="flex gap-1">
                  <button
                    aria-label={`Editar ${c.nome}`}
                    title="Editar"
                    className="btn-ghost !p-2"
                    onClick={() => editarCliente(c)}
                  >
                    <Pencil size={15} />
                  </button>

                  {c.status === 'bloqueado' ? (
                    '—'
                  ) : (
                    <button
                      aria-label={
                        c.status === 'inativo'
                          ? `Reativar ${c.nome}`
                          : `Inativar ${c.nome}`
                      }
                      title={c.status === 'inativo' ? 'Reativar' : 'Inativar'}
                      className="btn-ghost !p-2"
                      onClick={async () => {
                        await clienteService.alterarStatus(
                          c.id,
                          c.status === 'inativo' ? 'ativo' : 'inativo'
                        )
                        reload()
                      }}
                    >
                      {c.status === 'inativo' ? (
                        <UserCheck size={15} />
                      ) : (
                        <UserX size={15} />
                      )}
                    </button>
                  )}
                </div>
              )
            }

          ]}
        />
      )}

      {/* Modal de cadastro e edição */}
      <Modal
        open={modal}
        titulo={clienteEditando ? 'Editar cliente' : 'Novo cliente'}
        onClose={() => {
          setModal(false)
          setClienteEditando(null)
          reset()
        }}
      >
        <form
          onSubmit={salvar}
          className="space-y-2"
          noValidate
        >
          {erro && <Alert tipo="erro">{erro}</Alert>}

          {F('nome', 'Nome completo')}
          {F('cpf', 'CPF')}
          {F('email', 'E-mail', 'email')}
          {F('telefone', 'Telefone')}
          {F('dataNascimento', 'Data de nascimento', 'date')}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setModal(false)
                setClienteEditando(null)
                setErro('')
                reset()
              }}
            >
              Cancelar
            </button>

            <button
              className="btn"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Salvando...'
                : clienteEditando
                  ? 'Salvar alterações'
                  : 'Cadastrar cliente'}
            </button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}
