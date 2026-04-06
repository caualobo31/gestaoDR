'use client'

import { useEffect, useState } from 'react'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { FluxoCaixaChart } from '@/components/dashboard/FluxoCaixaChart'
import { DespesasPorCategoriaChart, DespesasPorMesChart } from '@/components/dashboard/DespesasChart'
import {
  Wallet, Clock, TrendingDown, ArrowDownCircle, RefreshCw,
  CalendarClock, Building2, Zap, TrendingUp, ShoppingCart,
} from 'lucide-react'
import Link from 'next/link'

const fmt = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
const fmtPct = (v: number | null) => v == null ? '—' : `${(v * 100).toFixed(1)}%`
const fmtX = (v: number | null) => v == null ? '—' : `${v.toFixed(2)}x`

interface MetaOp {
  operacaoId: string | null
  operacaoNome: string
  gasto: number; faturamento: number; lucro: number; conversoes: number
}

interface DashboardData {
  kpis: {
    saldoDisponivel: number; saldoRetido: number; saldoTotal: number
    despesasMes: number; despesasCount: number
    saquesPendentes: number; saquesCount: number
    totalRecebido: number; operacoesAtivas: number
    ultimaAtualizacao: string | null
    proximoSaque: { valor: number; data: string | null } | null
  }
  meta: {
    gasto: number; faturamento: number; lucro: number; conversoes: number
    roi: number | null; roas: number | null; cpa: number | null
    porOperacao: MetaOp[]
  }
  historicoFluxo: Array<{ data: string; disponivel: number; retido: number; total: number; entradas: number; saidas: number }>
  despesasPorCategoria: Array<{ categoria: string; valor: number }>
  despesasPorMes: Array<{ mes: string; total: number }>
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/dashboard')
      const json = await res.json()
      setData(json)
      setLastRefresh(new Date())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const kpis = data?.kpis
  const meta = data?.meta

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-[1600px]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-data text-foreground tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Visão financeira consolidada</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            Atualizado às {lastRefresh.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <button onClick={fetchData} disabled={loading}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>
      </div>

      {/* ── Meta Ads — Últimos 30 dias ── */}
      <div>
        <p className="text-xs text-muted-foreground font-medium mb-3 uppercase tracking-widest">Meta Ads — últimos 30 dias</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard title="Gasto em Ads" value={fmt(meta?.gasto ?? 0)} sub="Investimento tráfego pago" icon={Zap} trend="neutral" />
          <KpiCard title="Faturamento Ads" value={fmt(meta?.faturamento ?? 0)} sub="Receita atribuída" icon={TrendingUp} trend="up" highlight />
          <KpiCard title="Lucro Ads" value={fmt(meta?.lucro ?? 0)} sub={`ROI ${fmtPct(meta?.roi ?? null)} · ROAS ${fmtX(meta?.roas ?? null)}`} icon={TrendingUp} trend={meta?.lucro != null && meta.lucro >= 0 ? 'up' : 'down'} />
          <KpiCard title="Conversões" value={String(meta?.conversoes ?? 0)} sub={`CPA ${meta?.cpa != null ? fmt(meta.cpa) : '—'}`} icon={ShoppingCart} trend="neutral" />
        </div>
      </div>

      {/* Por operação */}
      {(meta?.porOperacao?.length ?? 0) > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {meta!.porOperacao.map((op) => {
            const roi = op.gasto > 0 ? op.lucro / op.gasto : null
            return (
              <div key={op.operacaoId} className="bg-card border border-border rounded-xl p-4">
                <p className="text-xs text-muted-foreground font-medium mb-2 truncate">{op.operacaoNome}</p>
                <div className="flex items-end justify-between">
                  <div>
                    <p className={`text-xl font-bold font-data ${op.lucro >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {fmt(op.lucro)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">lucro · {op.conversoes} conv.</p>
                  </div>
                  <div className="text-right text-xs font-data text-muted-foreground space-y-0.5">
                    <p>{fmt(op.gasto)} gasto</p>
                    <p>ROI {fmtPct(roi)}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Financeiro ── */}
      <div>
        <p className="text-xs text-muted-foreground font-medium mb-3 uppercase tracking-widest">Financeiro</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard title="Saldo Disponível" value={fmt(kpis?.saldoDisponivel ?? 0)} sub="Dinheiro na conta" icon={Wallet} trend="up" highlight />
          <KpiCard title="Saldo Retido" value={fmt(kpis?.saldoRetido ?? 0)} sub="Aguardando saque" icon={Clock} trend="neutral" />
          <KpiCard title="Despesas do Mês" value={fmt(kpis?.despesasMes ?? 0)} sub={`${kpis?.despesasCount ?? 0} lançamentos`} icon={TrendingDown} trend="down" />
          <KpiCard title="Saques Pendentes" value={fmt(kpis?.saquesPendentes ?? 0)} sub={`${kpis?.saquesCount ?? 0} solicitação(ões)`} icon={ArrowDownCircle} trend="neutral" />
        </div>
      </div>

      {/* Patrimônio total + próximo saque */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="col-span-2 bg-card border border-border rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Patrimônio Total</p>
            <p className="text-4xl font-bold font-data text-foreground mt-1 tracking-tight">
              {fmt(kpis?.saldoTotal ?? 0)}
            </p>
            {kpis?.ultimaAtualizacao && (
              <p className="text-xs text-muted-foreground mt-2">
                Saldo de {new Date(kpis.ultimaAtualizacao).toLocaleDateString('pt-BR')}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Total recebido</p>
            <p className="text-lg font-data font-semibold text-green-400 mt-1">{fmt(kpis?.totalRecebido ?? 0)}</p>
            <Link href="/financeiro/fluxo-caixa" className="text-xs text-primary hover:text-primary/80 mt-2 block">
              Atualizar saldo →
            </Link>
          </div>
        </div>

        {kpis?.proximoSaque ? (
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <CalendarClock className="w-4 h-4 text-primary" />
              <p className="text-sm font-medium text-primary">Próximo Saque</p>
            </div>
            <p className="text-2xl font-bold font-data text-foreground">{fmt(kpis.proximoSaque.valor)}</p>
            {kpis.proximoSaque.data && (
              <p className="text-xs text-muted-foreground mt-1">
                Previsto para {new Date(kpis.proximoSaque.data).toLocaleDateString('pt-BR')}
              </p>
            )}
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl p-5 flex flex-col items-center justify-center gap-2">
            <Building2 className="w-8 h-8 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground text-center">{kpis?.operacoesAtivas ?? 0} operação(ões) ativa(s)</p>
            <Link href="/financeiro" className="text-xs text-primary hover:text-primary/80">Ver financeiro →</Link>
          </div>
        )}
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Fluxo de Caixa</h2>
              <p className="text-xs text-muted-foreground">Histórico de saldos</p>
            </div>
          </div>
          <FluxoCaixaChart data={data?.historicoFluxo ?? []} />
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">Despesas por Categoria</h2>
            <p className="text-xs text-muted-foreground">Mês atual</p>
          </div>
          <DespesasPorCategoriaChart data={data?.despesasPorCategoria ?? []} />
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Evolução de Despesas</h2>
            <p className="text-xs text-muted-foreground">Últimos 6 meses</p>
          </div>
          <Link href="/financeiro/despesas" className="text-xs text-primary hover:text-primary/80">Ver detalhes →</Link>
        </div>
        <DespesasPorMesChart data={data?.despesasPorMes ?? []} />
      </div>

      {/* Ações rápidas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { href: '/campanhas', label: 'Campanhas', desc: 'Performance Meta Ads' },
          { href: '/criativos', label: 'Criativos', desc: 'Ranking por lucro' },
          { href: '/financeiro/despesas', label: 'Nova Despesa', desc: 'Registrar gasto' },
          { href: '/financeiro/fluxo-caixa', label: 'Atualizar Saldo', desc: 'Saldo do gateway' },
        ].map(({ href, label, desc }) => (
          <Link key={href} href={href}
            className="bg-card border border-border rounded-xl p-4 hover:border-primary/30 hover:bg-primary/5 transition-all group">
            <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{label}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
