import { formatWholePercent } from '#source/client/format';
import { DEFAULT_AUCTIONEER_COMMISSION_IN_BASIS_POINTS } from '#source/contract/shared';
import { NEGOTIATION_DISCOUNT_IN_BASIS_POINTS } from '#source/domain/comparable';

export const termsSections = [
  {
    text: 'Um caderno de análise para grupos que compram imóveis em leilão. Não é leiloeira, não dá lance, não guarda dinheiro e não substitui advogado ou contador.',
    title: 'O que o Knockdown é',
  },
  {
    text: 'Guardamos o necessário para calcular o veredito e registrar quem decidiu o quê: conta Google, dados do grupo, lotes, lances, votos e histórico.',
    title: 'Seus dados',
  },
  {
    text: 'Não vendemos dados. Não usamos seus números para treinar modelos. Não compartilhamos com terceiros fora dos prestadores de infraestrutura.',
    title: 'O que não fazemos',
  },
  {
    text: 'Os dados ficam guardados enquanto a conta existir. Na opção Excluir conta, você sai de todos os grupos: o seu nome continua no histórico com a marca (excluído), o e-mail sai da conta, e os grupos em que só você está são apagados.',
    title: 'Retenção e exclusão',
  },
] as const satisfies ReadonlyArray<TermsSection>;
export const vocabularyTerms = [
  {
    definition:
      'Garantia de empréstimo em que o credor fica com o título do imóvel até o pagamento.',
    term: 'Alienação fiduciária',
  },
  { definition: 'Retorno mínimo sobre o custo que o grupo aceita.', term: 'Alvo' },
  { definition: 'Quanto cada sócio pode colocar no grupo até a venda.', term: 'Aporte máximo' },
  {
    definition: 'Lote que o grupo ganhou no leilão. O lance foi registrado como ganho.',
    term: 'Arrematado',
  },
  {
    definition:
      'Pessoa ou empresa cujo lance venceu. Paga a comissão do leiloeiro e as taxas do leilão.',
    term: 'Arrematante',
  },
  { definition: 'Momento em que um lance vence o lote.', term: 'Arrematação' },
  { definition: 'Valor que ninguém ainda registrou. Vira não calculado.', term: 'Ausente' },
  {
    definition: 'O Knockdown não move cards sozinho até o grupo salvar o alvo.',
    term: 'Automação pausada',
  },
  { definition: 'Valor que a avaliação do vendedor atribui ao imóvel.', term: 'Avaliação' },
  {
    definition:
      'Banco federal que vende imóveis retomados. Fonte das listas de lotes do Knockdown.',
    term: 'CAIXA',
  },
  { definition: 'Identificadores fiscais de pessoa física e de empresa.', term: 'CPF e CNPJ' },
  {
    definition: 'Dinheiro que o grupo precisa ter para pagar o lance e os custos antes de vender.',
    term: 'Caixa antes da venda',
  },
  {
    definition: 'Órgão que guarda as matrículas dos imóveis.',
    term: 'Cartório de registro de imóveis',
  },
  { definition: 'Dinheiro dado como garantia de um lance ou de uma proposta.', term: 'Caução' },
  {
    definition: 'Cada caso do lote, otimista, provável ou pessimista, com venda, prazo e custos.',
    term: 'Cenário',
  },
  {
    definition: 'De onde vem cada valor: confirmado, relato, hipótese ou ausente.',
    term: 'Classe dos números',
  },
  {
    definition: `Taxa paga pelo arrematante ao leiloeiro, geralmente ${formatWholePercent(DEFAULT_AUCTIONEER_COMMISSION_IN_BASIS_POINTS)} do lance.`,
    term: 'Comissão do leiloeiro',
  },
  {
    definition: 'Anúncios de imóveis próximos, usados para sugerir o preço de venda.',
    term: 'Comparáveis',
  },
  { definition: 'Taxa mensal do prédio.', term: 'Condomínio' },
  { definition: 'Valor com fonte citada.', term: 'Confirmado' },
  { definition: 'Taxa paga para vender o imóvel.', term: 'Corretagem' },
  { definition: 'Parte de cada sócio no grupo, em porcentagem.', term: 'Cota' },
  {
    definition: 'Lance somado aos custos estimados, como reforma, débitos e comissão.',
    term: 'Custo total',
  },
  {
    definition: 'Diferença entre o valor de avaliação e o preço, em porcentagem.',
    term: 'Desconto',
  },
  { definition: 'Retirada dos ocupantes para o comprador tomar posse.', term: 'Desocupação' },
  { definition: 'Contas pendentes do imóvel, como IPTU e condomínio.', term: 'Débitos' },
  { definition: 'Dívida com a prefeitura já inscrita para cobrança.', term: 'Dívida ativa' },
  {
    definition: 'Documento do leilão com as regras, o preço mínimo e as condições de pagamento.',
    term: 'Edital',
  },
  { definition: 'Instrumento público de transferência do imóvel.', term: 'Escritura' },
  {
    definition:
      'Fundo que pode pagar parte de um imóvel em algumas vendas. Fora do escopo por enquanto.',
    term: 'FGTS',
  },
  { definition: 'Quanto um sócio ainda precisa aportar para cobrir a sua cota.', term: 'Falta' },
  {
    definition: 'Empréstimo para pagar o imóvel. Fora do escopo por enquanto.',
    term: 'Financiamento',
  },
  {
    definition: 'Parte do imóvel que cabe a cada dono, quando há mais de um.',
    term: 'Fração ideal',
  },
  { definition: 'Colunas que mostram em que etapa está cada lote.', term: 'Funil' },
  { definition: 'Membros convidados que compram um lote juntos.', term: 'Grupo de compra' },
  { definition: 'Valor que o grupo supôs, sem fonte citada.', term: 'Hipótese' },
  { definition: 'Imposto anual da prefeitura sobre imóvel urbano.', term: 'IPTU' },
  { definition: 'Imposto da prefeitura sobre a transferência do imóvel.', term: 'ITBI' },
  { definition: 'Ato legal que coloca o comprador na posse do imóvel.', term: 'Imissão na posse' },
  { definition: 'Imposto sobre o lucro da venda.', term: 'Imposto de renda sobre o ganho' },
  {
    definition: 'Número da prefeitura que identifica o imóvel no IPTU.',
    term: 'Inscrição imobiliária',
  },
  {
    definition: 'O app. Guarda o endereço do edital e quem o registrou, não o PDF.',
    term: 'Knockdown',
  },
  { definition: 'Valor oferecido no leilão para comprar o lote.', term: 'Lance' },
  {
    definition: 'Maior lance cujas necessidades de caixa cabem nos aportes máximos.',
    term: 'Lance máximo pelo bolso',
  },
  { definition: 'Menor lance aceito em uma praça do leilão.', term: 'Lance mínimo' },
  { definition: 'Profissional habilitado que conduz o leilão.', term: 'Leiloeiro' },
  { definition: 'Venda pública em que vence o maior lance acima do mínimo.', term: 'Leilão' },
  {
    definition: 'Leilão feito pelo credor com base em alienação fiduciária, sem a Justiça.',
    term: 'Leilão extrajudicial',
  },
  { definition: 'Leilão determinado pela Justiça, com regras próprias.', term: 'Leilão judicial' },
  { definition: 'Venda da CAIXA em que propostas competem.', term: 'Licitação aberta' },
  { definition: 'Imóvel à venda no leilão, com código próprio.', term: 'Lote' },
  {
    definition: 'Agregador privado de anúncios de leilão. Fora do escopo por enquanto.',
    term: 'MSB',
  },
  { definition: 'Marcador do lance na régua do negócio.', term: 'Martelo' },
  { definition: 'Registro oficial do imóvel, com os donos e os ônus.', term: 'Matrícula' },
  {
    definition: 'Valor do meio entre os preços por m² dos anúncios comparáveis.',
    term: 'Mediana do m²',
  },
  {
    definition:
      'O que os outros membros e o Knockdown registraram nos seus grupos desde a última vez que você olhou.',
    term: 'Notificações',
  },
  { definition: 'Ocupação declarada do lote.', term: 'Ocupado, desocupado' },
  { definition: 'Fase do leilão. A segunda praça costuma ter preço mínimo menor.', term: 'Praça' },
  {
    definition: 'Valor que o grupo usa nos cálculos, como o alvo e o preço de venda.',
    term: 'Premissa',
  },
  {
    definition: 'Valores que o grupo usa para tudo que ninguém registrou no lote.',
    term: 'Premissas do grupo',
  },
  {
    definition: 'Valor abaixo do qual o imóvel não pode ser arrematado naquela praça.',
    term: 'Preço mínimo',
  },
  {
    definition: `Mediana do m² vezes a área do lote, menos ${formatWholePercent(NEGOTIATION_DISCOUNT_IN_BASIS_POINTS)} de negociação.`,
    term: 'Preço sugerido',
  },
  {
    definition: 'Lote sem tarefa crítica, com teto aprovado e voto do grupo.',
    term: 'Pronto para lance',
  },
  { definition: 'Obra para deixar o imóvel pronto para vender.', term: 'Reforma' },
  { definition: 'Valor que alguém disse, sem documento.', term: 'Relato' },
  {
    definition: 'Lotes que valem a pena e leilões da semana, na lista e no e-mail.',
    term: 'Resumo de hoje',
  },
  { definition: 'Lance que saiu da disputa, com o motivo registrado.', term: 'Retirado' },
  { definition: 'Lucro dividido pelo custo total.', term: 'Retorno sobre o custo' },
  { definition: 'Barra com o lance, os custos, o lucro e o martelo.', term: 'Régua do negócio' },
  {
    definition: 'Maior lance que o grupo aprovou por voto. Fica congelado até nova votação.',
    term: 'Teto aprovado',
  },
  { definition: 'Menor valor entre o teto de retorno e o teto do bolso.', term: 'Teto de lance' },
  { definition: 'Maior negócio que os aportes máximos cobrem.', term: 'Teto do bolso' },
  {
    definition: 'Sócio que se cadastra no leiloeiro e dá o lance do grupo.',
    term: 'Titular do lance',
  },
  { definition: 'Voto do grupo sobre cada lote novo.', term: 'Triagem' },
  {
    definition: 'Unidade produtiva isolada, vendida separada de uma empresa sob proteção judicial.',
    term: 'UPI',
  },
  {
    definition: 'Valor que a avaliação do vendedor atribui ao imóvel.',
    term: 'Valor de avaliação',
  },
  { definition: 'Venda da CAIXA a preço fixo, sem leilão.', term: 'Venda direta' },
  {
    definition: 'Se o lote atinge a meta do grupo no preço mínimo. Não é recomendação.',
    term: 'Veredito',
  },
  { definition: 'Visita autorizada para avaliar o prédio.', term: 'Vistoria' },
  {
    definition: 'Decisão do grupo, com a regra em vigor: todos ou maioria das cotas.',
    term: 'Voto',
  },
  { definition: 'Encargo registrado contra o imóvel.', term: 'Ônus' },
] as const satisfies ReadonlyArray<VocabularyTerm>;
export const caixaHeadings = [
  'N° do imóvel',
  'UF',
  'Cidade',
  'Bairro',
  'Endereço',
  'Preço',
  'Valor de avaliação',
  'Desconto',
  'Descrição',
  'Modalidade de venda',
  'Link de acesso',
] as const;

export type TermsSection = { text: string; title: string };

export type VocabularyTerm = { definition: string; term: string };
