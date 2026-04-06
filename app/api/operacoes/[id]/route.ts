import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { z } from 'zod'

const updateSchema = z.object({
  nome: z.string().min(1).optional(),
  descricao: z.string().optional(),
  ativo: z.boolean().optional(),
  pixelId: z.string().optional(),
  utmfyAccountId: z.string().optional(),
  ordem: z.number().int().optional(),
})

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const operacao = await prisma.operacao.findUnique({
      where: { id },
      include: { campanhas: { orderBy: { dataLancamento: 'desc' } } },
    })
    if (!operacao) {
      return NextResponse.json({ error: 'Operação não encontrada' }, { status: 404 })
    }
    return NextResponse.json({ data: operacao })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao buscar operação' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const validated = updateSchema.parse(body)

    const operacao = await prisma.operacao.update({ where: { id }, data: validated })
    return NextResponse.json({ data: operacao })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    console.error(error)
    return NextResponse.json({ error: 'Erro ao atualizar operação' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.operacao.delete({ where: { id } })
    return NextResponse.json({ message: 'Operação removida' })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao remover operação' }, { status: 500 })
  }
}
