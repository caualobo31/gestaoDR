import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { z } from 'zod'

const createSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  descricao: z.string().optional(),
  pixelId: z.string().optional(),
  utmfyAccountId: z.string().optional(),
  ordem: z.number().int().optional(),
})

export async function GET() {
  try {
    const operacoes = await prisma.operacao.findMany({
      orderBy: { ordem: 'asc' },
      include: {
        _count: {
          select: { campanhas: true },
        },
      },
    })
    return NextResponse.json({ data: operacoes })
  } catch (error) {
    console.error('Erro ao buscar operações:', error)
    return NextResponse.json({ error: 'Erro ao buscar operações' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = createSchema.parse(body)

    const operacao = await prisma.operacao.create({ data: validated })
    return NextResponse.json({ data: operacao }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    console.error('Erro ao criar operação:', error)
    return NextResponse.json({ error: 'Erro ao criar operação' }, { status: 500 })
  }
}
