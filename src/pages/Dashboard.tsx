
import { Link } from 'react-router-dom'
import { Users, BookOpen, BookCheck, ArrowRightLeft, Clock, CalendarCheck, Ban, AlertTriangle, UserPlus, BookPlus, PlusCircle, LucideIcon } from 'lucide-react'
import { Card, Loading, Alert, Table, Badge, StatCard, PageHeader, useAsync } from '../components/ui'
import { dashboardService } from '../services/dashboardService'
import { emprestimoService } from '../services/emprestimoService'
import { fmtData } from '../utils/format'
import type { Dashboard as D } from '../types'

const L: [keyof D, string, LucideIcon, 'navy' | 'green' | 'red' | 'amber'][] = [
  ['clientes', 'Clientes', Users, 'navy'],
  ['livros', 'Títulos', BookOpen, 'navy'],
  ['disponiveis', 'Exemplares disponíveis', BookCheck, 'green'],
  ['ativos', 'Empréstimos ativos', ArrowRightLeft, 'green'],
  ['atrasados', 'Atrasados', Clock, 'red'],
  ['hoje', 'Devoluções hoje', CalendarCheck, 'amber'],
  ['bloqueados', 'Clientes bloqueados', Ban, 'red'],
  ['advertencias', 'Advertências', AlertTriangle, 'amber']
]

export default function Dashboard() {
  const d = useAsync(() => dashboardService.obter())
  const e = useAsync(() => emprestimoService.listar())

  if (d.loading) return <Loading />
  if (d.error) return <Alert tipo="erro">{d.error}</Alert>

  // Empréstimos atrasados: prioriza os que estão atrasados há mais tempo
  const atr = (e.data ?? [])
    .filter(x => x.status === 'atrasado')
    .sort((a, b) =>
      new Date(a.dataPrevistaDevolucao).getTime() -
      new Date(b.dataPrevistaDevolucao).getTime()
    )
    .slice(0, 5)

  // Últimos cinco empréstimos
  const recentes = (e.data ?? []).slice(0, 5)

  return <>
    <PageHeader
      titulo="Visão geral"
      sub="Acompanhe o movimento da biblioteca"
      action={
        <div className="flex flex-wrap gap-2">
          <Link className="btn-ghost" to="/clientes"><UserPlus size={16} />Cliente</Link>
          <Link className="btn-ghost" to="/livros"><BookPlus size={16} />Livro</Link>
          <Link className="btn" to="/emprestimos"><PlusCircle size={16} />Novo empréstimo</Link>
        </div>
      }
    />

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {L.map(([k, t, I, tom]) =>
        <StatCard key={k} label={t} value={d.data![k]} icon={I} tom={tom} />
      )}
    </div>

    <Card title="Empréstimos atrasados">
      <Table
        rows={atr}
        vazio="Nenhum empréstimo atrasado"
        cols={[
          { h: 'Cliente', r: x => <b className="text-ink">{x.cliente}</b> },
          { h: 'Livro', r: x => x.livro },
          { h: 'Previsto', r: x => fmtData(x.dataPrevistaDevolucao) },
          { h: 'Atraso', r: x => <span className="font-semibold text-red-600">{x.atraso} dia(s)</span> },
          { h: 'Status', r: x => <Badge s={x.status} /> }
        ]}
      />

      <div className="mt-4 flex justify-end">
        <Link
          to="/emprestimos"
          className="text-sm font-semibold text-plum hover:underline"
        >
          Ver todos os atrasados
        </Link>
      </div>
    </Card>

    <Card title="Últimos empréstimos">
      <Table
        rows={recentes}
        cols={[
          { h: 'Cliente', r: x => <b className="text-ink">{x.cliente}</b> },
          { h: 'Livro', r: x => x.livro },
          { h: 'Data', r: x => fmtData(x.dataEmprestimo) },
          { h: 'Status', r: x => <Badge s={x.status} /> }
        ]}
      />

      <div className="mt-4 flex justify-end">
        <Link
          to="/emprestimos"
          className="text-sm font-semibold text-plum hover:underline"
        >
          Ver todos os empréstimos
        </Link>
      </div>
    </Card>
  </>
}
