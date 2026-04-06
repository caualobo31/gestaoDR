import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { z } from 'zod'

const updateSchema = z.object({
  descricao: z.string().min(1).optional(),
  valor: z.number().positive().optional(),
  data: z.string().optional(),
  categoria: z.enum(['EQUIPE', 'ADS', 'FERRAMENTAS', 'INFRA', 'IMPOSTOS', 'MARKETING', 'JURIDICO', 'OUTROS']).optional(),
  subcategoria: z.string().optional(),
  tipo: z.enum(['FIXA', 'VARIAVEL']).optional(),
  pago: z.boolean().optional(),
  dataPagamento: z.string().optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const validated = updateSchema.parse(body)

    const despesa = await prisma.despesa.update({
      where: { id },
      data: {
        ...validated,
        data: validated.data ? new Date(validated.data) : undefined,
        dataPagamento: validated.dataPagamento ? new Date(validated.dataPagamento) : undefined,
      },
    })
    return NextResponse.json({ data: despesa })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    console.error(error)
    return NextResponse.json({ error: 'Erro ao atualizar despesa' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.despesa.delete({ where: { id } })
    return NextResponse.json({ message: 'Despesa removida' })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao remover despesa' }, { status: 500 })
  }
}
