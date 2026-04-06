import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { metricsSyncService } from '@/lib/services/utmfy/sync'
import { utmfyClient } from '@/lib/services/utmfy/client'

// GET /api/sync — últimos logs de sincronização
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '20'), 100)

    const logs = await prisma.sincronizacaoLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    })

    return NextResponse.json({ logs })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao buscar logs' }, { status: 500 })
  }
}

// POST /api/sync — dispara sincronização
// Body: { operacaoId?: string, days?: number }
export async function POST(req: NextRequest) {
  try {
    if (!utmfyClient.isConfigured) {
      return NextResponse.json(
        { error: 'UTMfy não configurado. Defina UTMFY_API_URL e UTMFY_API_KEY no .env' },
        { status: 422 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const { operacaoId, days = 7 } = body as { operacaoId?: string; days?: number }

    if (operacaoId) {
      const result = await metricsSyncService.syncOperacao(operacaoId, days)
      return NextResponse.json({ results: [result] })
    }

    const results = await metricsSyncService.syncAll(days)
    return NextResponse.json({ results })
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Erro desconhecido'
    console.error(error)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
