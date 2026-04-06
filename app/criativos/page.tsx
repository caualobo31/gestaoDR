'use client'

import { useEffect, useState, useCallback } from 'react'
import { RefreshCw, Image, TrendingUp, TrendingDown, Minus, Trophy, Filter } from 'lucide-react'

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Operacao { id: string; nome: string }
interface Campanha { id: string; nome: string; tipo: string }
interface Criativo { id: string; numero: number; nome: string | null; tipo: string }

interface CriativoMetricas {
  impressoes: number
  cliques: number
  conversoes: number
  pageViews: number
  initiateCheckout: number
  faturamento: number
  gasto: number
  lucro: number
  cpa: number | null
  roi: number | null
  roas: number | null
  ctr: number | null
}

interface CriativoRow {
  criativoId: string | null
  criativo: Criativo | null
  campanha: Campanha | null
  operacao: Operacao | null
  metricas: CriativoMetricas
}

interface Totais { gasto: number; faturamento: number; lucro: number; conversoes: number }

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
const fmtPct = (v: number | null) => v == null ? '—' : `${(v * 100).toFixed(1)}%`
const fmtX = (v: number | null) => v == null ? '—' : `${v.toFixed(2)}x`
const fmtN = (v: number) => new Intl.NumberFormat('pt-BR').format(v)

const OP_COLORS: Record<string, string> = {}
const PALETTE = ['text-primary', 'text-blue-400', 'text-purple-400', 'text-yellow-400', 'text-pink-400']
function opColor(id: string) {
  if (!OP_COLORS[id]) {
    const keys = Object.keys(OP_COLORS)
    OP_COLORS[id] = PALETTE[keys.length % PALETTE.length]
  }
  return OP_COLORS[id]
}

function LucroIcon({ v }: { v: number }) {
  if (v > 0) return <TrendingUp className="w-3.5 h-3.5 text-green-400" />
  if (v < 0) return <TrendingDown className="w-3.5 h-3.5 text-red-400" />
  return <Minus className="w-3.5 h-3.5 text-muted-foreground" />
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CriativosPage() {
  const [data, setData] = useState<CriativoRow[]>([])
  const [totais, setTotais] = useState<Totais | null>(null)
  const [operacoes, setOperacoes] = useState<Operacao[]>([])
  const [loading, setLoading] = useState(true)
  const [filtroOp, setFiltroOp] = useState('')
  const [days, setDays] = useState(30)
  const [orderBy, setOrderBy] = useState('lucro')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ days: String(days), orderBy })
      if (filtroOp) params.set('operacaoId', filtroOp)

      const [criRes, opRes] = await Promise.all([
        fetch(`/api/criativos?${params}`),
        fetch('/api/operacoes'),
      ])
      const criJson = await criRes.json()
      const opJson = await opRes.json()

      setData(criJson.data ?? [])
      setTotais(criJson.totais ?? null)
      setOperacoes(opJson.data ?? [])
    } finally {
      setLoading(false)
    }
  }, [filtroOp, days, orderBy])

  useEffect(() => { fetchData() }, [fetchData])

  // Agrupa por operação para exibir separado
  const byOp = data.reduce<Record<string, { op: Operacao | null; rows: CriativoRow[] }>>((acc, row) => {
    const key = row.operacao?.id ?? 'sem-op'
    if (!acc[key]) acc[key] = { op: row.operacao, rows: [] }
    acc[key].rows.push(row)
    return acc
  }, {})

  const topCriativo = data[0]

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-[1600px]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-data text-foreground tracking-tight">Criativos</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Ranking de performance por anúncio</p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </button>
      </div>

      {/* Totais globais */}
      {totais && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Gasto Total', value: fmt(totais.gasto), cls: 'text-foreground' },
            { label: 'Faturamento', value: fmt(totais.faturamento), cls: 'text-blue-400' },
            { label: 'Lucro Total', value: fmt(totais.lucro), cls: totais.lucro >= 0 ? 'text-green-400' : 'text-red-400' },
            { label: 'Conversões', value: fmtN(totais.conversoes), cls: 'text-foreground' },
          ].map(({ label, value, cls }) => (
            <div key={label} className="bg-card border border-border rounded-xl p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className={`text-xl font-bold font-data mt-1 ${cls}`}>{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Destaque: melhor criativo */}
      {topCriativo && (
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 flex items-center gap-4">
          <div className="p-3 bg-primary/10 rounded-lg">
            <Trophy className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-xs text-primary font-medium mb-0.5">Melhor criativo — {topCriativo.operacao?.nome}</p>
            <p className="text-lg font-bold font-data text-foreground">{topCriativo.criativo?.nome}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{topCriativo.campanha?.nome}</p>
          </div>
          <div className="text-right space-y-1">
            <p className="text-2xl font-bold font-data text-green-400">{fmt(topCriativo.metricas.lucro)}</p>
            <div className="flex gap-3 text-xs text-muted-foreground justify-end">
              <span>ROI {fmtPct(topCriativo.metricas.roi)}</span>
              <span>ROAS {fmtX(topCriativo.metricas.roas)}</span>
              <span>{topCriativo.metricas.conversoes} conv.</span>
            </div>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="flex flex-wrap gap-3 items-center">
        <Filter className="w-4 h-4 text-muted-foreground" />

        <select
          value={filtroOp}
          onChange={(e) => setFiltroOp(e.target.value)}
          className="bg-input border border-border rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <option value="">Todas as operações</option>
          {operacoes.map((o) => (
            <option key={o.id} value={o.id}>{o.nome}</option>
          ))}
        </select>

        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="bg-input border border-border rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <option value={7}>Últimos 7 dias</option>
          <option value={14}>Últimos 14 dias</option>
          <option value={30}>Últimos 30 dias</option>
          <option value={60}>Últimos 60 dias</option>
          <option value={90}>Últimos 90 dias</option>
        </select>

        <select
          value={orderBy}
          onChange={(e) => setOrderBy(e.target.value)}
          className="bg-input border border-border rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <option value="lucro">Ordenar por Lucro</option>
          <option value="gasto">Ordenar por Gasto</option>
          <option value="conversoes">Ordenar por Conversões</option>
          <option value="roas">Ordenar por ROAS</option>
          <option value="roi">Ordenar por ROI</option>
        </select>

        <span className="text-xs text-muted-foreground ml-auto">
          {data.length} criativo(s)
        </span>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center h-48 text-muted-foreground text-sm gap-2">
          <RefreshCw className="w-4 h-4 animate-spin" />
          Carregando...
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 gap-3 text-muted-foreground">
          <Image className="w-8 h-8 opacity-30" />
          <p className="text-sm">Nenhum criativo encontrado</p>
          <p className="text-xs">Sincronize com a UTMify para importar dados</p>
        </div>
      ) : (
        /* Separado por operação */
        <div className="space-y-8">
          {Object.values(byOp).map(({ op, rows }) => (
            <div key={op?.id ?? 'sem-op'}>
              {/* Header da operação */}
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-2 h-2 rounded-full bg-current ${opColor(op?.id ?? '')}`} />
                <h2 className={`text-sm font-semibold ${opColor(op?.id ?? '')}`}>
                  {op?.nome ?? 'Sem operação'}
                </h2>
                <span className="text-xs text-muted-foreground">{rows.length} criativos</span>
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs font-data text-muted-foreground">
                  Lucro total: {fmt(rows.reduce((s, r) => s + r.metricas.lucro, 0))}
                </span>
              </div>

              {/* Tabela */}
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="text-left text-xs text-muted-foreground font-medium px-4 py-3 w-8">#</th>
                        <th className="text-left text-xs text-muted-foreground font-medium px-4 py-3">Criativo</th>
                        <th className="text-left text-xs text-muted-foreground font-medium px-4 py-3">Campanha</th>
                        <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">Gasto</th>
                        <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">Faturamento</th>
                        <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">Lucro</th>
                        <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">ROI</th>
                        <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">ROAS</th>
                        <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">CPA</th>
                        <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">Conv.</th>
                        <th className="text-right text-xs text-muted-foreground font-medium px-4 py-3">IC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, i) => {
                        const m = row.metricas
                        const isTop = i === 0
                        return (
                          <tr
                            key={row.criativoId}
                            className={`border-b border-border/50 hover:bg-muted/20 transition-colors ${isTop ? 'bg-primary/3' : i % 2 === 0 ? '' : 'bg-muted/5'}`}
                          >
                            {/* Posição */}
                            <td className="px-4 py-3 text-center">
                              {i === 0 ? (
                                <Trophy className="w-3.5 h-3.5 text-yellow-400 mx-auto" />
                              ) : (
                                <span className="text-xs text-muted-foreground font-data">{i + 1}</span>
                              )}
                            </td>

                            {/* Nome */}
                            <td className="px-4 py-3">
                              <p className="font-medium text-foreground">{row.criativo?.nome ?? '—'}</p>
                            </td>

                            {/* Campanha */}
                            <td className="px-4 py-3 text-xs text-muted-foreground max-w-[160px]">
                              <span className="truncate block" title={row.campanha?.nome ?? ''}>
                                {row.campanha?.nome ?? '—'}
                              </span>
                            </td>

                            {/* Gasto */}
                            <td className="px-4 py-3 text-right font-data text-sm text-foreground">
                              {fmt(m.gasto)}
                            </td>

                            {/* Faturamento */}
                            <td className="px-4 py-3 text-right font-data text-sm text-blue-400">
                              {fmt(m.faturamento)}
                            </td>

                            {/* Lucro */}
                            <td className="px-4 py-3 text-right">
                              <span className={`font-data font-semibold text-sm flex items-center justify-end gap-1 ${m.lucro >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                <LucroIcon v={m.lucro} />
                                {fmt(m.lucro)}
                              </span>
                            </td>

                            {/* ROI */}
                            <td className={`px-4 py-3 text-right font-data text-sm ${(m.roi ?? 0) >= 0 ? 'text-muted-foreground' : 'text-red-400'}`}>
                              {fmtPct(m.roi)}
                            </td>

                            {/* ROAS */}
                            <td className="px-4 py-3 text-right font-data text-sm text-muted-foreground">
                              {fmtX(m.roas)}
                            </td>

                            {/* CPA */}
                            <td className="px-4 py-3 text-right font-data text-sm text-muted-foreground">
                              {m.cpa != null ? fmt(m.cpa) : '—'}
                            </td>

                            {/* Conversões */}
                            <td className="px-4 py-3 text-right font-data text-sm text-foreground">
                              {fmtN(m.conversoes)}
                            </td>

                            {/* Initiate Checkout */}
                            <td className="px-4 py-3 text-right font-data text-sm text-muted-foreground">
                              {fmtN(m.initiateCheckout)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>

                    {/* Subtotal por operação */}
                    <tfoot>
                      <tr className="bg-muted/20 border-t border-border">
                        <td colSpan={3} className="px-4 py-2.5 text-xs text-muted-foreground font-medium">
                          Total {op?.nome}
                        </td>
                        <td className="px-4 py-2.5 text-right font-data text-xs text-foreground font-medium">
                          {fmt(rows.reduce((s, r) => s + r.metricas.gasto, 0))}
                        </td>
                        <td className="px-4 py-2.5 text-right font-data text-xs text-blue-400 font-medium">
                          {fmt(rows.reduce((s, r) => s + r.metricas.faturamento, 0))}
                        </td>
                        <td className="px-4 py-2.5 text-right font-data text-xs font-medium">
                          {(() => {
                            const l = rows.reduce((s, r) => s + r.metricas.lucro, 0)
                            return <span className={l >= 0 ? 'text-green-400' : 'text-red-400'}>{fmt(l)}</span>
                          })()}
                        </td>
                        <td colSpan={5} className="px-4 py-2.5 text-right font-data text-xs text-muted-foreground">
                          {fmtN(rows.reduce((s, r) => s + r.metricas.conversoes, 0))} conv.
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
