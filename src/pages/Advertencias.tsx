import { Card, Table, Badge, Loading, Alert, useAsync } from '../components/ui'; import { advertenciaService } from '../services/advertenciaService'; import { fmtData, fmtDataHora, maskCpf } from '../utils/format'
import { useState } from 'react';
export default function Advertencias() {
  const { data, loading, error } = useAsync(() => advertenciaService.listar())


const [busca, setBusca] = useState('');
const advertenciasFiltradas = data?.filter(x => {
  const termo = busca.toLowerCase().trim();
  const cpf = busca.replace(/\D/g, '');

  return x.cliente.nome.toLowerCase().includes(termo) ||
    (cpf !== '' && x.cliente.cpf.replace(/\D/g, '').includes(cpf));
}) ?? [];

return (
  <Card title="Advertências e bloqueios">
    <div className="mb-3">
      <input
        className="inp"
        placeholder="Pesquisar por nome ou CPF..."
        value={busca}
        onChange={e => setBusca(e.target.value)}
      />
    </div>

    {loading ? <Loading /> : error ? <Alert tipo="erro">{error}</Alert> : (
      <Table
        rows={advertenciasFiltradas}
        vazio="Nenhuma advertência encontrada."
        cols={[
          { h: 'Cliente', r: x => x.cliente.nome },
          { h: 'CPF', r: x => maskCpf(x.cliente.cpf) },
          { h: 'Total', r: x => <span className={x.total >= 3 ? 'font-bold text-red-600' : x.total === 2 ? 'font-bold text-amber-600' : ''}>{x.total}</span> },
          { h: 'Motivos', r: x => x.motivos.map((m: any) => <div key={m.id}>{fmtData(m.dataRegistro)} — {m.motivo} (empr. #{m.emprestimoId})</div>) },
          { h: 'Situação', r: x => x.bloqueio ? <Badge s="bloqueado" /> : <Badge s="ativo" /> },
          { h: 'Fim do bloqueio', r: x => x.bloqueio ? fmtDataHora(x.bloqueio.dataFim) : '—' }
        ]}
      />
    )}
  </Card>
)};
