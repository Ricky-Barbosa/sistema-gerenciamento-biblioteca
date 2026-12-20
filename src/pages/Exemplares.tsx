
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Loader2, History, Pencil } from 'lucide-react';

import {
  Card,
  Table,
  Badge,
  Loading,
  Alert,
  Modal,
  PageHeader,
  useAsync
} from '../components/ui';

import {
  exemplarService,
  type ExemplarView,
  type DevolucaoHistorico
} from '../services/exemplarService';

import { livroService } from '../services/livroService';

const schema = z.object({
  livroId: z.string().min(1, 'Selecione a obra'),
  localizacao: z.string().trim().max(120),
  estado: z.enum(['novo', 'bom', 'regular', 'danificado'])
});

type F = z.infer<typeof schema>;

const nomeEstado = {
  novo: 'Novo',
  bom: 'Bom',
  regular: 'Regular',
  danificado: 'Danificado'
};

export default function Exemplares() {
  const [input, setInput] = useState('');
  const [busca, setBusca] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setBusca(input.trim()), 300);
    return () => clearTimeout(t);
  }, [input]);

  const {
    data,
    loading,
    error,
    reload
  } = useAsync(() => exemplarService.listar(busca), [busca]);

  const livros = useAsync(() => livroService.listar());

  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  const [exemplarEdicao, setExemplarEdicao] =
    useState<ExemplarView | null>(null);

  const [exemplarSelecionado, setExemplarSelecionado] =
    useState<ExemplarView | null>(null);

  const [historico, setHistorico] = useState<DevolucaoHistorico[]>([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [erroHistorico, setErroHistorico] = useState('');
  const [buscaHistorico, setBuscaHistorico] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: {
      livroId: '',
      localizacao: '',
      estado: 'bom'
    }
  });

  const abrirNovo = () => {
    setErro('');
    setMsg('');
    setExemplarEdicao(null);

    reset({
      livroId: '',
      localizacao: '',
      estado: 'bom'
    });

    setOpen(true);
  };

  const abrirEdicao = (exemplar: ExemplarView) => {
    setErro('');
    setMsg('');
    setExemplarEdicao(exemplar);

    reset({
      livroId: String(exemplar.livroId),
      localizacao: exemplar.localizacao,
      estado: exemplar.estado
    });

    setOpen(true);
  };

  const fecharFormulario = () => {
    if (isSubmitting) return;

    setOpen(false);
    setExemplarEdicao(null);
    setErro('');
    reset({
      livroId: '',
      localizacao: '',
      estado: 'bom'
    });
  };

  const salvar = handleSubmit(async d => {
    setErro('');

    try {
      if (exemplarEdicao) {
        await exemplarService.atualizar(exemplarEdicao.id, {
          localizacao: d.localizacao,
          estado: d.estado
        });

        setMsg('Exemplar atualizado com sucesso.');
      } else {
        await exemplarService.criar({
          livroId: +d.livroId,
          localizacao: d.localizacao,
          estado: d.estado
        });

        setMsg('Exemplar cadastrado com sucesso.');
        livros.reload();
      }

      setOpen(false);
      setExemplarEdicao(null);
      reset({
        livroId: '',
        localizacao: '',
        estado: 'bom'
      });

      reload();
    } catch (e: any) {
      setErro(e.message || 'Não foi possível salvar o exemplar.');
    }
  });

  const abrirHistorico = async (exemplar: ExemplarView) => {
    setExemplarSelecionado(exemplar);
    setHistorico([]);
    setBuscaHistorico('');
    setErroHistorico('');
    setCarregandoHistorico(true);

    try {
      const dados = await exemplarService.historico(exemplar.id);
      setHistorico(dados);
    } catch (e: any) {
      setErroHistorico(e.message || 'Não foi possível carregar o histórico.');
    } finally {
      setCarregandoHistorico(false);
    }
  };

  const fecharHistorico = () => {
    if (carregandoHistorico) return;

    setExemplarSelecionado(null);
    setHistorico([]);
    setErroHistorico('');
  };

  const historicoFiltrado = historico.filter(item =>
    item.cliente.toLowerCase().includes(buscaHistorico.trim().toLowerCase())
  );

  return <>
    <PageHeader
      titulo="Exemplares"
      sub="Cada cópia física, com seu próprio código e situação"
      action={
        <button className="btn" onClick={abrirNovo}>
          <Plus size={16} />
          Novo exemplar
        </button>
      }
    />

    {msg && <Alert tipo="sucesso">{msg}</Alert>}

    <Card>
      <div className="relative mb-4 max-w-sm">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-3 text-stone-400"
        />

        <input
          aria-label="Buscar exemplares"
          placeholder="Obra, patrimônio, localização ou pessoa"
          className="inp pl-10"
          value={input}
          onChange={e => setInput(e.target.value)}
        />
      </div>

      {loading && !data ? (
        <Loading />
      ) : error ? (
        <Alert tipo="erro">{error}</Alert>
      ) : (
        <Table
          rows={data ?? []}
          vazio={
            busca
              ? `Nenhum exemplar encontrado para "${busca}".`
              : 'Nenhum exemplar cadastrado ainda.'
          }
          cols={[
            {
              h: 'Patrimônio',
              r: e => <b className="text-ink">{e.codigoPatrimonio}</b>
            },
            {
              h: 'Obra',
              r: e => e.titulo
            },
            {
              h: 'Localização',
              r: e => e.localizacao || '—'
            },
            {
              h: 'Estado',
              r: e => nomeEstado[e.estado]
            },
            {
              h: 'Situação',
              r: e => <Badge s={e.status} />
            },
            {
              h: 'Com quem está?',
              r: e => e.status === 'emprestado'
                ? e.clienteEmprestimo || 'Não identificado'
                : '—'
            },
            {
              h: 'Histórico',
              r: e => (
                <button
                  type="button"
                  className="btn-ghost"
                  title="Consultar histórico de devoluções"
                  aria-label={`Consultar histórico de ${e.codigoPatrimonio}`}
                  onClick={() => abrirHistorico(e)}
                >
                  <History size={14} />
                </button>
              )
            },
            {
              h: 'Ações',
              r: e => (
                <button
                  type="button"
                  className="btn-ghost !p-2"
                  title="Editar exemplar"
                  aria-label={`Editar exemplar ${e.codigoPatrimonio}`}
                  onClick={() => abrirEdicao(e)}
                >
                  <Pencil size={15} />
                </button>
              )
            }
          ]}
        />
      )}
    </Card>

    <Modal
      open={!!exemplarSelecionado}
      titulo="Histórico do exemplar"
      onClose={fecharHistorico}
    >
      {exemplarSelecionado && (
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          <div className="rounded-lg bg-stone-50 p-3 space-y-1">
            <p className="font-semibold text-ink">
              {exemplarSelecionado.titulo}
            </p>

            <p className="text-sm text-stone-600">
              Patrimônio: {exemplarSelecionado.codigoPatrimonio}
            </p>

            <p className="text-sm text-stone-600">
              Estado físico atual:{' '}
              <strong>
                {nomeEstado[exemplarSelecionado.estado]}
              </strong>
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-ink mb-3">
              Registro de devoluções
            </h3>

            <div className="relative mb-4">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-3 text-stone-400"
              />

              <input
                type="text"
                aria-label="Pesquisar devoluções pelo nome do cliente"
                placeholder="Pesquisar pelo nome de quem devolveu..."
                className="inp pl-10"
                value={buscaHistorico}
                onChange={e => setBuscaHistorico(e.target.value)}
              />
            </div>

            {carregandoHistorico ? (
              <Loading />
            ) : erroHistorico ? (
              <Alert tipo="erro">{erroHistorico}</Alert>
            ) : historico.length === 0 ? (
              <p className="text-sm text-stone-500">
                Nenhuma devolução registrada para este exemplar.
              </p>
            ) : historicoFiltrado.length === 0 ? (
              <p className="text-sm text-stone-500">
                Nenhuma devolução encontrada para "{buscaHistorico}".
              </p>
            ) : (
              <div className="space-y-3">
                {historicoFiltrado.map(item => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-stone-200 p-3 space-y-2"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <strong className="text-sm text-ink">
                        {nomeEstado[item.estado]}
                      </strong>

                      <span className="text-xs text-stone-500">
                        {new Date(item.dataRegistro).toLocaleString('pt-BR')}
                      </span>
                    </div>

                    {item.observacao ? (
                      <p className="text-sm text-stone-700">
                        <strong>Observação:</strong> {item.observacao}
                      </p>
                    ) : (
                      <p className="text-sm text-stone-400">
                        Sem observações registradas.
                      </p>
                    )}

                    <p className="text-xs text-stone-500">
                      Registrado por: {item.bibliotecario}
                    </p>

                    <p className="text-xs text-stone-500">
                      Devolvido por: {item.cliente}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>

    <Modal
      open={open}
      titulo={exemplarEdicao ? 'Editar exemplar' : 'Novo exemplar'}
      onClose={fecharFormulario}
    >
      <form onSubmit={salvar} noValidate className="space-y-3">
        {erro && <Alert tipo="erro">{erro}</Alert>}

        {!exemplarEdicao && (
          <div>
            <label
              htmlFor="ex-l"
              className="mb-1 block text-sm font-medium"
            >
              Obra <span className="text-red-600">*</span>
            </label>

            <select
              id="ex-l"
              className="inp"
              {...register('livroId')}
            >
              <option value="">Selecione…</option>

              {livros.data?.map(l => (
                <option key={l.id} value={l.id}>
                  {l.titulo}
                </option>
              ))}
            </select>

            {errors.livroId && (
              <p className="mt-1 text-xs text-red-600">
                {errors.livroId.message}
              </p>
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="ex-o"
            className="mb-1 block text-sm font-medium"
          >
            Localização
          </label>

          <input
            id="ex-o"
            className="inp"
            placeholder="Estante / prateleira"
            {...register('localizacao')}
          />
        </div>

        <div>
          <label
            htmlFor="ex-estado"
            className="mb-1 block text-sm font-medium"
          >
            Estado físico
          </label>

          <select
            id="ex-estado"
            className="inp"
            {...register('estado')}
          >
            <option value="novo">Novo</option>
            <option value="bom">Bom</option>
            <option value="regular">Regular</option>
            <option value="danificado">Danificado</option>
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            className="btn-ghost"
            disabled={isSubmitting}
            onClick={fecharFormulario}
          >
            Cancelar
          </button>

          <button className="btn" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Salvando…
              </>
            ) : (
              exemplarEdicao ? 'Salvar alterações' : 'Cadastrar exemplar'
            )}
          </button>
        </div>
      </form>
    </Modal>
  </>;
}
