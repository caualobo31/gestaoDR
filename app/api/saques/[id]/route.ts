import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { z } from 'zod'

const updateSchema = z.object({
  status: z.enum(['PENDENTE', 'PROCESSANDO', 'CONCLUIDO', 'CANCELADO']).optional(),
  dataCredito: z.string().optional(),
  taxaGateway: z.number().min(0).optional(),
  transacaoId: z.string().optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const validated = updateSchema.parse(body)

    const current = await prisma.saque.findUnique({ where: { id } })
    if (!current) return NextResponse.json({ error: 'Saque não encontrado' }, { status: 404 })

    const taxa = validated.taxaGateway ?? Number(current.taxaGateway ?? 0)
    const valorLiquido = Number(current.valor) - taxa

    const saque = await prisma.saque.update({
      where: { id },
      data: {
        ...validated,
        dataCredito: validated.dataCredito ? new Date(validated.dataCredito) : undefined,
        valorLiquido,
      },
    })
    return NextResponse.json({ data: saque })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    console.error(error)
    return NextResponse.json({ error: 'Erro ao atualizar saque' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.saque.delete({ where: { id } })
    return NextResponse.json({ message: 'Saque removido' })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao remover saque' }, { status: 500 })
  }
}
