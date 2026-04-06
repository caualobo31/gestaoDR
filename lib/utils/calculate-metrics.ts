export interface MetricasCalculadas {
  ctr: number
  cpc: number
  lucro: number
  cpa: number
  roi: number
  roas: number
  taxaPvParaIc: number | null
  taxaIcParaConv: number | null
}

export function calculateMetrics(params: {
  impressoes: number
  cliques: number
  gasto: number
  conversoes: number
  faturamento: number
  pageViews?: number
  initiateCheckout?: number
}): MetricasCalculadas {
  const { impressoes, cliques, gasto, conversoes, faturamento, pageViews, initiateCheckout } = params

  const ctr = impressoes > 0 ? (cliques / impressoes) * 100 : 0
  const cpc = cliques > 0 ? gasto / cliques : 0
  const lucro = faturamento - gasto
  const cpa = conversoes > 0 ? gasto / conversoes : 0
  const roi = gasto > 0 ? lucro / gasto : 0
  const roas = gasto > 0 ? faturamento / gasto : 0

  const taxaPvParaIc =
    pageViews && initiateCheckout && pageViews > 0
      ? (initiateCheckout / pageViews) * 100
      : null

  const taxaIcParaConv =
    initiateCheckout && conversoes && initiateCheckout > 0
      ? (conversoes / initiateCheckout) * 100
      : null

  return { ctr, cpc, lucro, cpa, roi, roas, taxaPvParaIc, taxaIcParaConv }
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function formatPercent(value: number, decimals = 2): string {
  return `${value.toFixed(decimals)}%`
}

export function formatMultiplier(value: number, decimals = 2): string {
  return `${value.toFixed(decimals)}x`
}
