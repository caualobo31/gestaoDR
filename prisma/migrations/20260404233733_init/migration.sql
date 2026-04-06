-- CreateEnum
CREATE TYPE "TipoCampanha" AS ENUM ('ABO', 'CBO', 'MANUAL');

-- CreateEnum
CREATE TYPE "StatusCampanha" AS ENUM ('ATIVA', 'PAUSADA', 'ENCERRADA', 'TESTE');

-- CreateEnum
CREATE TYPE "TipoCriativo" AS ENUM ('VIDEO', 'IMAGE', 'CAROUSEL', 'COLLECTION');

-- CreateEnum
CREATE TYPE "FonteDados" AS ENUM ('MANUAL', 'UTMFY', 'META_ADS', 'GATEWAY', 'CALCULADO');

-- CreateEnum
CREATE TYPE "CategoriaDespesa" AS ENUM ('EQUIPE', 'ADS', 'FERRAMENTAS', 'INFRA', 'IMPOSTOS', 'MARKETING', 'JURIDICO', 'OUTROS');

-- CreateEnum
CREATE TYPE "TipoDespesa" AS ENUM ('FIXA', 'VARIAVEL');

-- CreateEnum
CREATE TYPE "StatusSaque" AS ENUM ('PENDENTE', 'PROCESSANDO', 'CONCLUIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "TipoInsight" AS ENUM ('PERFORMANCE', 'ANOMALIA', 'OPORTUNIDADE', 'ALERTA', 'RECOMENDACAO');

-- CreateEnum
CREATE TYPE "Prioridade" AS ENUM ('BAIXA', 'MEDIA', 'ALTA', 'CRITICA');

-- CreateTable
CREATE TABLE "operacoes" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "pixelId" TEXT,
    "utmfyAccountId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "operacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campanhas" (
    "id" TEXT NOT NULL,
    "operacaoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "externalId" TEXT,
    "utmfyId" TEXT,
    "tipo" "TipoCampanha" NOT NULL,
    "dataLancamento" TIMESTAMP(3) NOT NULL,
    "estrutura" TEXT NOT NULL,
    "variacao" TEXT,
    "numCampanhas" INTEGER NOT NULL DEFAULT 1,
    "numConjuntos" INTEGER NOT NULL,
    "numAnuncios" INTEGER NOT NULL,
    "status" "StatusCampanha" NOT NULL DEFAULT 'ATIVA',
    "objetivo" TEXT NOT NULL DEFAULT 'CONVERSIONS',
    "budget" DECIMAL(10,2),
    "budgetType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campanhas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conjuntos" (
    "id" TEXT NOT NULL,
    "campanhaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "externalId" TEXT,
    "budget" DECIMAL(10,2),
    "status" "StatusCampanha" NOT NULL DEFAULT 'ATIVA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conjuntos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "criativos" (
    "id" TEXT NOT NULL,
    "conjuntoId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "nome" TEXT,
    "externalId" TEXT,
    "tipo" "TipoCriativo" NOT NULL,
    "formato" TEXT,
    "duracao" INTEGER,
    "urlMedia" TEXT,
    "headline" TEXT,
    "primaryText" TEXT,
    "description" TEXT,
    "callToAction" TEXT,
    "urlDestino" TEXT,
    "angulo" TEXT,
    "gancho" TEXT,
    "tags" TEXT[],
    "variacaoDe" TEXT,
    "status" "StatusCampanha" NOT NULL DEFAULT 'ATIVA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "criativos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metricas_diarias" (
    "id" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "operacaoId" TEXT,
    "campanhaId" TEXT,
    "conjuntoId" TEXT,
    "criativoId" TEXT,
    "impressoes" INTEGER NOT NULL DEFAULT 0,
    "alcance" INTEGER DEFAULT 0,
    "frequencia" DECIMAL(5,2),
    "cliques" INTEGER NOT NULL DEFAULT 0,
    "ctr" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "cpc" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "cpm" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "pageViews" INTEGER NOT NULL DEFAULT 0,
    "initiateCheckout" INTEGER NOT NULL DEFAULT 0,
    "addToCart" INTEGER DEFAULT 0,
    "conversoes" INTEGER NOT NULL DEFAULT 0,
    "faturamento" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "gasto" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "lucro" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "cpa" DECIMAL(10,2),
    "roi" DECIMAL(5,2),
    "roas" DECIMAL(5,2),
    "taxaPvParaIc" DECIMAL(5,2),
    "taxaIcParaConv" DECIMAL(5,2),
    "fonte" "FonteDados" NOT NULL DEFAULT 'MANUAL',
    "sincronizadoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "metricas_diarias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "despesas" (
    "id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,
    "data" DATE NOT NULL,
    "categoria" "CategoriaDespesa" NOT NULL,
    "subcategoria" TEXT,
    "tipo" "TipoDespesa" NOT NULL,
    "operacaoId" TEXT,
    "recorrente" BOOLEAN NOT NULL DEFAULT false,
    "recorrenciaMeses" INTEGER,
    "comprovante" TEXT,
    "notaFiscal" TEXT,
    "pago" BOOLEAN NOT NULL DEFAULT true,
    "dataPagamento" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "despesas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fluxo_caixa" (
    "id" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "saldoDisponivel" DECIMAL(10,2) NOT NULL,
    "saldoRetido" DECIMAL(10,2) NOT NULL,
    "saldoTotal" DECIMAL(10,2) NOT NULL,
    "proximoSaqueValor" DECIMAL(10,2),
    "proximoSaqueData" DATE,
    "entradasDia" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "saidasDia" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "fonte" "FonteDados" NOT NULL DEFAULT 'MANUAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fluxo_caixa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saques" (
    "id" TEXT NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,
    "dataSolicitacao" DATE NOT NULL,
    "dataCredito" DATE,
    "status" "StatusSaque" NOT NULL DEFAULT 'PENDENTE',
    "gateway" TEXT NOT NULL,
    "transacaoId" TEXT,
    "taxaGateway" DECIMAL(10,2),
    "valorLiquido" DECIMAL(10,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saques_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insights" (
    "id" TEXT NOT NULL,
    "tipo" "TipoInsight" NOT NULL,
    "prioridade" "Prioridade" NOT NULL DEFAULT 'MEDIA',
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "recomendacao" TEXT,
    "operacaoId" TEXT,
    "campanhaId" TEXT,
    "criativoId" TEXT,
    "metrica" TEXT,
    "valorAtual" DECIMAL(10,2),
    "valorAnterior" DECIMAL(10,2),
    "variacao" DECIMAL(5,2),
    "dataInicio" DATE NOT NULL,
    "dataFim" DATE NOT NULL,
    "lido" BOOLEAN NOT NULL DEFAULT false,
    "arquivado" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insights_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "configuracoes" (
    "id" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "valor" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "descricao" TEXT,
    "categoria" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "configuracoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sincronizacao_logs" (
    "id" TEXT NOT NULL,
    "fonte" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "registrosTotal" INTEGER,
    "registrosSucesso" INTEGER,
    "registrosErro" INTEGER,
    "inicio" TIMESTAMP(3) NOT NULL,
    "fim" TIMESTAMP(3),
    "duracao" INTEGER,
    "erro" TEXT,
    "detalhes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sincronizacao_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "campanhas_operacaoId_idx" ON "campanhas"("operacaoId");

-- CreateIndex
CREATE INDEX "campanhas_tipo_idx" ON "campanhas"("tipo");

-- CreateIndex
CREATE INDEX "campanhas_status_idx" ON "campanhas"("status");

-- CreateIndex
CREATE INDEX "campanhas_dataLancamento_idx" ON "campanhas"("dataLancamento");

-- CreateIndex
CREATE INDEX "conjuntos_campanhaId_idx" ON "conjuntos"("campanhaId");

-- CreateIndex
CREATE INDEX "criativos_conjuntoId_idx" ON "criativos"("conjuntoId");

-- CreateIndex
CREATE INDEX "criativos_numero_idx" ON "criativos"("numero");

-- CreateIndex
CREATE INDEX "metricas_diarias_data_idx" ON "metricas_diarias"("data");

-- CreateIndex
CREATE INDEX "metricas_diarias_operacaoId_data_idx" ON "metricas_diarias"("operacaoId", "data");

-- CreateIndex
CREATE INDEX "metricas_diarias_campanhaId_data_idx" ON "metricas_diarias"("campanhaId", "data");

-- CreateIndex
CREATE INDEX "metricas_diarias_criativoId_data_idx" ON "metricas_diarias"("criativoId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "metricas_diarias_data_operacaoId_campanhaId_conjuntoId_cria_key" ON "metricas_diarias"("data", "operacaoId", "campanhaId", "conjuntoId", "criativoId");

-- CreateIndex
CREATE INDEX "despesas_data_idx" ON "despesas"("data");

-- CreateIndex
CREATE INDEX "despesas_categoria_idx" ON "despesas"("categoria");

-- CreateIndex
CREATE INDEX "despesas_operacaoId_idx" ON "despesas"("operacaoId");

-- CreateIndex
CREATE INDEX "fluxo_caixa_data_idx" ON "fluxo_caixa"("data");

-- CreateIndex
CREATE UNIQUE INDEX "fluxo_caixa_data_key" ON "fluxo_caixa"("data");

-- CreateIndex
CREATE INDEX "saques_dataSolicitacao_idx" ON "saques"("dataSolicitacao");

-- CreateIndex
CREATE INDEX "insights_prioridade_lido_idx" ON "insights"("prioridade", "lido");

-- CreateIndex
CREATE INDEX "insights_tipo_idx" ON "insights"("tipo");

-- CreateIndex
CREATE UNIQUE INDEX "configuracoes_chave_key" ON "configuracoes"("chave");

-- CreateIndex
CREATE INDEX "sincronizacao_logs_fonte_createdAt_idx" ON "sincronizacao_logs"("fonte", "createdAt");

-- AddForeignKey
ALTER TABLE "campanhas" ADD CONSTRAINT "campanhas_operacaoId_fkey" FOREIGN KEY ("operacaoId") REFERENCES "operacoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conjuntos" ADD CONSTRAINT "conjuntos_campanhaId_fkey" FOREIGN KEY ("campanhaId") REFERENCES "campanhas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "criativos" ADD CONSTRAINT "criativos_conjuntoId_fkey" FOREIGN KEY ("conjuntoId") REFERENCES "conjuntos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metricas_diarias" ADD CONSTRAINT "metricas_diarias_operacaoId_fkey" FOREIGN KEY ("operacaoId") REFERENCES "operacoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metricas_diarias" ADD CONSTRAINT "metricas_diarias_campanhaId_fkey" FOREIGN KEY ("campanhaId") REFERENCES "campanhas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metricas_diarias" ADD CONSTRAINT "metricas_diarias_conjuntoId_fkey" FOREIGN KEY ("conjuntoId") REFERENCES "conjuntos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metricas_diarias" ADD CONSTRAINT "metricas_diarias_criativoId_fkey" FOREIGN KEY ("criativoId") REFERENCES "criativos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "despesas" ADD CONSTRAINT "despesas_operacaoId_fkey" FOREIGN KEY ("operacaoId") REFERENCES "operacoes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
