'use client'

import { useEffect, useState, useCallback } from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Megaphone, RefreshCw, TrendingUp, TrendingDown, Minus, Filter } from 'lucide-react'

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface CampanhaMetricas {
  impressoes: number; cliques: number; conversoes: number
  pageViews: number; initiateCheckout: number
  faturamento: number; gasto: number; lucro: number
  cpa: number | null; roi: number | null; roas: number | null
}

interface Campanha {
  id: string; nome: string; tipo: 'ABO' | 'CBO' | 'MANUAL'
  status: 'ATIVA' | 'PAUSADA' | 'ENCERRADA' | 'TESTE'
  dataLancamento: string; estrutura: string; variacao: string | null
  operacao: { id: string; nome: string }
  metricas: CampanhaMetricas | null
}

interface Operacao { id: string; nome: string }

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
const fmtPct = (v: number | null) => v == null ? '—' : `${(v * 100).toFixed(1)}%`
const fmtX = (v: number | null) => v == null ? '—' : `${v.toFixed(2)}x`

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  ATIVA:     { label: 'Ativa',     cls: 'bg-primary/10 text-primary' },
  PAUSADA:   { label: 'Pausada',   cls: 'bg-yellow-500/10 text-yellow-400' },
  ENCERRADA: { label: 'Encerrada', cls: 'bg-muted text-muted-foreground' },
  TESTE:     { label: 'Teste',     cls: 'bg-blue-500/10 text-blue-400' },
}
const TIPO_CLS: Record<string, string> = {
  ABO: 'text-purple-400', CBO: 'text-blue-400', MANUAL: 'text-muted-foreground',
}

const OP_COLORS: Record<string, string> = {}
const PALETTE = ['text-primary', 'text-blue-400', 'text-purple-400', 'text-yellow-400']
function opColor(id: string) {
  if (!OP_COLORS[id]) {
    OP_COLORS[id] = PALETTE[Object.keys(OP_COLORS).length % PALETTE.length]
  }
  return OP_COLORS[id]
}

function LucroCell({ lucro }: { lucro: number }) {
  const Icon = lucro > 0 ? TrendingUp : lucro < 0 ? TrendingDown : Minus
  const cls = lucro > 0 ? 'text-green-400' : lucro < 0 ? 'text-red-400' : 'text-muted-foreground'
  return (
    <span className={`font-data font-semibold text-sm flex items-center justify-end gap-1 ${cls}`}>
      <Icon className="w-3.5 h-3.5" />
      {fmt(lucro)}
    </span>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CampanhasPage() {
  const [campanhas, setCampanhas] = useState<Campanha[]>([])
  const [operacoes, setOperacoes] = useState<Operacao[]>([])
  const [loading, setLoading] = useState(true)
  const [syncAll, setSyncAll] = useState(false)
  const [filtroOp, setFiltroOp] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('')
  const [days, setDays] = useState(30)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ days: String(days) })
      if (filtroOp) params.set('operacaoId', filtroOp)
      if (filtroStatus) params.set('status', filtroStatus)

      const [campRes, opRes] = await Promise.all([
        fetch(`/api/campanhas?${params}`),
        fetch('/api/operacoes'),
      ])
      const campJson = await campRes.json()
      const opJson = await opRes.json()
      setCampanhas(campJson.data ?? [])
      setOperacoes(opJson.data ?? [])
    } finally {
      setLoading(false)
    }
  }, [filtroOp, filtroStatus, days])

  useEffect(() => { fetchData() }, [fetchData])

  const handleSyncAll = async () => {
    setSyncAll(true)
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days }),
      })
      const json = await res.json()
      if (!res.ok) { alert(json.error ?? 'Erro na sincronização'); return }
      const total = json.results?.reduce((s: number, r: { success: number }) => s + r.success, 0) ?? 0
      alert(`Sync concluído: ${total} registros importados`)
      fetchData()
    } finally {
      setSyncAll(false)
    }
  }

  // Agrupa por operação
  const byOp = campanhas.reduce<Record<string, { op: { id: string; nome: string }; rows: Campanha[] }>>((acc, c) => {
    const key = c.operacao.id
    if (!acc[key]) acc[key] = { op: c.operacao, rows: [] }
    acc[key].rows.push(c)
    return acc
  }, {})

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-[1600px]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-data text-foreground tracking-tight">Campanhas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Performance Meta Ads por operação</p>
        </div>
        <button
          onClick={handleSyncAll}
          disabled={syncAll}
          className="flex items-center gap-2 bg-primary text-primary-foreground text-sm font-medium px-4 py-2 rounded-lg hover:bg-primary/90 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${syncAll ? 'animate-spin' : ''}`} />
          Sincronizar UTMfy
        </button>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-3 items-center">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <select value={filtroOp} onChange={(e) => setFiltroOp(e.target.value)}
          className="bg-input border border-border rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
          <option value="">Todas as operações</option>
          {operacoes.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
        </select>
        <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}
          className="bg-input border border-border rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
          <option value="">Todos os status</option>
          <option value="ATIVA">Ativas</option>
          <option value="PAUSADA">Pausadas</option>
          <option value="ENCERRADA">Encerradas</option>
        </select>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))}
          className="bg-input border border-border rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
          <option value={7}>Últimos 7 dias</option>
          <option value={14}>Últimos 14 dias</option>
          <option value={30}>Últimos 30 dias</option>
          <option value={60}>Últimos 60 dias</option>
        </select>
        <span className="text-xs text-muted-foreground ml-auto">{campanhas.length} campanha(s)</span>
      </div>

      {/* Conteúdo */}
      {loading ? (
        <div className="flex items-center justify-center h-48 text-muted-foreground text-sm gap-2">
          <RefreshCw className="w-4 h-4 animate-spin" />Carregando...
        </div>
      ) : campanhas.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 gap-3 text-muted-foreground">
          <Megaphone className="w-8 h-8 opacity-30" />
          <p className="text-sm">Nenhuma campanha encontrada</p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.values(byOp).map(({ op, rows }) => {
            const totalLucro = rows.reduce((s, c) => s + (c.metricas?.lucro ?? 0), 0)
            const totalGasto = rows.reduce((s, c) => s + (c.metricas?.gasto ?? 0), 0)
            const totalConv = rows.reduce((s, c) => s + (c.metricas?.conversoes ?? 0), 0)

            return (
              <div key={op.id}>
                {/* Header operação */}
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-2 h-2 rounded-full bg-current ${opColor(op.id)}`} />
                  <h2 className={`text-sm font-semibold ${opColor(op.id)}`}>{op.nome}</h2>
                  <span className="text-xs text-muted-foreground">{rows.length} campanhas</span>
                  <div className="h-px flex-1 bg-border" />
                  <div className="flex gap-4 text-xs font-data text-muted-foreground">
                    <span>Gasto: {fmt(totalGasto)}</span>
                    <span className={totalLucro >= 0 ? 'text-green-400' : 'text-red-400'}>
                      Lucro: {fmt(totalLucro)}
                    </span>
                    <span>{totalConv} conv.</span>
                  </div>
                </div>

                <div className="bg-card border border-border rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="text-left text-xs text-muted-foreground font-medium px-4 py-3">Campanha</th>
                          <th className="text-left text-xs text-muted-foreground font-medium px-4 py-3">Status</th>
                          <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">Gasto</th>
                          <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">Faturamento</th>
                          <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">Lucro</th>
                          <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">ROI</th>
                          <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">ROAS</th>
                          <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">CPA</th>
                          <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">Conv.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((c, i) => {
                          const m = c.metricas
                          return (
                            <tr key={c.id} className={`border-b border-border/50 hover:bg-muted/20 transition-colors ${i % 2 === 0 ? '' : 'bg-muted/5'}`}>
                              <td className="px-4 py-3">
                                <div className="flex flex-col gap-0.5">
                                  <div className="flex items-center gap-2">
                                    <span className={`text-xs font-data font-semibold ${TIPO_CLS[c.tipo]}`}>{c.tipo}</span>
                                    <span className="text-foreground font-medium truncate max-w-[220px]" title={c.nome}>{c.nome}</span>
                                  </div>
                                  <span className="text-xs text-muted-foreground font-data">
                                    {format(new Date(c.dataLancamento), 'dd/MM/yy', { locale: ptBR })}
                                    {c.variacao && ` · ${c.variacao}`}
                                    {' · '}{c.estrutura}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_LABEL[c.status]?.cls}`}>
                                  {STATUS_LABEL[c.status]?.label}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right font-data text-sm text-foreground">
                                {m ? fmt(m.gasto) : <span className="text-muted-foreground/30">—</span>}
                              </td>
                              <td className="px-4 py-3 text-right font-data text-sm text-blue-400">
                                {m ? fmt(m.faturamento) : <span className="text-muted-foreground/30">—</span>}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {m ? <LucroCell lucro={m.lucro} /> : <span className="text-muted-foreground/30">—</span>}
                              </td>
                              <td className={`px-4 py-3 text-right font-data text-sm ${(m?.roi ?? 0) >= 0 ? 'text-muted-foreground' : 'text-red-400'}`}>
                                {fmtPct(m?.roi ?? null)}
                              </td>
                              <td className="px-4 py-3 text-right font-data text-sm text-muted-foreground">
                                {fmtX(m?.roas ?? null)}
                              </td>
                              <td className="px-4 py-3 text-right font-data text-sm text-muted-foreground">
                                {m?.cpa != null ? fmt(m.cpa) : '—'}
                              </td>
                              <td className="px-4 py-3 text-right font-data text-sm text-foreground">
                                {m ? m.conversoes : <span className="text-muted-foreground/30">—</span>}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-muted/20 border-t border-border">
                          <td colSpan={2} className="px-4 py-2.5 text-xs text-muted-foreground font-medium">Total</td>
                          <td className="px-4 py-2.5 text-right font-data text-xs text-foreground font-medium">{fmt(totalGasto)}</td>
                          <td className="px-4 py-2.5 text-right font-data text-xs text-blue-400 font-medium">
                            {fmt(rows.reduce((s, c) => s + (c.metricas?.faturamento ?? 0), 0))}
                          </td>
                          <td className="px-4 py-2.5 text-right font-data text-xs font-medium">
                            <span className={totalLucro >= 0 ? 'text-green-400' : 'text-red-400'}>{fmt(totalLucro)}</span>
                          </td>
                          <td colSpan={4} className="px-4 py-2.5 text-right font-data text-xs text-muted-foreground">
                            {totalConv} conv.
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
