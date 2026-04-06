'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SaqueForm } from '@/components/financeiro/SaqueForm'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'

const STATUS_CONFIG: Record<string, { label: string; class: string }> = {
  PENDENTE: { label: 'Pendente', class: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' },
  PROCESSANDO: { label: 'Processando', class: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  CONCLUIDO: { label: 'Concluído', class: 'bg-green-500/10 text-green-400 border-green-500/20' },
  CANCELADO: { label: 'Cancelado', class: 'bg-red-500/10 text-red-400 border-red-500/20' },
}

interface Saque {
  id: string
  valor: number
  valorLiquido?: number
  taxaGateway?: number
  dataSolicitacao: string
  dataCredito?: string
  gateway: string
  status: string
  transacaoId?: string
}

export default function SaquesPage() {
  const [saques, setSaques] = useState<Saque[]>([])
  const [totalPendente, setTotalPendente] = useState(0)
  const [totalConcluido, setTotalConcluido] = useState(0)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/saques')
      const json = await res.json()
      setSaques(json.data ?? [])
      setTotalPendente(json.totalPendente ?? 0)
      setTotalConcluido(json.totalConcluido ?? 0)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const handleStatusChange = async (id: string, status: string) => {
    await fetch(`/api/saques/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    toast.success('Status atualizado')
    fetchData()
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Saques</h1>
          <p className="text-zinc-400 mt-1">Registre e acompanhe seus saques do gateway</p>
        </div>
        <Button onClick={() => setModalOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Novo Saque
        </Button>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
          <p className="text-sm text-zinc-400">Aguardando crédito</p>
          <p className="text-2xl font-bold text-yellow-400 mt-1">{fmt(totalPendente)}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
          <p className="text-sm text-zinc-400">Recebido (líquido)</p>
          <p className="text-2xl font-bold text-green-400 mt-1">{fmt(totalConcluido)}</p>
        </div>
      </div>

      {/* Lista */}
      {loading ? (
        <div className="text-center py-10 text-zinc-500">Carregando...</div>
      ) : saques.length === 0 ? (
        <div className="text-center py-10 text-zinc-500">
          <p>Nenhum saque registrado.</p>
          <Button variant="ghost" onClick={() => setModalOpen(true)} className="mt-3 gap-2">
            <Plus className="w-4 h-4" /> Registrar primeiro saque
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {saques.map(s => (
            <div key={s.id} className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 flex items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-white">{s.gateway}</p>
                  <span className={`text-xs px-2 py-0.5 rounded border ${STATUS_CONFIG[s.status]?.class}`}>
                    {STATUS_CONFIG[s.status]?.label}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Solicitado em {new Date(s.dataSolicitacao).toLocaleDateString('pt-BR')}
                  {s.dataCredito && ` · Crédito em ${new Date(s.dataCredito).toLocaleDateString('pt-BR')}`}
                  {s.transacaoId && ` · ID: ${s.transacaoId}`}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="font-bold text-white">{fmt(Number(s.valor))}</p>
                {s.taxaGateway && Number(s.taxaGateway) > 0 && (
                  <p className="text-xs text-zinc-500">
                    Líquido: {fmt(Number(s.valorLiquido ?? s.valor))}
                  </p>
                )}
              </div>

              {/* Ações rápidas */}
              {s.status === 'PENDENTE' && (
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => handleStatusChange(s.id, 'CONCLUIDO')}
                    className="text-xs bg-green-500/10 text-green-400 border border-green-500/20 px-2 py-1 rounded hover:bg-green-500/20 transition-colors"
                  >
                    Confirmar
                  </button>
                  <button
                    onClick={() => handleStatusChange(s.id, 'CANCELADO')}
                    className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-1 rounded hover:bg-red-500/20 transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Saque</DialogTitle>
          </DialogHeader>
          <SaqueForm
            onSuccess={() => { setModalOpen(false); fetchData() }}
            onCancel={() => setModalOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
