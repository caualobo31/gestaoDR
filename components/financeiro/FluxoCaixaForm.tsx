'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

const schema = z.object({
  data: z.string().min(1),
  saldoDisponivel: z.number(),
  saldoRetido: z.number(),
  entradasDia: z.number(),
  saidasDia: z.number(),
  proximoSaqueValor: z.number().optional(),
  proximoSaqueData: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface Props {
  onSuccess: () => void
  onCancel: () => void
}

export function FluxoCaixaForm({ onSuccess, onCancel }: Props) {
  const [loading, setLoading] = useState(false)
  const [saldoTotal, setSaldoTotal] = useState(0)

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      data: new Date().toISOString().split('T')[0],
      saldoDisponivel: 0,
      saldoRetido: 0,
      entradasDia: 0,
      saidasDia: 0,
    },
  })

  const watched = form.watch(['saldoDisponivel', 'saldoRetido'])
  useEffect(() => {
    const disponivel = Number(watched[0]) || 0
    const retido = Number(watched[1]) || 0
    setSaldoTotal(disponivel + retido)
  }, [watched])

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      const res = await fetch('/api/fluxo-caixa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error('Erro ao salvar')
      toast.success('Fluxo de caixa atualizado!')
      onSuccess()
    } catch {
      toast.error('Erro ao salvar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      {/* Data */}
      <div className="space-y-1">
        <Label>Data de referência</Label>
        <Input type="date" className="bg-zinc-800 border-zinc-700" {...form.register('data')} />
      </div>

      {/* Saldos */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Saldo Disponível (R$)</Label>
          <Input type="number" step="0.01" placeholder="0,00" className="bg-zinc-800 border-zinc-700" {...form.register('saldoDisponivel', { valueAsNumber: true })} />
          <p className="text-xs text-zinc-500">Dinheiro já sacado/na conta</p>
        </div>
        <div className="space-y-1">
          <Label>Saldo Retido (R$)</Label>
          <Input type="number" step="0.01" placeholder="0,00" className="bg-zinc-800 border-zinc-700" {...form.register('saldoRetido', { valueAsNumber: true })} />
          <p className="text-xs text-zinc-500">Retido no gateway</p>
        </div>
      </div>

      {/* Total calculado */}
      <div className="p-4 bg-zinc-800/50 rounded-lg border border-zinc-700">
        <p className="text-sm text-zinc-400">Saldo Total</p>
        <p className="text-2xl font-bold text-white mt-1">
          R$ {saldoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </p>
      </div>

      {/* Movimentações do dia */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Entradas do dia (R$)</Label>
          <Input type="number" step="0.01" placeholder="0,00" className="bg-zinc-800 border-zinc-700" {...form.register('entradasDia', { valueAsNumber: true })} />
        </div>
        <div className="space-y-1">
          <Label>Saídas do dia (R$)</Label>
          <Input type="number" step="0.01" placeholder="0,00" className="bg-zinc-800 border-zinc-700" {...form.register('saidasDia', { valueAsNumber: true })} />
        </div>
      </div>

      {/* Próximo saque */}
      <div className="space-y-3 pt-2 border-t border-zinc-800">
        <p className="text-sm font-medium text-zinc-300">Próximo saque previsto <span className="text-zinc-500 text-xs">(opcional)</span></p>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label>Valor esperado (R$)</Label>
            <Input type="number" step="0.01" placeholder="0,00" className="bg-zinc-800 border-zinc-700" {...form.register('proximoSaqueValor', { valueAsNumber: true })} />
          </div>
          <div className="space-y-1">
            <Label>Data prevista</Label>
            <Input type="date" className="bg-zinc-800 border-zinc-700" {...form.register('proximoSaqueData')} />
          </div>
        </div>
      </div>

      {/* Botões */}
      <div className="flex gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel} className="flex-1">Cancelar</Button>
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? 'Salvando...' : 'Salvar'}
        </Button>
      </div>
    </form>
  )
}
