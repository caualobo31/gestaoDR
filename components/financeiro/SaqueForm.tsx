'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

const schema = z.object({
  valor: z.number().positive('Valor deve ser positivo'),
  dataSolicitacao: z.string().min(1, 'Obrigatório'),
  dataCredito: z.string().optional(),
  gateway: z.string().min(1, 'Gateway é obrigatório'),
  taxaGateway: z.number().min(0).optional(),
  transacaoId: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface Props {
  onSuccess: () => void
  onCancel: () => void
}

export function SaqueForm({ onSuccess, onCancel }: Props) {
  const [loading, setLoading] = useState(false)

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      dataSolicitacao: new Date().toISOString().split('T')[0],
      gateway: 'Kiwify',
    },
  })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      const res = await fetch('/api/saques', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error()
      toast.success('Saque registrado!')
      onSuccess()
    } catch {
      toast.error('Erro ao registrar saque')
    } finally {
      setLoading(false)
    }
  }

  const valor = Number(form.watch('valor')) || 0
  const taxa = Number(form.watch('taxaGateway')) || 0
  const liquido = valor - taxa

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Valor Bruto (R$)</Label>
          <Input type="number" step="0.01" placeholder="0,00" className="bg-zinc-800 border-zinc-700" {...form.register('valor', { valueAsNumber: true })} />
          {form.formState.errors.valor && <p className="text-xs text-red-400">{form.formState.errors.valor.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>Taxa Gateway (R$)</Label>
          <Input type="number" step="0.01" placeholder="0,00" className="bg-zinc-800 border-zinc-700" {...form.register('taxaGateway', { valueAsNumber: true })} />
        </div>
      </div>

      {/* Valor líquido */}
      {valor > 0 && (
        <div className="p-3 bg-green-900/20 border border-green-500/20 rounded-lg">
          <p className="text-xs text-zinc-400">Valor líquido estimado</p>
          <p className="text-xl font-bold text-green-400">
            R$ {liquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Data da Solicitação</Label>
          <Input type="date" className="bg-zinc-800 border-zinc-700" {...form.register('dataSolicitacao')} />
        </div>
        <div className="space-y-1">
          <Label>Data de Crédito <span className="text-zinc-500 text-xs">(opcional)</span></Label>
          <Input type="date" className="bg-zinc-800 border-zinc-700" {...form.register('dataCredito')} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Gateway</Label>
          <Input placeholder="Ex: Kiwify, Hotmart, Eduzz..." className="bg-zinc-800 border-zinc-700" {...form.register('gateway')} />
          {form.formState.errors.gateway && <p className="text-xs text-red-400">{form.formState.errors.gateway.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>ID da Transação <span className="text-zinc-500 text-xs">(opcional)</span></Label>
          <Input placeholder="ID no gateway" className="bg-zinc-800 border-zinc-700" {...form.register('transacaoId')} />
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel} className="flex-1">Cancelar</Button>
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? 'Salvando...' : 'Registrar Saque'}
        </Button>
      </div>
    </form>
  )
}
