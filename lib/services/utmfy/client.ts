// ─── Configuração ─────────────────────────────────────────────────────────────

const MCP_URL = process.env.UTMFY_MCP_URL ?? ''

// ─── Tipos internos MCP ───────────────────────────────────────────────────────

interface McpRawObject {
  id: string
  name: string
  campaignId?: string
  adsetId?: string | null
  adId?: string | null
  trafficSource?: string
  level?: string

  // Financeiro (centavos)
  spend: number
  revenue: number
  grossRevenue?: number
  profit: number

  // Conversão
  approvedOrdersCount: number
  cpa: number | null
  roi: number | null
  roas: number

  // Funil
  landingPageViews?: number
  initiateCheckout?: number

  // Tráfego
  impressions: number
  inlineLinkClicks?: number
  inlineLinkClickCtr?: number
  cpm?: number
  costPerInlineLinkClick?: number | null
}

// ─── Tipo público usado pelo sync ─────────────────────────────────────────────

export interface UTMfyMetric {
  date: string
  campaign_id: string
  campaign_name: string
  adset_id?: string
  adset_name?: string
  ad_id?: string
  ad_name?: string

  impressions: number
  reach?: number
  frequency?: number
  clicks: number
  ctr: number
  cpc: number
  cpm: number

  page_views?: number
  initiate_checkout?: number
  add_to_cart?: number

  purchases: number
  revenue: number   // reais
  spend: number     // reais
}

export interface GetMetricsParams {
  dashboardId?: string
  adAccountIds?: string[]
  startDate: string  // YYYY-MM-DD
  endDate: string
  level?: 'campaign' | 'adset' | 'ad'
}

// ─── UTMfyClient ──────────────────────────────────────────────────────────────

export class UTMfyClient {
  get isConfigured(): boolean {
    return Boolean(MCP_URL)
  }

  /** Chama uma tool MCP via HTTP */
  async callMcp<T>(toolName: string, args: Record<string, unknown>): Promise<T> {
    if (!MCP_URL) throw new Error('UTMFY_MCP_URL não configurado')

    const res = await fetch(MCP_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method: 'tools/call',
        params: { name: toolName, arguments: args },
      }),
    })

    if (!res.ok) throw new Error(`MCP HTTP ${res.status}: ${await res.text()}`)

    const data = (await res.json()) as {
      result?: { content: Array<{ type: string; text: string }>; isError?: boolean }
      error?: { message: string }
    }

    if (data.error) throw new Error(`MCP: ${data.error.message}`)
    const text = data.result?.content?.find((c) => c.type === 'text')?.text
    if (!text) throw new Error('MCP: resposta sem conteúdo')

    if (data.result?.isError) throw new Error(`MCP erro: ${text}`)
    return JSON.parse(text) as T
  }

  /** Lista dashboards do usuário */
  async getDashboards() {
    return this.callMcp<Array<{ id: string; name: string }>>('get_dashboards', {})
  }

  /**
   * Busca métricas por período e normaliza centavos → reais.
   * Usa get_utms_ad_objects agrupado por campaignId para obter dados reais.
   */
  async getMetrics(params: GetMetricsParams): Promise<UTMfyMetric[]> {
    if (!this.isConfigured) {
      throw new Error('UTMify não configurado. Defina UTMFY_MCP_URL no .env')
    }
    if (!params.dashboardId) {
      throw new Error('dashboardId é obrigatório. Cadastre o Dashboard ID da UTMify na operação.')
    }

    const dashboardId = params.dashboardId
    const from = `${params.startDate}T00:00:00-03:00`
    const to = `${params.endDate}T23:59:59-03:00`

    // Determina o groupBy conforme o nível pedido
    const groupByMap: Record<string, string> = {
      campaign: 'utmCampaign',
      adset: 'utmCampaign',
      ad: 'utmCampaign',
    }
    const groupBy = groupByMap[params.level ?? 'campaign']

    const args: Record<string, unknown> = {
      dashboardId,
      groupBy,
      dateRange: { from, to },
    }

    const result = await this.callMcp<{ results: McpRawObject[] }>('get_utms_ad_objects', args)
    const objects = result.results ?? []

    const today = new Date().toISOString().split('T')[0]

    return objects.map((obj): UTMfyMetric => this.normalizeObject(obj, today, params.level ?? 'campaign'))
  }

  /**
   * Busca métricas por criativo (utmContent) separadamente.
   * Retorna array com nome do criativo + métricas.
   */
  async getCreativeMetrics(dashboardId: string, startDate: string, endDate: string): Promise<UTMfyMetric[]> {
    if (!this.isConfigured) throw new Error('UTMify não configurado')

    const from = `${startDate}T00:00:00-03:00`
    const to = `${endDate}T23:59:59-03:00`

    const result = await this.callMcp<{ results: McpRawObject[] }>('get_utms_ad_objects', {
      dashboardId,
      groupBy: 'utmContent',
      dateRange: { from, to },
    })

    const today = new Date().toISOString().split('T')[0]
    return (result.results ?? []).map((obj) => this.normalizeObject(obj, today, 'ad'))
  }

  private normalizeObject(obj: McpRawObject, date: string, level: string): UTMfyMetric {
    return {
      date,
      campaign_id: obj.campaignId ?? obj.id,
      campaign_name: level === 'campaign' ? obj.name : (obj.campaignId ?? obj.id),
      adset_id: obj.adsetId ?? undefined,
      adset_name: undefined,
      ad_id: level === 'ad' ? obj.id : undefined,
      ad_name: level === 'ad' ? obj.name : undefined,

      impressions: obj.impressions,
      clicks: obj.inlineLinkClicks ?? 0,
      ctr: obj.inlineLinkClickCtr ?? 0,
      cpc: (obj.costPerInlineLinkClick ?? 0) / 100,
      cpm: obj.cpm ?? 0,

      page_views: obj.landingPageViews ?? 0,
      initiate_checkout: obj.initiateCheckout ?? 0,

      purchases: obj.approvedOrdersCount,
      revenue: obj.revenue / 100,
      spend: obj.spend / 100,
    }
  }

  /** Resumo do dashboard por período */
  async getDashboardSummary(startDate: string, endDate: string, dashboardId: string) {
    return this.callMcp('get_dashboard_summary', {
      dashboardId,
      dateRange: {
        from: `${startDate}T00:00:00-03:00`,
        to: `${endDate}T23:59:59-03:00`,
      },
    })
  }
}

export const utmfyClient = new UTMfyClient()
