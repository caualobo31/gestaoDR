import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { z } from 'zod'

const createSchema = z.object({
  descricao: z.string().min(1, 'Descrição é obrigatória'),
  valor: z.number().positive('Valor deve ser positivo'),
  data: z.string().min(1, 'Data é obrigatória'),
  categoria: z.enum(['EQUIPE', 'ADS', 'FERRAMENTAS', 'INFRA', 'IMPOSTOS', 'MARKETING', 'JURIDICO', 'OUTROS']),
  subcategoria: z.string().optional(),
  tipo: z.enum(['FIXA', 'VARIAVEL']),
  operacaoId: z.string().optional(),
  recorrente: z.boolean().default(false),
  recorrenciaMeses: z.number().int().optional(),
  pago: z.boolean().default(true),
  dataPagamento: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const categoria = searchParams.get('categoria')
    const tipo = searchParams.get('tipo')
    const operacaoId = searchParams.get('operacaoId')
    const mes = searchParams.get('mes') // YYYY-MM
    const pago = searchParams.get('pago')

    const whereData: Record<string, unknown> = {}
    if (categoria) whereData.categoria = categoria
    if (tipo) whereData.tipo = tipo
    if (operacaoId) whereData.operacaoId = operacaoId
    if (pago !== null) whereData.pago = pago === 'true'
    if (mes) {
      const [ano, m] = mes.split('-').map(Number)
      whereData.data = {
        gte: new Date(ano, m - 1, 1),
        lt: new Date(ano, m, 1),
      }
    }

    const despesas = await prisma.despesa.findMany({
      where: whereData,
      include: { operacao: { select: { nome: true } } },
      orderBy: { data: 'desc' },
    })

    const total = despesas.reduce((acc, d) => acc + Number(d.valor), 0)

    return NextResponse.json({ data: despesas, total })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao buscar despesas' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = createSchema.parse(body)

    const despesa = await prisma.despesa.create({
      data: {
        ...validated,
        data: new Date(validated.data),
        dataPagamento: validated.dataPagamento ? new Date(validated.dataPagamento) : undefined,
      },
    })

    return NextResponse.json({ data: despesa }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    console.error(error)
    return NextResponse.json({ error: 'Erro ao criar despesa' }, { status: 500 })
  }
}
