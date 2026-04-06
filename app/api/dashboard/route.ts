import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { startOfMonth, endOfMonth, subMonths, subDays, startOfDay, endOfDay, format } from 'date-fns'

export async function GET() {
  try {
    const hoje = new Date()
    const inicioMes = startOfMonth(hoje)
    const fimMes = endOfMonth(hoje)
    const inicio30d = startOfDay(subDays(hoje, 30))
    const fim30d = endOfDay(hoje)

    // Últimos 6 meses para gráficos
    const meses = Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(hoje, 5 - i)
      return { inicio: startOfMonth(d), fim: endOfMonth(d), label: format(d, 'MMM') }
    })

    const [
      ultimoFluxo,
      despesasMes,
      despesasPorCategoria,
      saquesPendentes,
      totalOperacoes,
      historicoFluxo,
      despesasPorMes,
      // Meta Ads — métricas 30 dias (nível campanha, sem criativo)
      metaTotal30d,
      // Meta Ads — por operação
      metaPorOperacao,
    ] = await Promise.all([
      prisma.fluxoCaixa.findFirst({ orderBy: { data: 'desc' } }),

      prisma.despesa.aggregate({
        where: { data: { gte: inicioMes, lte: fimMes } },
        _sum: { valor: true },
        _count: true,
      }),

      prisma.despesa.groupBy({
        by: ['categoria'],
        where: { data: { gte: inicioMes, lte: fimMes } },
        _sum: { valor: true },
        orderBy: { _sum: { valor: 'desc' } },
      }),

      prisma.saque.aggregate({
        where: { status: { in: ['PENDENTE', 'PROCESSANDO'] } },
        _sum: { valor: true },
        _count: true,
      }),

      prisma.operacao.count({ where: { ativo: true } }),

      prisma.fluxoCaixa.findMany({
        orderBy: { data: 'asc' },
        take: 30,
        select: { data: true, saldoDisponivel: true, saldoRetido: true, saldoTotal: true, entradasDia: true, saidasDia: true },
      }),

      Promise.all(
        meses.map(async (m) => {
          const agg = await prisma.despesa.aggregate({
            where: { data: { gte: m.inicio, lte: m.fim } },
            _sum: { valor: true },
          })
          return { mes: m.label, total: Number(agg._sum.valor ?? 0) }
        })
      ),

      // Total Meta Ads 30 dias (campanhas, sem criativos)
      prisma.metricaDiaria.aggregate({
        where: {
          criativoId: null,
          data: { gte: inicio30d, lte: fim30d },
        },
        _sum: { gasto: true, faturamento: true, lucro: true, conversoes: true, impressoes: true },
      }),

      // Meta por operação (30 dias)
      prisma.metricaDiaria.groupBy({
        by: ['operacaoId'],
        where: {
          criativoId: null,
          data: { gte: inicio30d, lte: fim30d },
        },
        _sum: { gasto: true, faturamento: true, lucro: true, conversoes: true },
      }),
    ])

    // Saques concluídos
    const saquesConcluidos = await prisma.saque.aggregate({
      where: { status: 'CONCLUIDO' },
      _sum: { valorLiquido: true },
    })

    // Nomes das operações para o resumo por operação
    const operacoesMap = await prisma.operacao.findMany({
      where: { id: { in: metaPorOperacao.map((m) => m.operacaoId).filter(Boolean) as string[] } },
      select: { id: true, nome: true },
    })
    const opNomeMap = new Map(operacoesMap.map((o) => [o.id, o.nome]))

    const metaGasto = Number(metaTotal30d._sum.gasto ?? 0)
    const metaFaturamento = Number(metaTotal30d._sum.faturamento ?? 0)
    const metaLucro = Number(metaTotal30d._sum.lucro ?? 0)
    const metaConversoes = metaTotal30d._sum.conversoes ?? 0

    return NextResponse.json({
      kpis: {
        saldoDisponivel: Number(ultimoFluxo?.saldoDisponivel ?? 0),
        saldoRetido: Number(ultimoFluxo?.saldoRetido ?? 0),
        saldoTotal: Number(ultimoFluxo?.saldoTotal ?? 0),
        despesasMes: Number(despesasMes._sum.valor ?? 0),
        despesasCount: despesasMes._count,
        saquesPendentes: Number(saquesPendentes._sum.valor ?? 0),
        saquesCount: saquesPendentes._count,
        totalRecebido: Number(saquesConcluidos._sum.valorLiquido ?? 0),
        operacoesAtivas: totalOperacoes,
        ultimaAtualizacao: ultimoFluxo?.data ?? null,
        proximoSaque: ultimoFluxo?.proximoSaqueValor
          ? { valor: Number(ultimoFluxo.proximoSaqueValor), data: ultimoFluxo.proximoSaqueData }
          : null,
      },

      // Meta Ads — últimos 30 dias
      meta: {
        gasto: metaGasto,
        faturamento: metaFaturamento,
        lucro: metaLucro,
        conversoes: metaConversoes,
        roi: metaGasto > 0 ? metaLucro / metaGasto : null,
        roas: metaGasto > 0 ? metaFaturamento / metaGasto : null,
        cpa: metaConversoes > 0 ? metaGasto / metaConversoes : null,
        porOperacao: metaPorOperacao.map((m) => ({
          operacaoId: m.operacaoId,
          operacaoNome: opNomeMap.get(m.operacaoId ?? '') ?? 'Desconhecido',
          gasto: Number(m._sum.gasto ?? 0),
          faturamento: Number(m._sum.faturamento ?? 0),
          lucro: Number(m._sum.lucro ?? 0),
          conversoes: m._sum.conversoes ?? 0,
        })),
      },

      historicoFluxo: historicoFluxo.map((r) => ({
        data: format(new Date(r.data), 'dd/MM'),
        disponivel: Number(r.saldoDisponivel),
        retido: Number(r.saldoRetido),
        total: Number(r.saldoTotal),
        entradas: Number(r.entradasDia),
        saidas: Number(r.saidasDia),
      })),

      despesasPorCategoria: despesasPorCategoria.map((d) => ({
        categoria: d.categoria,
        valor: Number(d._sum.valor ?? 0),
      })),

      despesasPorMes,
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao carregar dashboard' }, { status: 500 })
  }
}
