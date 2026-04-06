'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'

const schema = z.object({
  descricao: z.string().min(1, 'Obrigatório'),
  valor: z.number().positive('Deve ser positivo'),
  data: z.string().min(1, 'Obrigatório'),
  categoria: z.enum(['EQUIPE', 'ADS', 'FERRAMENTAS', 'INFRA', 'IMPOSTOS', 'MARKETING', 'JURIDICO', 'OUTROS']),
  subcategoria: z.string().optional(),
  tipo: z.enum(['FIXA', 'VARIAVEL']),
  pago: z.boolean(),
})

type FormData = z.infer<typeof schema>

const CATEGORIAS = [
  { value: 'EQUIPE', label: 'Equipe' },
  { value: 'ADS', label: 'Investimento em Ads' },
  { value: 'FERRAMENTAS', label: 'Ferramentas' },
  { value: 'INFRA', label: 'Infraestrutura' },
  { value: 'IMPOSTOS', label: 'Impostos' },
  { value: 'MARKETING', label: 'Marketing' },
  { value: 'JURIDICO', label: 'Jurídico' },
  { value: 'OUTROS', label: 'Outros' },
]

interface Props {
  onSuccess: () => void
  onCancel: () => void
}

export function DespesaForm({ onSuccess, onCancel }: Props) {
  const [loading, setLoading] = useState(false)

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      data: new Date().toISOString().split('T')[0],
      tipo: 'VARIAVEL',
      pago: true,
    },
  })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      const res = await fetch('/api/despesas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error('Erro ao salvar')
      toast.success('Despesa cadastrada!')
      onSuccess()
    } catch {
      toast.error('Erro ao salvar despesa')
    } finally {
      setLoading(false)
    }
  }

  const errors = form.formState.errors

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      {/* Descrição */}
      <div className="space-y-1">
        <Label>Descrição</Label>
        <Input
          placeholder="Ex: Salário desenvolvedor, Ferramenta X..."
          className="bg-zinc-800 border-zinc-700"
          {...form.register('descricao')}
        />
        {errors.descricao && <p className="text-xs text-red-400">{errors.descricao.message}</p>}
      </div>

      {/* Valor + Data */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Valor (R$)</Label>
          <Input
            type="number"
            step="0.01"
            placeholder="0,00"
            className="bg-zinc-800 border-zinc-700"
            {...form.register('valor', { valueAsNumber: true })}
          />
          {errors.valor && <p className="text-xs text-red-400">{errors.valor.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>Data</Label>
          <Input
            type="date"
            className="bg-zinc-800 border-zinc-700"
            {...form.register('data')}
          />
          {errors.data && <p className="text-xs text-red-400">{errors.data.message}</p>}
        </div>
      </div>

      {/* Categoria + Tipo */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Categoria</Label>
          <Select onValueChange={(v) => form.setValue('categoria', v as FormData['categoria'])}>
            <SelectTrigger className="bg-zinc-800 border-zinc-700">
              <SelectValue placeholder="Selecione..." />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIAS.map(c => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.categoria && <p className="text-xs text-red-400">{errors.categoria.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>Tipo</Label>
          <Select
            defaultValue="VARIAVEL"
            onValueChange={(v) => form.setValue('tipo', v as 'FIXA' | 'VARIAVEL')}
          >
            <SelectTrigger className="bg-zinc-800 border-zinc-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="FIXA">Fixa</SelectItem>
              <SelectItem value="VARIAVEL">Variável</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Subcategoria */}
      <div className="space-y-1">
        <Label>Subcategoria <span className="text-zinc-500 text-xs">(opcional)</span></Label>
        <Input
          placeholder="Ex: Pleno, ActiveCampaign, AWS..."
          className="bg-zinc-800 border-zinc-700"
          {...form.register('subcategoria')}
        />
      </div>

      {/* Pago */}
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="pago"
          className="w-4 h-4 accent-blue-500"
          defaultChecked
          {...form.register('pago')}
        />
        <Label htmlFor="pago" className="cursor-pointer">Já foi pago</Label>
      </div>

      {/* Botões */}
      <div className="flex gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel} className="flex-1">
          Cancelar
        </Button>
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? 'Salvando...' : 'Salvar Despesa'}
        </Button>
      </div>
    </form>
  )
}
