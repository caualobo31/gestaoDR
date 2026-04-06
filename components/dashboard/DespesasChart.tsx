'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

interface CategoriaData {
  categoria: string
  valor: number
}

interface MesData {
  mes: string
  total: number
}

interface Props {
  porCategoria: CategoriaData[]
  porMes: MesData[]
}

const CATEGORIA_LABELS: Record<string, string> = {
  EQUIPE: 'Equipe',
  ADS: 'Ads',
  FERRAMENTAS: 'Ferramentas',
  INFRA: 'Infra',
  IMPOSTOS: 'Impostos',
  MARKETING: 'Marketing',
  JURIDICO: 'Jurídico',
  OUTROS: 'Outros',
}

const COLORS = ['#EF4444', '#A855F7', '#3B82F6', '#EAB308', '#F97316', '#EC4899', '#14B8A6', '#6B7280']

const fmt = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact' }).format(v)

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-card border border-border rounded-lg p-3 text-xs shadow-xl">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      <p className="font-data text-red-400 font-bold">{fmt(payload[0].value)}</p>
    </div>
  )
}

export function DespesasPorCategoriaChart({ data }: { data: CategoriaData[] }) {
  if (!data.length) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
        Sem despesas no período
      </div>
    )
  }

  const formatted = data.map((d) => ({ ...d, label: CATEGORIA_LABELS[d.categoria] ?? d.categoria }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={formatted} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.4} horizontal={false} />
        <XAxis
          type="number"
          tickFormatter={fmt}
          tick={{ fontSize: 10, fill: '#94A3B8', fontFamily: 'Fira Code' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="label"
          tick={{ fontSize: 11, fill: '#94A3B8' }}
          axisLine={false}
          tickLine={false}
          width={72}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: '#1E293B' }} />
        <Bar dataKey="valor" radius={[0, 4, 4, 0]} maxBarSize={28}>
          {formatted.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function DespesasPorMesChart({ data }: { data: MesData[] }) {
  if (!data.length) return null

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.4} vertical={false} />
        <XAxis
          dataKey="mes"
          tick={{ fontSize: 11, fill: '#94A3B8', fontFamily: 'Fira Code' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tickFormatter={fmt}
          tick={{ fontSize: 10, fill: '#94A3B8', fontFamily: 'Fira Code' }}
          axisLine={false}
          tickLine={false}
          width={60}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: '#1E293B' }} />
        <Bar dataKey="total" fill="#EF4444" fillOpacity={0.8} radius={[4, 4, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  )
}
