'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DespesaForm } from '@/components/financeiro/DespesaForm'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

const CATEGORIAS_LABEL: Record<string, string> = {
  EQUIPE: 'Equipe',
  ADS: 'Ads',
  FERRAMENTAS: 'Ferramentas',
  INFRA: 'Infra',
  IMPOSTOS: 'Impostos',
  MARKETING: 'Marketing',
  JURIDICO: 'Jurídico',
  OUTROS: 'Outros',
}

const CATEGORIA_COLORS: Record<string, string> = {
  EQUIPE: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  ADS: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  FERRAMENTAS: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  INFRA: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  IMPOSTOS: 'bg-red-500/10 text-red-400 border-red-500/20',
  MARKETING: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  JURIDICO: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  OUTROS: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',
}

interface Despesa {
  id: string
  descricao: string
  valor: number
  data: string
  categoria: string
  subcategoria?: string
  tipo: string
  pago: boolean
}

export default function DespesasPage() {
  const [despesas, setDespesas] = useState<Despesa[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [mesFiltro, setMesFiltro] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })

  const fetchDespesas = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/despesas?mes=${mesFiltro}`)
      const json = await res.json()
      setDespesas(json.data ?? [])
      setTotal(json.total ?? 0)
    } finally {
      setLoading(false)
    }
  }, [mesFiltro])

  useEffect(() => { fetchDespesas() }, [fetchDespesas])

  const handleDelete = async (id: string) => {
    if (!confirm('Remover esta despesa?')) return
    await fetch(`/api/despesas/${id}`, { method: 'DELETE' })
    toast.success('Despesa removida')
    fetchDespesas()
  }

  // Agrupado por categoria
  const porCategoria = despesas.reduce<Record<string, number>>((acc, d) => {
    acc[d.categoria] = (acc[d.categoria] ?? 0) + Number(d.valor)
    return acc
  }, {})

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Despesas</h1>
          <p className="text-zinc-400 mt-1">Gerencie seus gastos operacionais</p>
        </div>
        <Button onClick={() => setModalOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Nova Despesa
        </Button>
      </div>

      {/* Filtro de mês */}
      <div className="flex items-center gap-3">
        <label className="text-sm text-zinc-400">Mês:</label>
        <input
          type="month"
          value={mesFiltro}
          onChange={e => setMesFiltro(e.target.value)}
          className="bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-white"
        />
      </div>

      {/* Resumo por categoria */}
      {despesas.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Object.entries(porCategoria).sort((a, b) => b[1] - a[1]).map(([cat, val]) => (
            <div key={cat} className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
              <span className={`text-xs px-2 py-0.5 rounded border ${CATEGORIA_COLORS[cat]}`}>
                {CATEGORIAS_LABEL[cat]}
              </span>
              <p className="text-lg font-bold text-white mt-2">
                R$ {val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Total */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 flex items-center justify-between">
        <p className="text-zinc-400">Total do período</p>
        <p className="text-2xl font-bold text-red-400">
          R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </p>
      </div>

      {/* Lista */}
      {loading ? (
        <div className="text-center py-12 text-zinc-500">Carregando...</div>
      ) : despesas.length === 0 ? (
        <div className="text-center py-12 text-zinc-500">
          <p>Nenhuma despesa no período.</p>
          <Button variant="ghost" onClick={() => setModalOpen(true)} className="mt-4 gap-2">
            <Plus className="w-4 h-4" /> Cadastrar primeira despesa
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {despesas.map(d => (
            <div key={d.id} className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 flex items-center gap-4">
              {/* Data */}
              <div className="text-center min-w-[48px]">
                <p className="text-xs text-zinc-500">{new Date(d.data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</p>
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-white truncate">{d.descricao}</p>
                {d.subcategoria && <p className="text-xs text-zinc-500">{d.subcategoria}</p>}
              </div>

              {/* Badges */}
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs px-2 py-0.5 rounded border ${CATEGORIA_COLORS[d.categoria]}`}>
                  {CATEGORIAS_LABEL[d.categoria]}
                </span>
                <Badge variant={d.tipo === 'FIXA' ? 'secondary' : 'outline'} className="text-xs">
                  {d.tipo === 'FIXA' ? 'Fixa' : 'Variável'}
                </Badge>
                {!d.pago && (
                  <Badge variant="destructive" className="text-xs">Pendente</Badge>
                )}
              </div>

              {/* Valor */}
              <p className="text-lg font-bold text-red-400 min-w-[120px] text-right">
                R$ {Number(d.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>

              {/* Delete */}
              <button
                onClick={() => handleDelete(d.id)}
                className="text-zinc-600 hover:text-red-400 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Nova Despesa</DialogTitle>
          </DialogHeader>
          <DespesaForm
            onSuccess={() => { setModalOpen(false); fetchDespesas() }}
            onCancel={() => setModalOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
