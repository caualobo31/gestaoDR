import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { startOfDay, endOfDay, subDays } from 'date-fns'

// GET /api/metricas
// Query: operacaoId?, campanhaId?, conjuntoId?, criativoId?, days? (default 30), level? (campaign|adset|ad)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const operacaoId = searchParams.get('operacaoId') ?? undefined
    const campanhaId = searchParams.get('campanhaId') ?? undefined
    const conjuntoId = searchParams.get('conjuntoId') ?? undefined
    const criativoId = searchParams.get('criativoId') ?? undefined
    const days = Math.min(parseInt(searchParams.get('days') ?? '30'), 365)

    const endDate = new Date()
    const startDate = subDays(endDate, days)

    const where = {
      data: { gte: startOfDay(startDate), lte: endOfDay(endDate) },
      ...(operacaoId && { operacaoId }),
      ...(campanhaId && { campanhaId }),
      ...(conjuntoId && { conjuntoId }),
      ...(criativoId && { criativoId }),
    }

    const metricas = await prisma.metricaDiaria.findMany({
      where,
      orderBy: { data: 'asc' },
      include: {
        campanha: { select: { id: true, nome: true, tipo: true, status: true } },
        conjunto: { select: { id: true, nome: true } },
        criativo: { select: { id: true, numero: true, nome: true, tipo: true } },
      },
    })

    // Totais agregados
    const totais = metricas.reduce(
      (acc, m) => ({
        impressoes: acc.impressoes + m.impressoes,
        cliques: acc.cliques + m.cliques,
        pageViews: acc.pageViews + m.pageViews,
        initiateCheckout: acc.initiateCheckout + m.initiateCheckout,
        conversoes: acc.conversoes + m.conversoes,
        faturamento: acc.faturamento + Number(m.faturamento),
        gasto: acc.gasto + Number(m.gasto),
        lucro: acc.lucro + Number(m.lucro),
      }),
      { impressoes: 0, cliques: 0, pageViews: 0, initiateCheckout: 0, conversoes: 0, faturamento: 0, gasto: 0, lucro: 0 }
    )

    const totalGasto = totais.gasto
    const totaisComCalculados = {
      ...totais,
      cpa: totais.conversoes > 0 ? totalGasto / totais.conversoes : null,
      roi: totalGasto > 0 ? totais.lucro / totalGasto : null,
      roas: totalGasto > 0 ? totais.faturamento / totalGasto : null,
      ctr: totais.impressoes > 0 ? (totais.cliques / totais.impressoes) * 100 : null,
    }

    return NextResponse.json({ data: metricas, totais: totaisComCalculados, count: metricas.length })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao buscar métricas' }, { status: 500 })
  }
}
