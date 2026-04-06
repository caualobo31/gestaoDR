import { NextRequest, NextResponse } from 'next/server'
import { parseCampaignName, generateCampaignName } from '@/lib/utils/parse-campaign-name'
import { z } from 'zod'

const parseSchema = z.object({ nome: z.string() })

const generateSchema = z.object({
  tipo: z.enum(['ABO', 'CBO', 'MANUAL']),
  data: z.string(),
  campanhas: z.number().int().min(1),
  conjuntos: z.number().int().min(1),
  anuncios: z.number().int().min(1),
  variacao: z.number().int().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (body.nome !== undefined) {
      const { nome } = parseSchema.parse(body)
      return NextResponse.json({ data: parseCampaignName(nome) })
    }

    const validated = generateSchema.parse(body)
    const nome = generateCampaignName({
      ...validated,
      data: new Date(validated.data),
    })
    return NextResponse.json({ data: { nome, preview: parseCampaignName(nome) } })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    return NextResponse.json({ error: 'Erro ao processar nome' }, { status: 500 })
  }
}
