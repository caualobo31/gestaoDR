import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { parseCampaignName } from '@/lib/utils/parse-campaign-name'
import { subDays, startOfDay, endOfDay } from 'date-fns'
import { z } from 'zod'

const createSchema = z.object({
  operacaoId: z.string().min(1),
  nome: z.string().min(1),
  tipo: z.enum(['ABO', 'CBO', 'MANUAL']).optional(),
  dataLancamento: z.string().optional(),
  numConjuntos: z.number().int().min(1).optional(),
  numAnuncios: z.number().int().min(1).optional(),
  budget: z.number().positive().optional(),
  budgetType: z.string().optional(),
  objetivo: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const operacaoId = searchParams.get('operacaoId') ?? undefined
    const status = searchParams.get('status') ?? undefined
    const days = Math.min(parseInt(searchParams.get('days') ?? '30'), 365)

    const endDate = new Date()
    const startDate = subDays(endDate, days)

    // Campanhas com dados básicos
    const campanhas = await prisma.campanha.findMany({
      where: {
        ...(operacaoId ? { operacaoId } : {}),
        ...(status ? { status: status as 'ATIVA' | 'PAUSADA' | 'ENCERRADA' | 'TESTE' } : {}),
      },
      include: {
        operacao: { select: { id: true, nome: true } },
        _count: { select: { conjuntos: true } },
      },
      orderBy: { dataLancamento: 'desc' },
    })

    // Métricas agregadas por campanha no período
    const metricas = await prisma.metricaDiaria.groupBy({
      by: ['campanhaId'],
      where: {
        campanhaId: { in: campanhas.map((c) => c.id) },
        criativoId: null, // só métricas de nível campanha
        data: { gte: startOfDay(startDate), lte: endOfDay(endDate) },
      },
      _sum: {
        impressoes: true,
        cliques: true,
        conversoes: true,
        faturamento: true,
        gasto: true,
        lucro: true,
        pageViews: true,
        initiateCheckout: true,
      },
    })

    const metricasMap = new Map(metricas.map((m) => [m.campanhaId, m]))

    const result = campanhas.map((c) => {
      const m = metricasMap.get(c.id)
      const gasto = Number(m?._sum.gasto ?? 0)
      const faturamento = Number(m?._sum.faturamento ?? 0)
      const lucro = Number(m?._sum.lucro ?? 0)
      const conversoes = m?._sum.conversoes ?? 0

      return {
        ...c,
        metricas: m
          ? {
              impressoes: m._sum.impressoes ?? 0,
              cliques: m._sum.cliques ?? 0,
              conversoes,
              pageViews: m._sum.pageViews ?? 0,
              initiateCheckout: m._sum.initiateCheckout ?? 0,
              faturamento,
              gasto,
              lucro,
              cpa: conversoes > 0 ? gasto / conversoes : null,
              roi: gasto > 0 ? lucro / gasto : null,
              roas: gasto > 0 ? faturamento / gasto : null,
            }
          : null,
      }
    })

    return NextResponse.json({ data: result })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao buscar campanhas' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = createSchema.parse(body)
    const parsed = parseCampaignName(validated.nome)

    const campanha = await prisma.campanha.create({
      data: {
        operacaoId: validated.operacaoId,
        nome: validated.nome,
        tipo: validated.tipo ?? parsed.tipo,
        dataLancamento: validated.dataLancamento
          ? new Date(validated.dataLancamento)
          : parsed.dataLancamento,
        estrutura: parsed.estrutura.raw || '1-1-1',
        variacao: parsed.variacao,
        numCampanhas: parsed.estrutura.campanhas || 1,
        numConjuntos: validated.numConjuntos ?? parsed.estrutura.conjuntos ?? 1,
        numAnuncios: validated.numAnuncios ?? parsed.estrutura.anuncios ?? 1,
        budget: validated.budget,
        budgetType: validated.budgetType,
        objetivo: validated.objetivo ?? 'CONVERSIONS',
      },
    })
    return NextResponse.json({ data: campanha }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    console.error(error)
    return NextResponse.json({ error: 'Erro ao criar campanha' }, { status: 500 })
  }
}
