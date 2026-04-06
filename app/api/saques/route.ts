import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { z } from 'zod'

const createSchema = z.object({
  valor: z.number().positive(),
  dataSolicitacao: z.string().min(1),
  dataCredito: z.string().optional(),
  gateway: z.string().min(1, 'Gateway é obrigatório'),
  transacaoId: z.string().optional(),
  taxaGateway: z.number().min(0).optional(),
})

export async function GET() {
  try {
    const saques = await prisma.saque.findMany({
      orderBy: { dataSolicitacao: 'desc' },
    })

    const totalPendente = saques
      .filter(s => s.status === 'PENDENTE' || s.status === 'PROCESSANDO')
      .reduce((acc, s) => acc + Number(s.valor), 0)

    const totalConcluido = saques
      .filter(s => s.status === 'CONCLUIDO')
      .reduce((acc, s) => acc + Number(s.valorLiquido ?? s.valor), 0)

    return NextResponse.json({ data: saques, totalPendente, totalConcluido })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao buscar saques' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = createSchema.parse(body)

    const valorLiquido = validated.taxaGateway
      ? validated.valor - validated.taxaGateway
      : validated.valor

    const saque = await prisma.saque.create({
      data: {
        valor: validated.valor,
        dataSolicitacao: new Date(validated.dataSolicitacao),
        dataCredito: validated.dataCredito ? new Date(validated.dataCredito) : undefined,
        gateway: validated.gateway,
        transacaoId: validated.transacaoId,
        taxaGateway: validated.taxaGateway,
        valorLiquido,
        status: 'PENDENTE',
      },
    })

    return NextResponse.json({ data: saque }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    console.error(error)
    return NextResponse.json({ error: 'Erro ao criar saque' }, { status: 500 })
  }
}
