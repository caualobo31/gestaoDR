import { prisma } from '@/lib/db/prisma'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/calculate-metrics'
import { TrendingDown, Wallet, Clock, ArrowDownCircle } from 'lucide-react'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

async function getFinanceiroData() {
  const hoje = new Date()
  const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1)
  const fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 1)

  const [despesasMes, ultimoFluxo, saquesPendentes] = await Promise.all([
    prisma.despesa.aggregate({
      where: { data: { gte: inicioMes, lt: fimMes } },
      _sum: { valor: true },
      _count: true,
    }),
    prisma.fluxoCaixa.findFirst({ orderBy: { data: 'desc' } }),
    prisma.saque.aggregate({
      where: { status: { in: ['PENDENTE', 'PROCESSANDO'] } },
      _sum: { valor: true },
      _count: true,
    }),
  ])

  return { despesasMes, ultimoFluxo, saquesPendentes }
}

export default async function FinanceiroPage() {
  const { despesasMes, ultimoFluxo, saquesPendentes } = await getFinanceiroData()

  const cards = [
    {
      title: 'Saldo Disponível',
      value: formatCurrency(Number(ultimoFluxo?.saldoDisponivel ?? 0)),
      sub: 'Dinheiro já sacado',
      icon: Wallet,
      color: 'text-green-400',
      href: '/financeiro/fluxo-caixa',
    },
    {
      title: 'Saldo Retido',
      value: formatCurrency(Number(ultimoFluxo?.saldoRetido ?? 0)),
      sub: 'Aguardando saque no gateway',
      icon: Clock,
      color: 'text-yellow-400',
      href: '/financeiro/fluxo-caixa',
    },
    {
      title: 'Despesas do Mês',
      value: formatCurrency(Number(despesasMes._sum.valor ?? 0)),
      sub: `${despesasMes._count} lançamentos`,
      icon: TrendingDown,
      color: 'text-red-400',
      href: '/financeiro/despesas',
    },
    {
      title: 'Saques Pendentes',
      value: formatCurrency(Number(saquesPendentes._sum.valor ?? 0)),
      sub: `${saquesPendentes._count} solicitação(ões)`,
      icon: ArrowDownCircle,
      color: 'text-blue-400',
      href: '/financeiro/saques',
    },
  ]

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Financeiro</h1>
        <p className="text-zinc-400 mt-1">Visão consolidada do seu caixa</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map(({ title, value, sub, icon: Icon, color, href }) => (
          <Link key={title} href={href}>
            <Card className="bg-zinc-900 border-zinc-800 hover:border-zinc-600 transition-colors cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-zinc-400">{title}</CardTitle>
                <Icon className={`w-4 h-4 ${color}`} />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-white">{value}</p>
                <p className="text-xs text-zinc-500 mt-1">{sub}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Próximo saque */}
      {ultimoFluxo?.proximoSaqueValor && (
        <Card className="bg-zinc-900 border-zinc-800 border-l-4 border-l-blue-500">
          <CardContent className="pt-4">
            <p className="text-sm text-zinc-400">Próximo saque previsto</p>
            <p className="text-xl font-bold text-blue-400 mt-1">
              {formatCurrency(Number(ultimoFluxo.proximoSaqueValor))}
            </p>
            {ultimoFluxo.proximoSaqueData && (
              <p className="text-xs text-zinc-500 mt-1">
                Previsto para {new Date(ultimoFluxo.proximoSaqueData).toLocaleDateString('pt-BR')}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Links de ação */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { href: '/financeiro/despesas', title: 'Gerenciar Despesas', desc: 'Cadastre e categorize seus gastos' },
          { href: '/financeiro/fluxo-caixa', title: 'Fluxo de Caixa', desc: 'Atualize saldo disponível e retido' },
          { href: '/financeiro/saques', title: 'Saques', desc: 'Registre e acompanhe saques do gateway' },
        ].map(({ href, title, desc }) => (
          <Link key={href} href={href}>
            <Card className="bg-zinc-900 border-zinc-800 hover:border-zinc-600 transition-colors cursor-pointer h-full">
              <CardContent className="pt-6">
                <p className="font-semibold text-white">{title}</p>
                <p className="text-sm text-zinc-400 mt-1">{desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
