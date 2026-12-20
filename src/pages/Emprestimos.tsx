import { RotateCcw } from 'lucide-react';
import { useState } from 'react'; import { Card, Table, Badge, Loading, Alert, Modal, useAsync } from '../components/ui'
import { emprestimoService, EmprestimoView } from '../services/emprestimoService'; import { clienteService } from '../services/clienteService'; import { livroService } from '../services/livroService'; import { addDias, fmtData, fmtDataHora } from '../utils/format'
export default function Emprestimos() {
  const lista = useAsync(() => emprestimoService.listar()); const cli = useAsync(() => clienteService.listar()); const ex = useAsync(() => livroService.exemplaresDisponiveis()); const prazo = useAsync(() => emprestimoService.prazoPadrao())
  const [cid, setCid] = useState(0); const [buscaCliente, setBuscaCliente] = useState(''); const [buscaDevolucao, setBuscaDevolucao] = useState(''); const [buscaExemplar, setBuscaExemplar] = useState(''); const [mostrarClientes, setMostrarClientes] = useState(false); const [sel, setSel] = useState<number[]>([]); const [msg, setMsg] = useState(''); const [erro, setErro] = useState(''); const [busy, setBusy] = useState(false); const [dev, setDev] = useState<EmprestimoView | null>(null);
  const [estadoDevolucao, setEstadoDevolucao] = useState<'novo' | 'bom' | 'regular' | 'danificado'>('bom');
  const [observacaoDevolucao, setObservacaoDevolucao] = useState(''); 
  const c = cli.data?.find(x => x.id === cid);
  const clientesFiltrados = cli.data?.filter(x => {
  const termo = buscaCliente.toLowerCase().trim();
  const cpf = buscaCliente.replace(/\D/g, '');

  return x.nome.toLowerCase().includes(termo) ||
    (cpf !== '' && x.cpf.replace(/\D/g, '').includes(cpf));
  }) ?? [];
  const exemplaresFiltrados = ex.data?.filter(e => {
  const termo = buscaExemplar.toLowerCase().trim();

  return e.titulo.toLowerCase().includes(termo) ||
    e.codigoPatrimonio.toLowerCase().includes(termo);
  }) ?? [];
  
  const emprestimosFiltrados = lista.data?.filter(e =>
  e.cliente.toLowerCase().includes(buscaDevolucao.toLowerCase().trim())
) ?? [];
  const refresh = () => { lista.reload(); ex.reload(); cli.reload() }
  const confirmar = async () => { if (busy) return; setBusy(true); setErro(''); setMsg(''); try { await emprestimoService.criar(cid, sel); setMsg('Empréstimo registrado.'); setSel([]); refresh() } catch (e: any) { setErro(e.message) } finally { setBusy(false) } }
  const devolver = async () => {
  if (busy || !dev) return;

  setBusy(true);
  setErro('');

  try {
    await emprestimoService.devolver(
      dev.id,
      estadoDevolucao,
      observacaoDevolucao
    );

    setMsg(
      dev.atraso > 0
        ? 'Devolução registrada. Advertência aplicada por atraso.'
        : 'Devolução registrada.'
    );

    setObservacaoDevolucao('');
    setEstadoDevolucao('bom');

    refresh();
  } catch (e: any) {
    setErro(e.message);
  } finally {
    setBusy(false);
    setDev(null);
  }
};
  return <><Card title="Registrar empréstimo">
    {msg && <Alert tipo="sucesso">{msg}</Alert>}{erro && <Alert tipo="erro">{erro}</Alert>}
    <div className="mt-3 grid gap-3 md:grid-cols-2">
  <div className="relative">
  <label htmlFor="busca-cliente" className="text-sm font-medium">Cliente</label>

  <input
    id="busca-cliente"
    className="inp"
    placeholder="Pesquisar por nome ou CPF..."
    value={c && !mostrarClientes ? c.nome : buscaCliente}
    onFocus={() => {
      setMostrarClientes(true);
      setBuscaCliente('');
    }}
    onChange={e => {
      setBuscaCliente(e.target.value);
      setCid(0);
      setMostrarClientes(true);
    }}
  />

  {mostrarClientes && buscaCliente.trim() !== '' && (
    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-stone-200 bg-white shadow-lg">
      {clientesFiltrados.length > 0 ? clientesFiltrados.map(x => (
        <button
          key={x.id}
          type="button"
          className="block w-full px-3 py-2 text-left text-sm hover:bg-stone-100"
          onClick={() => {
            setCid(x.id);
            setBuscaCliente('');
            setMostrarClientes(false);
          }}
        >
          <span className="font-medium">{x.nome}</span>
          <span className="ml-2 text-stone-500">({x.status})</span>
        </button>
      )) : (
        <p className="px-3 py-2 text-sm text-stone-500">
          Nenhum cliente encontrado.
        </p>
      )}
    </div>
  )}

  {c && c.status !== 'ativo' && (
    <p className="mt-1 text-sm text-red-600">
      Cliente {c.status}: não pode retirar livros.
    </p>
  )}
</div>
<div className="relative">
  <label htmlFor="busca-exemplar" className="text-sm font-medium">
    Exemplares disponíveis
  </label>

  <input
    id="busca-exemplar"
    className="inp"
    placeholder="Pesquisar por livro ou patrimônio..."
    value={buscaExemplar}
    onChange={e => setBuscaExemplar(e.target.value)}
  />

  {buscaExemplar.trim() !== '' && (
    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-stone-200 bg-white shadow-lg">
      {exemplaresFiltrados.length > 0 ? exemplaresFiltrados.map(e => (
        <button
          key={e.id}
          type="button"
          className="block w-full px-3 py-2 text-left text-sm hover:bg-stone-100"
          disabled={sel.includes(e.id)}
          onClick={() => {
            if (sel.length >= 3) {
              setErro('O limite é de 3 livros por empréstimo.');
              return;
            }

            setSel(s => [...s, e.id]);
            setBuscaExemplar('');
            setErro('');
          }}
        >
          {e.titulo} — {e.codigoPatrimonio}
          {sel.includes(e.id) && ' (Selecionado)'}
        </button>
      )) : (
        <p className="px-3 py-2 text-sm text-stone-500">
          Nenhum exemplar encontrado.
        </p>
      )}
    </div>
  )}

  {sel.length > 0 && (
    <div className="mt-3 space-y-2">
      <p className="text-sm font-medium">Exemplares selecionados ({sel.length})</p>

      {sel.map(id => {
        const exemplar = ex.data?.find(e => e.id === id);

        return exemplar ? (
          <div key={id} className="flex items-center justify-between rounded-lg bg-stone-100 px-3 py-2 text-sm">
            <span>{exemplar.titulo} — {exemplar.codigoPatrimonio}</span>

            <button
              type="button"
              className="font-medium text-red-600 hover:underline"
              onClick={() => setSel(s => s.filter(i => i !== id))}
            >
              Remover
            </button>
          </div>
        ) : null;
      })}
    </div>
  )}
</div>
    </div>
    <p className="mt-2 text-sm text-stone-600">Prazo padrão: {prazo.data ?? '…'} dias • Devolução prevista: <b>{prazo.data ? fmtData(addDias(new Date().toISOString(), prazo.data)) : '—'}</b></p>
    <button className="btn mt-3" disabled={!c || c.status !== 'ativo' || !sel.length || busy} onClick={confirmar}>Confirmar empréstimo</button></Card>
  <Card title="Empréstimos e devoluções">
  <div className="mb-3">
    <input
      className="inp"
      placeholder="Pesquisar pelo nome do cliente..."
      value={buscaDevolucao}
      onChange={e => setBuscaDevolucao(e.target.value)}
    />
  </div>

  {lista.loading ? <Loading /> : lista.error ? <Alert tipo="erro">{lista.error}</Alert> : <Table rows={emprestimosFiltrados}
  cols={[{ h: 'Cliente', r: e => e.cliente }, { h: 'Livro', r: e => e.livro }, { h: 'Exemplar', r: e => e.exemplar }, { h: 'Retirada', r: e => fmtDataHora(e.dataEmprestimo) }, { h: 'Previsto', r: e => fmtData(e.dataPrevistaDevolucao) }, { h: 'Devolvido', r: e => fmtDataHora(e.dataDevolucao) }, { h: 'Atraso', r: e => e.atraso ? `${e.atraso} d` : '—' }, { h: 'Status', r: e => <Badge s={e.status} /> },
    { h: 'Ação', r: e => e.status === 'devolvido' ? '—' : <button type="button" title="Registrar devolução" className="btn-ghost !p-2" onClick={() => setDev(e)}>Devolver</button> }]} />}</Card>
  <Modal
  open={!!dev}
  titulo="Confirmar devolução"
  onClose={() => {
  if (!busy) setDev(null);}}>
  {dev && <>
    <p className="text-sm">{dev.livro} — {dev.cliente}</p>

    {dev.atraso > 0 && (
      <Alert tipo="erro">
        Atraso de {dev.atraso} dia(s): será registrada uma advertência.
      </Alert>
    )}

    <div className="mt-4 space-y-3">
      <div>
        <label className="mb-1 block text-sm font-medium">
          Estado físico do exemplar
        </label>

        <select
          className="inp"
          value={estadoDevolucao}
          onChange={e => setEstadoDevolucao(e.target.value as typeof estadoDevolucao)}
        >
          <option value="novo">Novo</option>
          <option value="bom">Bom</option>
          <option value="regular">Regular</option>
          <option value="danificado">Danificado</option>
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Observação (opcional)
        </label>

        <textarea
          className="inp"
          rows={3}
          maxLength={2000}
          placeholder="Descreva alguma alteração ou dano observado..."
          value={observacaoDevolucao}
          onChange={e => setObservacaoDevolucao(e.target.value)}
        />
      </div>
    </div>

    <div className="flex justify-end gap-2 pt-4">
      <button
          className="btn-ghost"
          onClick={() => {
            setDev(null);
            setEstadoDevolucao('bom');
            setObservacaoDevolucao('');
          }}
        >
          Cancelar
        </button>

      <button className="btn" disabled={busy} onClick={devolver}>
        Confirmar devolução
      </button>
    </div>
  </>}
</Modal></>
}
