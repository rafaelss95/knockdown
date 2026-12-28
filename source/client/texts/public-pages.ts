import { countedText } from '@rafaelss95/toolkit/counted-text';
import { IMPORT_FILE_RETENTION_DAY_COUNT } from '#source/domain/import-file';

export const aboutText = {
  description: 'Caderno de análise para grupos que compram imóveis em leilão.',
  enter: 'Entrar no Knockdown',
  note: 'Um caderno de análise para grupos que compram imóveis em leilão.',
  sections: [
    {
      paragraphs: [
        'Reúne os lotes que o grupo acompanha, calcula o custo e o retorno de cada um e registra os votos, os lances e as decisões.',
        'Não é leiloeira, não dá lance, não guarda dinheiro e não substitui advogado ou contador.',
      ],
      title: 'O que o Knockdown faz',
    },
    {
      paragraphs: [
        'Só pessoas convidadas. O login é feito com a conta Google, e o Knockdown usa o e-mail dela para saber quem está entrando.',
      ],
      title: 'Quem pode entrar',
    },
  ],
  title: 'Knockdown',
} as const;
export const privacyText = {
  backLink: 'Sobre o Knockdown',
  description: 'Quais dados o Knockdown guarda, para que usa e como apagar.',
  sections: [
    {
      paragraphs: [
        'O login é feito com o Google por meio do Cloudflare Access, que recebe os dados básicos da conta para confirmar quem é você. O Knockdown recebe e guarda só o seu e-mail. Ele não recebe a sua senha e não acessa Gmail, Drive, contatos nem agenda.',
        'O e-mail serve para liberar a entrada, identificar você nos grupos e enviar convites e resumos do grupo, quando esses envios estão ligados.',
      ],
      title: 'Dados da conta Google',
    },
    {
      paragraphs: [
        'O seu nome no Knockdown, que começa com a primeira parte do e-mail e pode ser mudado. Os grupos, os convites e a lista de e-mails que podem entrar. Os lotes, custos, dívidas, lances, votos e o histórico de quem fez o quê.',
        `As listas de imóveis enviadas ficam guardadas por ${countedText(IMPORT_FILE_RETENTION_DAY_COUNT, 'dia', 'dias')}.`,
      ],
      title: 'Dados que você e o grupo registram',
    },
    {
      paragraphs: [
        'O navegador guarda preferências, como o tema, e o cookie que mantém o login. A Cloudflare registra acessos e erros para manter o serviço funcionando.',
        'As fotos dos lotes são carregadas direto do site da CAIXA, que recebe o endereço IP do seu navegador. Não há anúncios nem ferramentas de rastreamento.',
      ],
      title: 'Dados técnicos',
    },
    {
      paragraphs: [
        'As pessoas do mesmo grupo veem o que é registrado nele. Quem administra o acesso vê a lista de e-mails que podem entrar.',
        'Fora isso, os dados ficam só com a Cloudflare, que hospeda o Knockdown, inclusive em servidores nos Estados Unidos. Não vendemos dados e não os usamos para publicidade nem para treinar modelos.',
      ],
      title: 'Com quem os dados são compartilhados',
    },
    {
      paragraphs: [
        'Os dados ficam guardados enquanto a conta existir. Na opção Excluir conta, você sai de todos os grupos, o e-mail sai da conta e os grupos em que só você está são apagados. O seu nome continua no histórico dos outros grupos com a marca (excluído).',
        'Excluir a conta não apaga o e-mail da lista de acesso nem dos convites antigos. Para isso, faça um pedido pelo contato abaixo. As cópias de segurança guardam versões anteriores por cerca de um ano.',
      ],
      title: 'Retenção e exclusão',
    },
    {
      paragraphs: [
        'Você pode pedir para ver, corrigir ou apagar os seus dados. Fale com quem convidou você ou escreva para o e-mail de suporte que o Google mostra na tela de login, ao clicar no nome do Knockdown.',
        'Se esta política mudar, a nova versão e a data aparecem nesta página.',
      ],
      title: 'Seus direitos e contato',
    },
  ],
  title: 'Política de privacidade',
} as const;

export function privacyUpdatedText(date: string): string {
  return `Atualizada em ${date}.`;
}

export type PublicText = {
  description: string;
  sections: ReadonlyArray<PublicTextSection>;
  title: string;
};

type PublicTextSection = { paragraphs: ReadonlyArray<string>; title: string };
