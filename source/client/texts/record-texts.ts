import { formatWholePercent } from '#source/client/format';
import {
  LOW_PRICE_IN_BASIS_POINTS,
  RecordAlert,
  RecordFlag,
  NoticeKind,
  SaleObject,
} from '#source/domain/record-reading';

const MORTGAGE_PATTERN = /\bhipoteca/u;
const FIDUCIARY_SALE_PATTERN = /alienacao fiduciaria/u;
const UNAVAILABILITY_PATTERN = /\bindisponibilidade/u;
const INALIENABILITY_PATTERN = /\binalienabilidade/u;
const USUFRUCT_PATTERN = /\busufruto/u;
const ADVERSE_POSSESSION_PATTERN = /\busucapiao/u;
const GIVEN_IN_PAYMENT_PATTERN = /dacao em pagamento/u;
const LEASE_PATTERN = /\blocacao\b/u;
const LAND_FEE_PATTERN = /\bforeir|\baforamento|\benfiteuse|terreno de marinha|\blaudemio/u;
const CANCELED_LIEN_PATTERN = /cancelamento d[ae] penhora|penhora[^.]{0,60}cancelad/gu;
const LIEN_PATTERN = /\bpenhora\b/gu;
const recordAlertTexts: Readonly<Record<RecordAlert, string>> = {
  [RecordAlert.ADVERSE_POSSESSION]: 'Usucapião na matrícula: o curso desaconselha participar.',
  [RecordAlert.ATTACHMENTS]:
    'Penhoras na matrícula: monte a ordem de pagamento (trabalhista, tributos, garantia real e as demais por data). A baixa vem depois da arrematação.',
  [RecordAlert.BARE_OWNERSHIP]:
    'Nua-propriedade: sem uso nem aluguel enquanto durar o usufruto, que pode ser vitalício.',
  [RecordAlert.CREDITORS_RANKING]:
    'O edital não diz quem paga a dívida que o lance não cobrir: monte o concurso de credores.',
  [RecordAlert.DATES_UNNOTIFIED]:
    'O devedor não foi avisado das datas do leilão (art. 27, § 2º-A, da Lei 9.514). Se isso anula o leilão é tema para o advogado.',
  [RecordAlert.DEBTOR_NOTICES_UNKNOWN]:
    'Leilão extrajudicial: confira se a intimação para purgar a mora foi registrada e se o devedor foi avisado das datas do leilão.',
  [RecordAlert.DEBTOR_UNNOTIFIED]:
    'O devedor não foi intimado para purgar a mora: a falta dessa intimação pode anular a consolidação e o leilão (art. 26 e art. 30 da Lei 9.514).',
  [RecordAlert.FIDUCIARY_LIEN]:
    'Alienação fiduciária: no leilão judicial vai só o direito do devedor, e o saldo pode ficar com você.',
  [RecordAlert.FOREIRO]:
    'Imóvel foreiro: a transferência paga laudêmio e o imóvel paga foro todo ano. Confira os valores com a SPU ou com o senhorio antes do lance.',
  [RecordAlert.IDEAL_FRACTION]:
    'Parte ideal: você vira dono junto com outras pessoas e não decide sozinho sobre o imóvel.',
  [RecordAlert.INALIENABILITY]:
    'Inalienabilidade: não impede o leilão, e o juiz a cancela depois da arrematação.',
  [RecordAlert.LEASE]:
    'Locação na matrícula: um contrato com vigência e averbado pode valer contra você.',
  [RecordAlert.LOW_PRICE]: `Lance abaixo de ${formatWholePercent(LOW_PRICE_IN_BASIS_POINTS)} da avaliação: risco de preço vil no leilão judicial. Na Justiça do Trabalho a regra pode ser outra.`,
  [RecordAlert.MORTGAGE_UNNOTIFIED]:
    'Hipoteca sem a intimação do credor confirmada: não a trate como cancelada sem ler o processo com advogado.',
  [RecordAlert.OTHER_DEBTS_TO_BUYER]:
    'Outros débitos ficam com o arrematante: o condomínio pode passar a você.',
  [RecordAlert.PAID_FROM_PRICE]:
    'IPTU e condomínio saem do lance e a diferença é sua: some as dívidas e compare com o lance.',
  [RecordAlert.RIGHTS]:
    'Leilão de direitos: o saldo do contrato pode ficar com você, e ITBI e registro podem sair em dobro.',
  [RecordAlert.SEPARATE_PARKING]:
    'Vaga com matrícula própria: confira se a vaga vai junto no leilão.',
  [RecordAlert.SETTLEMENT_IN_KIND]:
    'Dação em pagamento: o dono atual recebeu o imóvel por uma dívida. Confira as dívidas dele.',
  [RecordAlert.STALE_APPRAISAL]:
    'Laudo com mais de um ano: atualize a avaliação pelo índice do tribunal antes de calcular o lance.',
  [RecordAlert.UNAVAILABILITY]:
    'Indisponibilidade: não impede o leilão. Peça o cancelamento em cada processo depois da arrematação.',
  [RecordAlert.USUFRUCT]: 'Usufruto: quem tem o direito precisa ser intimado da data do leilão.',
};

export function recordAlertText(alert: RecordAlert): string {
  return recordAlertTexts[alert];
}

export function recordFlagPatterns(): ReadonlyArray<RecordFlagPattern> {
  return [
    { flag: RecordFlag.MORTGAGE, pattern: MORTGAGE_PATTERN },
    { flag: RecordFlag.FIDUCIARY_LIEN, pattern: FIDUCIARY_SALE_PATTERN },
    { flag: RecordFlag.UNAVAILABILITY, pattern: UNAVAILABILITY_PATTERN },
    { flag: RecordFlag.INALIENABILITY, pattern: INALIENABILITY_PATTERN },
    { flag: RecordFlag.USUFRUCT, pattern: USUFRUCT_PATTERN },
    { flag: RecordFlag.ADVERSE_POSSESSION, pattern: ADVERSE_POSSESSION_PATTERN },
    { flag: RecordFlag.SETTLEMENT_IN_KIND, pattern: GIVEN_IN_PAYMENT_PATTERN },
    { flag: RecordFlag.LEASE, pattern: LEASE_PATTERN },
    { flag: RecordFlag.FOREIRO, pattern: LAND_FEE_PATTERN },
  ];
}

export function attachmentPatterns(): AttachmentPatterns {
  return { canceled: CANCELED_LIEN_PATTERN, mentioned: LIEN_PATTERN };
}

const saleObjectLabels: Readonly<Record<SaleObject, string>> = {
  [SaleObject.BARE_OWNERSHIP]: 'Nua-propriedade',
  [SaleObject.FULL_OWNERSHIP]: 'Propriedade plena',
  [SaleObject.IDEAL_FRACTION]: 'Parte ideal',
  [SaleObject.RIGHTS]: 'Direitos do devedor ou do comprador',
};

export function saleObjectLabel(saleObject: SaleObject): string {
  return saleObjectLabels[saleObject];
}

const recordFlagLabels: Readonly<Record<RecordFlag, string>> = {
  [RecordFlag.ADVERSE_POSSESSION]: 'Usucapião',
  [RecordFlag.FIDUCIARY_LIEN]: 'Alienação fiduciária',
  [RecordFlag.FOREIRO]: 'Imóvel foreiro (aforamento ou terreno de marinha)',
  [RecordFlag.INALIENABILITY]: 'Inalienabilidade',
  [RecordFlag.LEASE]: 'Locação averbada',
  [RecordFlag.MORTGAGE]: 'Hipoteca',
  [RecordFlag.SEPARATE_PARKING]: 'Vaga com matrícula própria',
  [RecordFlag.SETTLEMENT_IN_KIND]: 'Dação em pagamento',
  [RecordFlag.UNAVAILABILITY]: 'Indisponibilidade',
  [RecordFlag.USUFRUCT]: 'Usufruto',
};

export function recordFlagLabel(flag: RecordFlag): string {
  return recordFlagLabels[flag];
}

const noticeKindLabels: Readonly<Record<NoticeKind, string>> = {
  [NoticeKind.CREDITORS_RANKING]:
    'Cita CTN 130 e CPC 908, sem dizer quem paga o que o lance não cobrir',
  [NoticeKind.FREE_OF_LIENS]: 'Livre de ônus: o que o lance não cobrir é do devedor',
  [NoticeKind.OTHER_DEBTS_TO_BUYER]: 'Só CTN 130, e outros débitos ficam com o arrematante',
  [NoticeKind.PAID_FROM_PRICE]:
    'IPTU e condomínio saem do lance, e a diferença fica com o arrematante',
};

export function noticeKindLabel(kind: NoticeKind): string {
  return noticeKindLabels[kind];
}

export type AttachmentPatterns = { canceled: RegExp; mentioned: RegExp };

export type RecordFlagPattern = { flag: RecordFlag; pattern: RegExp };
