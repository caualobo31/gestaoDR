import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { subDays, startOfDay, endOfDay } from 'date-fns'

// GET /api/criativos
// Query: operacaoId?, days? (default 30), orderBy? (lucro|gasto|roas|roi|conversoes)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const operacaoId = searchParams.get('operacaoId') ?? undefined
    const days = Math.min(parseInt(searchParams.get('days') ?? '30'), 365)
    const orderBy = searchParams.get('orderBy') ?? 'lucro'

    const endDate = new Date()
    const startDate = subDays(endDate, days)

    // Agrupa métricas por criativo (soma do período)
    const metricas = await prisma.metricaDiaria.groupBy({
      by: ['criativoId', 'operacaoId', 'campanhaId'],
      where: {
        criativoId: { not: null },
        data: { gte: startOfDay(startDate), lte: endOfDay(endDate) },
        ...(operacaoId && { operacaoId }),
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
      _count: { criativoId: true },
    })

    // Enriquece com dados do criativo, campanha e operação
    const enriched = await Promise.all(
      metricas.map(async (m) => {
        const [criativo, campanha, operacao] = await Promise.all([
          m.criativoId
            ? prisma.criativo.findUnique({ where: { id: m.criativoId } })
            : null,
          m.campanhaId
            ? prisma.campanha.findUnique({
                where: { id: m.campanhaId },
                select: { id: true, nome: true, tipo: true },
              })
            : null,
          m.operacaoId
            ? prisma.operacao.findUnique({
                where: { id: m.operacaoId },
                select: { id: true, nome: true },
              })
            : null,
        ])

        const gasto = Number(m._sum.gasto ?? 0)
        const faturamento = Number(m._sum.faturamento ?? 0)
        const lucro = Number(m._sum.lucro ?? 0)
        const conversoes = m._sum.conversoes ?? 0

        return {
          criativoId: m.criativoId,
          criativo,
          campanha,
          operacao,
          metricas: {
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
            ctr: (m._sum.impressoes ?? 0) > 0
              ? ((m._sum.cliques ?? 0) / (m._sum.impressoes ?? 1)) * 100
              : null,
          },
        }
      })
    )

    // Filtra criativos sem nome útil e ordena
    const filtered = enriched.filter(
      (e) => e.criativo?.nome && !e.criativo.nome.includes('{{') && e.criativo.nome !== 'None'
    )

    const sorted = filtered.sort((a, b) => {
      const map: Record<string, number> = {
        lucro: b.metricas.lucro - a.metricas.lucro,
        gasto: b.metricas.gasto - a.metricas.gasto,
        conversoes: b.metricas.conversoes - a.metricas.conversoes,
        roas: (b.metricas.roas ?? 0) - (a.metricas.roas ?? 0),
        roi: (b.metricas.roi ?? 0) - (a.metricas.roi ?? 0),
      }
      return map[orderBy] ?? map.lucro
    })

    // Totais globais (ou por operação)
    const totais = sorted.reduce(
      (acc, e) => ({
        gasto: acc.gasto + e.metricas.gasto,
        faturamento: acc.faturamento + e.metricas.faturamento,
        lucro: acc.lucro + e.metricas.lucro,
        conversoes: acc.conversoes + e.metricas.conversoes,
      }),
      { gasto: 0, faturamento: 0, lucro: 0, conversoes: 0 }
    )

    return NextResponse.json({ data: sorted, totais, count: sorted.length })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao buscar criativos' }, { status: 500 })
  }
}
