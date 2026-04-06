'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FluxoCaixaForm } from '@/components/financeiro/FluxoCaixaForm'
import { Plus, TrendingUp, TrendingDown } from 'lucide-react'

interface FluxoCaixa {
  id: string
  data: string
  saldoDisponivel: number
  saldoRetido: number
  saldoTotal: number
  entradasDia: number
  saidasDia: number
  proximoSaqueValor?: number
  proximoSaqueData?: string
}

export default function FluxoCaixaPage() {
  const [registros, setRegistros] = useState<FluxoCaixa[]>([])
  const [ultimo, setUltimo] = useState<FluxoCaixa | null>(null)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/fluxo-caixa')
      const json = await res.json()
      setRegistros(json.data ?? [])
      setUltimo(json.ultimo ?? null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Fluxo de Caixa</h1>
          <p className="text-zinc-400 mt-1">Saldo disponível vs retido no gateway</p>
        </div>
        <Button onClick={() => setModalOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Atualizar Saldo
        </Button>
      </div>

      {/* Saldo atual */}
      {ultimo && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <p className="text-sm text-zinc-400">Saldo Disponível</p>
            <p className="text-3xl font-bold text-green-400 mt-2">{fmt(Number(ultimo.saldoDisponivel))}</p>
            <p className="text-xs text-zinc-500 mt-1">Dinheiro na conta</p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <p className="text-sm text-zinc-400">Saldo Retido</p>
            <p className="text-3xl font-bold text-yellow-400 mt-2">{fmt(Number(ultimo.saldoRetido))}</p>
            <p className="text-xs text-zinc-500 mt-1">Aguardando liberação</p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 border-l-4 border-l-blue-500">
            <p className="text-sm text-zinc-400">Saldo Total</p>
            <p className="text-3xl font-bold text-white mt-2">{fmt(Number(ultimo.saldoTotal))}</p>
            <p className="text-xs text-zinc-500 mt-1">Atualizado em {new Date(ultimo.data).toLocaleDateString('pt-BR')}</p>
          </div>
        </div>
      )}

      {/* Próximo saque */}
      {ultimo?.proximoSaqueValor && (
        <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
          <p className="text-sm text-blue-300 font-medium">Próximo saque previsto</p>
          <p className="text-2xl font-bold text-blue-400 mt-1">{fmt(Number(ultimo.proximoSaqueValor))}</p>
          {ultimo.proximoSaqueData && (
            <p className="text-xs text-zinc-400 mt-1">
              Previsto para {new Date(ultimo.proximoSaqueData).toLocaleDateString('pt-BR')}
            </p>
          )}
        </div>
      )}

      {/* Histórico */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-3">Histórico</h2>
        {loading ? (
          <div className="text-center py-10 text-zinc-500">Carregando...</div>
        ) : registros.length === 0 ? (
          <div className="text-center py-10 text-zinc-500">
            <p>Nenhum registro ainda.</p>
            <Button variant="ghost" onClick={() => setModalOpen(true)} className="mt-3 gap-2">
              <Plus className="w-4 h-4" /> Adicionar saldo atual
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {registros.map(r => (
              <div key={r.id} className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 flex items-center gap-6">
                <p className="text-sm text-zinc-400 min-w-[90px]">
                  {new Date(r.data).toLocaleDateString('pt-BR')}
                </p>
                <div className="flex-1 grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-zinc-500">Disponível</p>
                    <p className="font-semibold text-green-400">{fmt(Number(r.saldoDisponivel))}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Retido</p>
                    <p className="font-semibold text-yellow-400">{fmt(Number(r.saldoRetido))}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Total</p>
                    <p className="font-semibold text-white">{fmt(Number(r.saldoTotal))}</p>
                  </div>
                </div>
                {(Number(r.entradasDia) > 0 || Number(r.saidasDia) > 0) && (
                  <div className="flex gap-3 text-sm shrink-0">
                    {Number(r.entradasDia) > 0 && (
                      <span className="flex items-center gap-1 text-green-400">
                        <TrendingUp className="w-3 h-3" /> {fmt(Number(r.entradasDia))}
                      </span>
                    )}
                    {Number(r.saidasDia) > 0 && (
                      <span className="flex items-center gap-1 text-red-400">
                        <TrendingDown className="w-3 h-3" /> {fmt(Number(r.saidasDia))}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Atualizar Saldo</DialogTitle>
          </DialogHeader>
          <FluxoCaixaForm
            onSuccess={() => { setModalOpen(false); fetchData() }}
            onCancel={() => setModalOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
