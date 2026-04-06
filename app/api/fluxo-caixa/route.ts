import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { z } from 'zod'

const upsertSchema = z.object({
  data: z.string().min(1),
  saldoDisponivel: z.number(),
  saldoRetido: z.number(),
  proximoSaqueValor: z.number().optional(),
  proximoSaqueData: z.string().optional(),
  entradasDia: z.number().default(0),
  saidasDia: z.number().default(0),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limite = parseInt(searchParams.get('limite') ?? '30')

    const registros = await prisma.fluxoCaixa.findMany({
      orderBy: { data: 'desc' },
      take: limite,
    })

    const ultimo = registros[0] ?? null

    return NextResponse.json({ data: registros, ultimo })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao buscar fluxo de caixa' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = upsertSchema.parse(body)

    const dataObj = new Date(validated.data)
    const saldoTotal = validated.saldoDisponivel + validated.saldoRetido

    const registro = await prisma.fluxoCaixa.upsert({
      where: { data: dataObj },
      create: {
        data: dataObj,
        saldoDisponivel: validated.saldoDisponivel,
        saldoRetido: validated.saldoRetido,
        saldoTotal,
        proximoSaqueValor: validated.proximoSaqueValor,
        proximoSaqueData: validated.proximoSaqueData ? new Date(validated.proximoSaqueData) : undefined,
        entradasDia: validated.entradasDia,
        saidasDia: validated.saidasDia,
        fonte: 'MANUAL',
      },
      update: {
        saldoDisponivel: validated.saldoDisponivel,
        saldoRetido: validated.saldoRetido,
        saldoTotal,
        proximoSaqueValor: validated.proximoSaqueValor,
        proximoSaqueData: validated.proximoSaqueData ? new Date(validated.proximoSaqueData) : undefined,
        entradasDia: validated.entradasDia,
        saidasDia: validated.saidasDia,
      },
    })

    return NextResponse.json({ data: registro }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    console.error(error)
    return NextResponse.json({ error: 'Erro ao salvar fluxo de caixa' }, { status: 500 })
  }
}
