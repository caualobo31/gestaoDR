'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  TrendingUp,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Megaphone,
  Check,
  X,
  Plug,
} from 'lucide-react'
import { toast } from 'sonner'

// ─── Schema ────────────────────────────────────────────────────────────────────

const schema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  descricao: z.string().optional(),
  pixelId: z.string().optional(),
  utmfyAccountId: z.string().optional(),
  ordem: z.number().int().optional(),
})

type FormData = z.infer<typeof schema>

interface Operacao {
  id: string
  nome: string
  descricao: string | null
  ativo: boolean
  ordem: number
  pixelId: string | null
  utmfyAccountId: string | null
  _count: { campanhas: number }
  createdAt: string
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function OperacoesPage() {
  const [operacoes, setOperacoes] = useState<Operacao[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [syncLoading, setSyncLoading] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const fetchOperacoes = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/operacoes')
      const json = await res.json()
      setOperacoes(json.data ?? [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchOperacoes() }, [])

  const openCreate = () => {
    setEditId(null)
    reset({ nome: '', descricao: '', pixelId: '', utmfyAccountId: '', ordem: 0 })
    setShowForm(true)
  }

  const openEdit = (op: Operacao) => {
    setEditId(op.id)
    reset({
      nome: op.nome,
      descricao: op.descricao ?? '',
      pixelId: op.pixelId ?? '',
      utmfyAccountId: op.utmfyAccountId ?? '',
      ordem: op.ordem,
    })
    setShowForm(true)
  }

  const onSubmit = async (data: FormData) => {
    setSaving(true)
    try {
      const url = editId ? `/api/operacoes/${editId}` : '/api/operacoes'
      const method = editId ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error(await res.text())
      toast.success(editId ? 'Operação atualizada' : 'Operação criada')
      setShowForm(false)
      setEditId(null)
      fetchOperacoes()
    } catch {
      toast.error('Erro ao salvar operação')
    } finally {
      setSaving(false)
    }
  }

  const deleteOperacao = async (id: string) => {
    if (!confirm('Excluir esta operação? Todos os dados vinculados serão removidos.')) return
    try {
      await fetch(`/api/operacoes/${id}`, { method: 'DELETE' })
      toast.success('Operação excluída')
      fetchOperacoes()
    } catch {
      toast.error('Erro ao excluir')
    }
  }

  const syncOperacao = async (id: string) => {
    setSyncLoading(id)
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operacaoId: id, days: 7 }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error ?? 'Erro na sincronização')
        return
      }
      const result = json.results?.[0]
      toast.success(`Sync concluído: ${result?.success ?? 0} métricas importadas`)
    } catch {
      toast.error('Erro ao sincronizar')
    } finally {
      setSyncLoading(null)
    }
  }

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-[1200px]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-data text-foreground tracking-tight">Operações</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Produtos e contas da agência</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-primary text-primary-foreground text-sm font-medium px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nova Operação
        </button>
      </div>

      {/* Form modal inline */}
      {showForm && (
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-foreground">
              {editId ? 'Editar Operação' : 'Nova Operação'}
            </h2>
            <button onClick={() => setShowForm(false)}>
              <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
            </button>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Nome *</label>
                <input
                  {...register('nome')}
                  placeholder="Ex: Produto A"
                  className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-ring"
                />
                {errors.nome && <p className="text-xs text-destructive mt-1">{errors.nome.message}</p>}
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Descrição</label>
                <input
                  {...register('descricao')}
                  placeholder="Descrição opcional"
                  className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Pixel ID (Meta)</label>
                <input
                  {...register('pixelId')}
                  placeholder="Ex: 1234567890"
                  className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm font-data text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  UTMfy Account ID <span className="text-primary">*</span>
                </label>
                <input
                  {...register('utmfyAccountId')}
                  placeholder="ID da conta na UTMfy"
                  className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm font-data text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-ring"
                />
                <p className="text-xs text-muted-foreground mt-1">Necessário para sincronizar métricas</p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground border border-border rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                {editId ? 'Salvar' : 'Criar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lista */}
      {loading ? (
        <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">
          <RefreshCw className="w-4 h-4 animate-spin mr-2" />
          Carregando...
        </div>
      ) : operacoes.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 gap-3 text-muted-foreground">
          <TrendingUp className="w-8 h-8 opacity-30" />
          <p className="text-sm">Nenhuma operação cadastrada</p>
          <button onClick={openCreate} className="text-xs text-primary hover:text-primary/80">
            Criar primeira operação
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {operacoes.map((op) => (
            <div key={op.id} className="bg-card border border-border rounded-xl p-5 space-y-4">
              {/* Header card */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{op.nome}</p>
                    {op.descricao && (
                      <p className="text-xs text-muted-foreground mt-0.5">{op.descricao}</p>
                    )}
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${op.ativo ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                  {op.ativo ? 'Ativa' : 'Inativa'}
                </span>
              </div>

              {/* Stats */}
              <div className="flex gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Megaphone className="w-3 h-3" />
                  {op._count.campanhas} campanha(s)
                </span>
                {op.utmfyAccountId && (
                  <span className="flex items-center gap-1 text-primary">
                    <Plug className="w-3 h-3" />
                    UTMfy conectado
                  </span>
                )}
              </div>

              {/* IDs */}
              {(op.pixelId || op.utmfyAccountId) && (
                <div className="space-y-1 text-xs">
                  {op.pixelId && (
                    <div className="flex gap-2">
                      <span className="text-muted-foreground w-16">Pixel:</span>
                      <span className="font-data text-foreground truncate">{op.pixelId}</span>
                    </div>
                  )}
                  {op.utmfyAccountId && (
                    <div className="flex gap-2">
                      <span className="text-muted-foreground w-16">UTMfy:</span>
                      <span className="font-data text-foreground truncate">{op.utmfyAccountId}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-1 border-t border-border">
                {op.utmfyAccountId && (
                  <button
                    onClick={() => syncOperacao(op.id)}
                    disabled={syncLoading === op.id}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncLoading === op.id ? 'animate-spin' : ''}`} />
                    Sincronizar
                  </button>
                )}
                <div className="ml-auto flex gap-2">
                  <button
                    onClick={() => openEdit(op)}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  <button
                    onClick={() => deleteOperacao(op.id)}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
