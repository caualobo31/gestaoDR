import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { z } from 'zod'

const updateSchema = z.object({
  nome: z.string().optional(),
  status: z.enum(['ATIVA', 'PAUSADA', 'ENCERRADA', 'TESTE']).optional(),
  budget: z.number().positive().optional(),
  objetivo: z.string().optional(),
})

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const campanha = await prisma.campanha.findUnique({
      where: { id },
      include: {
        operacao: true,
        conjuntos: { include: { criativos: true } },
      },
    })
    if (!campanha) {
      return NextResponse.json({ error: 'Campanha não encontrada' }, { status: 404 })
    }
    return NextResponse.json({ data: campanha })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao buscar campanha' }, { status: 500 })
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

    const campanha = await prisma.campanha.update({ where: { id }, data: validated })
    return NextResponse.json({ data: campanha })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    console.error(error)
    return NextResponse.json({ error: 'Erro ao atualizar campanha' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.campanha.delete({ where: { id } })
    return NextResponse.json({ message: 'Campanha removida' })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao remover campanha' }, { status: 500 })
  }
}
