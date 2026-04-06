import { prisma } from '@/lib/db/prisma'
import { utmfyClient, UTMfyMetric } from './client'
import { parseCampaignName } from '@/lib/utils/parse-campaign-name'
import { subDays, format } from 'date-fns'

export interface SyncResult {
  operacaoId: string
  operacaoNome: string
  campanhas: number
  criativos: number
  success: number
  errors: number
  logId: string
  durationMs: number
}

// ─── MetricsSyncService ───────────────────────────────────────────────────────

export class MetricsSyncService {
  async syncAll(days = 30): Promise<SyncResult[]> {
    const operacoes = await prisma.operacao.findMany({
      where: { ativo: true, utmfyAccountId: { not: null } },
    })

    const results: SyncResult[] = []
    for (const op of operacoes) {
      const result = await this.syncOperacao(op.id, days)
      results.push(result)
    }
    return results
  }

  async syncOperacao(operacaoId: string, days = 30): Promise<SyncResult> {
    const operacao = await prisma.operacao.findUnique({ where: { id: operacaoId } })
    if (!operacao) throw new Error(`Operação ${operacaoId} não encontrada`)
    if (!operacao.utmfyAccountId) throw new Error(`Operação "${operacao.nome}" sem Dashboard ID UTMify`)

    const endDate = new Date()
    const startDate = subDays(endDate, days)
    const startDateStr = format(startDate, 'yyyy-MM-dd')
    const endDateStr = format(endDate, 'yyyy-MM-dd')
    const dashboardId = operacao.utmfyAccountId
    const startAt = Date.now()

    const log = await prisma.sincronizacaoLog.create({
      data: { fonte: 'UTMFY', tipo: 'METRICAS', status: 'RUNNING', inicio: new Date() },
    })

    let success = 0
    let errors = 0
    let campanhasCount = 0
    let criativosCount = 0

    try {
      // 1. Busca métricas por campanha (utmCampaign)
      const campanhaMetrics = await utmfyClient.getMetrics({
        dashboardId,
        startDate: startDateStr,
        endDate: endDateStr,
        level: 'campaign',
      })
      campanhasCount = campanhaMetrics.length

      for (const metric of campanhaMetrics) {
        try {
          await this.processMetric(operacaoId, metric, 'campaign')
          success++
        } catch (err) {
          console.error('[sync:campanha]', err)
          errors++
        }
      }

      // 2. Busca métricas por criativo (utmContent)
      const criativoMetrics = await utmfyClient.getCreativeMetrics(dashboardId, startDateStr, endDateStr)
      criativosCount = criativoMetrics.length

      for (const metric of criativoMetrics) {
        try {
          await this.processMetric(operacaoId, metric, 'ad')
          success++
        } catch (err) {
          console.error('[sync:criativo]', err)
          errors++
        }
      }

      const durationMs = Date.now() - startAt

      await prisma.sincronizacaoLog.update({
        where: { id: log.id },
        data: {
          status: 'SUCCESS',
          fim: new Date(),
          duracao: durationMs,
          registrosTotal: campanhasCount + criativosCount,
          registrosSucesso: success,
          registrosErro: errors,
        },
      })

      return { operacaoId, operacaoNome: operacao.nome, campanhas: campanhasCount, criativos: criativosCount, success, errors, logId: log.id, durationMs }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido'
      await prisma.sincronizacaoLog.update({
        where: { id: log.id },
        data: { status: 'ERROR', fim: new Date(), duracao: Date.now() - startAt, erro: msg },
      })
      throw err
    }
  }

  // ─── Processamento ──────────────────────────────────────────────────────────

  private async processMetric(operacaoId: string, metric: UTMfyMetric, level: 'campaign' | 'ad'): Promise<void> {
    // 1. Campanha — busca por nome (utmCampaign é o nome, não ID do Meta)
    let campanha = await prisma.campanha.findFirst({
      where: { operacaoId, nome: metric.campaign_name },
    })

    if (!campanha) {
      const parsed = parseCampaignName(metric.campaign_name)
      campanha = await prisma.campanha.create({
        data: {
          operacaoId,
          nome: metric.campaign_name,
          externalId: metric.campaign_id !== metric.campaign_name ? metric.campaign_id : null,
          tipo: parsed.tipo,
          dataLancamento: parsed.dataLancamento,
          estrutura: parsed.estrutura.raw,
          numCampanhas: parsed.estrutura.campanhas,
          numConjuntos: parsed.estrutura.conjuntos,
          numAnuncios: parsed.estrutura.anuncios,
          variacao: parsed.variacao ?? null,
          status: 'ATIVA',
        },
      })
    }

    // 2. Criativo — só se nível ad e tiver nome
    let criativo = null
    if (level === 'ad' && metric.ad_name) {
      // Busca por nome do criativo (utmContent) dentro da operação
      const existingCriativo = await prisma.criativo.findFirst({
        where: {
          nome: metric.ad_name,
          conjunto: { campanha: { operacaoId } },
        },
      })

      if (existingCriativo) {
        criativo = existingCriativo
      } else {
        // Cria conjunto genérico para agrupar criativos por operação se não tiver um específico
        let conjunto = await prisma.conjunto.findFirst({
          where: { campanhaId: campanha.id, nome: 'UTMify (utmContent)' },
        })

        if (!conjunto) {
          conjunto = await prisma.conjunto.create({
            data: {
              campanhaId: campanha.id,
              nome: 'UTMify (utmContent)',
              status: 'ATIVA',
            },
          })
        }

        const numeroMatch = metric.ad_name.match(/#(\d+)|\b(\d+)\b/)
        const numero = numeroMatch ? parseInt(numeroMatch[1] ?? numeroMatch[2]) : 0

        criativo = await prisma.criativo.create({
          data: {
            conjuntoId: conjunto.id,
            numero,
            nome: metric.ad_name,
            status: 'ATIVA',
            tipo: 'IMAGE',
          },
        })
      }
    }

    // 3. Métricas derivadas
    const gasto = metric.spend
    const faturamento = metric.revenue
    const lucro = faturamento - gasto
    const cpa = metric.purchases > 0 ? gasto / metric.purchases : null
    const roi = gasto > 0 ? lucro / gasto : null
    const roas = gasto > 0 ? faturamento / gasto : null
    const taxaPvParaIc = metric.page_views && metric.initiate_checkout
      ? (metric.initiate_checkout / metric.page_views) * 100 : null
    const taxaIcParaConv = metric.initiate_checkout && metric.purchases
      ? (metric.purchases / metric.initiate_checkout) * 100 : null

    const metricDate = new Date(metric.date)
    metricDate.setUTCHours(0, 0, 0, 0)

    const payload = {
      impressoes: metric.impressions,
      alcance: metric.reach ?? null,
      frequencia: metric.frequency ?? null,
      cliques: metric.clicks,
      ctr: metric.ctr,
      cpc: metric.cpc,
      cpm: metric.cpm,
      pageViews: metric.page_views ?? 0,
      initiateCheckout: metric.initiate_checkout ?? 0,
      addToCart: metric.add_to_cart ?? null,
      conversoes: metric.purchases,
      faturamento,
      gasto,
      lucro,
      cpa,
      roi,
      roas,
      taxaPvParaIc,
      taxaIcParaConv,
      fonte: 'UTMFY' as const,
      sincronizadoEm: new Date(),
    }

    // conjuntoId e criativoId usam '' no where do unique (nullable fields)
    await prisma.metricaDiaria.upsert({
      where: {
        data_operacaoId_campanhaId_conjuntoId_criativoId: {
          data: metricDate,
          operacaoId,
          campanhaId: campanha.id,
          conjuntoId: criativo ? (await prisma.criativo.findUnique({ where: { id: criativo.id }, select: { conjuntoId: true } }))?.conjuntoId ?? '' : '',
          criativoId: criativo?.id ?? '',
        },
      },
      create: {
        data: metricDate,
        operacaoId,
        campanhaId: campanha.id,
        conjuntoId: criativo ? (await prisma.criativo.findUnique({ where: { id: criativo.id }, select: { conjuntoId: true } }))?.conjuntoId : undefined,
        criativoId: criativo?.id,
        ...payload,
      },
      update: payload,
    })
  }
}

export const metricsSyncService = new MetricsSyncService()
