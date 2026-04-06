export interface ParsedCampaignName {
  tipo: 'ABO' | 'CBO' | 'MANUAL'
  dataLancamento: Date
  estrutura: {
    raw: string
    campanhas: number
    conjuntos: number
    anuncios: number
  }
  variacao: string | null
  valido: boolean
  erros?: string[]
}

/**
 * Parse do nome da campanha seguindo o padrão:
 * [TIPO] - [DATA] - [ESTRUTURA] - [VARIAÇÃO]
 *
 * Exemplos válidos:
 * - "ABO - 30.03 - 1-3-9 - V1"
 * - "CBO - 29.03 - 1-5-5 - V2"
 * - "ABO - 01.04 - 1-1-1"
 */
export function parseCampaignName(nome: string): ParsedCampaignName {
  const errors: string[] = []

  const pattern = /^(ABO|CBO|MANUAL)\s*-\s*(\d{2})\.(\d{2})\s*-\s*(\d+)-(\d+)-(\d+)(?:\s*-\s*(V\d+|\d+))?$/i

  const match = nome.trim().match(pattern)

  if (!match) {
    return {
      tipo: 'ABO',
      dataLancamento: new Date(),
      estrutura: { raw: '', campanhas: 0, conjuntos: 0, anuncios: 0 },
      variacao: null,
      valido: false,
      erros: ['Formato inválido. Use: TIPO - DD.MM - C-S-A - VX (ex: ABO - 30.03 - 1-3-9 - V1)'],
    }
  }

  const [, tipo, dia, mes, campanhas, conjuntos, anuncios, variacao] = match

  const ano = new Date().getFullYear()
  const dataLancamento = new Date(ano, parseInt(mes) - 1, parseInt(dia))

  if (isNaN(dataLancamento.getTime())) {
    errors.push('Data inválida')
  }

  const numCampanhas = parseInt(campanhas)
  const numConjuntos = parseInt(conjuntos)
  const numAnuncios = parseInt(anuncios)

  if (numCampanhas < 1) errors.push('Número de campanhas deve ser >= 1')
  if (numConjuntos < 1) errors.push('Número de conjuntos deve ser >= 1')
  if (numAnuncios < 1) errors.push('Número de anúncios deve ser >= 1')

  if (tipo.toUpperCase() === 'ABO' && numCampanhas !== 1) {
    errors.push('Campanhas ABO devem ter apenas 1 campanha')
  }

  return {
    tipo: tipo.toUpperCase() as 'ABO' | 'CBO' | 'MANUAL',
    dataLancamento,
    estrutura: {
      raw: `${campanhas}-${conjuntos}-${anuncios}`,
      campanhas: numCampanhas,
      conjuntos: numConjuntos,
      anuncios: numAnuncios,
    },
    variacao: variacao || null,
    valido: errors.length === 0,
    erros: errors.length > 0 ? errors : undefined,
  }
}

/**
 * Gera nome de campanha a partir de parâmetros
 */
export function generateCampaignName(params: {
  tipo: 'ABO' | 'CBO' | 'MANUAL'
  data: Date
  campanhas: number
  conjuntos: number
  anuncios: number
  variacao?: number
}): string {
  const dia = params.data.getDate().toString().padStart(2, '0')
  const mes = (params.data.getMonth() + 1).toString().padStart(2, '0')

  let nome = `${params.tipo} - ${dia}.${mes} - ${params.campanhas}-${params.conjuntos}-${params.anuncios}`

  if (params.variacao) {
    nome += ` - V${params.variacao}`
  }

  return nome
}
