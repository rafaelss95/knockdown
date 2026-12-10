# Knockdown: decisões de design e produto

Documento vivo. Cada decisão tomada no canvas do pen.dev entra aqui, para servir de base à implementação e às telas.

Arquivo de telas: `telas-antigas.pen`.

## 1. Texto e linguagem

- Não usar travessão nem ponto e vírgula nos textos da interface. Usar vírgula, dois-pontos ou ponto.
- Quando o texto não cabe: reticências (…) e tooltip com o texto completo.
- Valor vazio: "-".
- Números e dinheiro seguem o padrão brasileiro: R$ 56.425,89.
- Essas regras valem para as telas do app. A página de documentação do Knockdown (Ko1vt) ficou de fora da revisão de texto.

## 2. Fonte

- Uma fonte só em todo o app: Archivo, inclusive para números.
- Variáveis de fonte (display, body e mono) apontam para Archivo.
- A documentação antiga da página Knockdown mantém as fontes originais.

## 3. Cores e tema

- Tema escuro e tema claro, sempre desenhados juntos.
- Escuro: fundo #0E1113, superfície #171B1D, card #1E2326, texto #C8CCC5, texto secundário #9AA29E, muted #6F7873, linha #2A2F31.
- Claro: fundo #F3F4F1, superfície #FFFFFF, card #F7F8F4, texto #14171A, texto secundário #68706F, muted #8A918F, linha #E3E6DF.
- Evitar branco puro no escuro.
- Botão principal no escuro: fundo dourado #D8A44E, texto #171B1D. No claro: fundo #14171A, texto #F3F4F1. O dourado nunca é fundo de botão no claro, só cor de destaque em texto e ícone (#A2700F).
- Botão secundário: sem preenchimento, com contorno. No claro, contorno #E3E6DF e texto #14171A.
- Lógica dos botões por papel e tema:
  - Ação principal, escuro: fundo #D8A44E, texto #171B1D.
  - Ação principal, claro: fundo #14171A, texto #F3F4F1.
  - Ação secundária, escuro: fundo #2A2F31, contorno #6F7873, texto #C8CCC5.
  - Ação secundária, claro: sem fundo, contorno #8A918F (o #E3E6DF era claro demais sobre branco), texto #14171A.
  - Destaque em texto ou ícone, claro: #A2700F (nunca como fundo de botão).
  - Ação perigosa (remover, excluir): texto vermelho, sem fundo. Escuro #E08C7C, claro #C4501F.
- Botão secundário: fundo #2A2F31, contorno #6F7873, texto #C8CCC5. Nunca texto da mesma cor do fundo.
- Cor de status: planejado cinza, colocado dourado, ganho verde, retirado vermelho.
- Marca (símbolo do martelo no cabeçalho): quadrado dourado #D8A44E com martelo #171B1D. Nada de quadrado branco no escuro.
- A marca tem a mesma cor nos dois temas: quadrado #D8A44E e martelo #14171A. Não escurecer o quadrado no claro.
- O martelo batendo sobre o bloco (desenhado) é usado somente na logo do topo. Os vereditos usam o ícone Lucide `hammer`.

## 3b. Tabela canônica de cores

Fonte da verdade para cores. Qualquer cor fora desta tabela no canvas é uma discrepância. Tints de fundo de chip e badge são a cor base com alfa 1F (12%).

| Papel | Escuro | Claro |
| --- | --- | --- |
| Fundo da tela | #0E1113 | #F3F4F1 |
| Superfície (painéis, cards grandes) | #171B1D | #FFFFFF |
| Card dentro de superfície | #1E2326 | #F7F8F4 |
| Linha e contorno | #2A2F31 | #E3E6DF |
| Seleção (aba, item ativo) | #2A2F31 | #EEF0EB |
| Texto principal | #C8CCC5 | #14171A |
| Texto secundário | #9AA29E | #68706F |
| Muted (rótulos, legendas) | #8B938E | #5F6762 |
| Ação principal (fundo) | #D8A44E | #14171A |
| Texto sobre ação principal | #171B1D | #F3F4F1 |
| Destaque (ícone e texto de destaque) | #D8A44E | #A2700F |
| Texto de destaque | #D8B87A | #8F600D |
| Aviso (fundo) | #2A2118 | #FBF3E4 |
| Aviso (texto) | #D8B87A | #7A5A14 |
| Perigo (fundo) | #2A1917 | #F9E6DC |
| Perigo (texto e ícone) | #E08C7C | #A8431A |
| Sucesso (texto e ícone) | #6FBF95 | #2E6B4C |
| Sucesso (fundo) | #16241C | #E6F1EA |
| Marca (quadrado) | #D8A44E | #D8A44E |
| Marca (martelo) | #171B1D | #14171A |

Status de lance: planejado #9AA29E (escuro) e #68706F (claro); colocado #D8A44E e #A2700F; ganho #6FBF95 e #2E6B4C; retirado #E08C7C e #A8431A.

Veredito: vale a pena e ganho com o verde do tema; abaixo do alvo e risco a pesar com o destaque do tema; faltam dados com o cinza secundário; prejuízo e superado com o perigo do tema.

Estados de componente: hover clareia o fundo de ação principal; pressionado escurece um pouco; carregando esvanece. O texto de ação principal continua com o contraste do tema.

Discrepâncias (canvas comparado à tabela, 4 páginas: Telas escuro, Telas, referência de estados e página de componentes). Status atual: sem cores fora da tabela.

Corrigidas nesta rodada:
- #6FBF94 (fundo do badge) virou #6FBF95 no escuro e o tint de #2E6B4C no claro.
- #C4501F (perigo no claro) virou #A8431A.
- #2A3135, #22282B e #2F3538 viraram #2A2F31 no escuro e #E3E6DF no claro.
- #6F7873 (ícones e contornos) virou #8B938E no escuro e #5F6762 no claro.
- #F2F3EF (branco no escuro) virou #C8CCC5 no escuro e #14171A no claro.
- Células de confiança (#39403F, #3A4044, #3A4245, #D9DBD3, #5B6266) viraram #8B938E, nos dois temas.
- #E8A99C, #E39A8B e #D9634D (texto e fundo de perigo) viraram #E08C7C no escuro e #A8431A no claro.
- #E2B563 e #C4923E (hover e pressionado da referência) viraram #D8A44E no escuro e #A2700F no claro.

Também não restam #E8C48A (contorno dourado do aviso de automação, removido) nem #5A625E (nota da tarefa, trocada pelo tom da tabela).

Regras gerais:
- Texto sempre com contraste de 4,5 ou mais sobre o fundo onde está.
- Botão principal no escuro é dourado, no claro é preto. Nunca dourado de fundo no claro.
- Botão secundário não tem fundo. Contorno: #2A2F31 no escuro e #8A918F no claro.
- Placeholder de foto: fundo do card, contorno da linha, ícone no muted.
- Nunca usar branco puro no escuro (#FFFFFF) nem preto puro no claro.

## 4. Mobile first

- Toda tela tem versão mobile de 390px, em claro e em escuro.
- Estrutura: status bar (62px), cabeçalho fixo com título e ação principal, divisor, conteúdo rolável e barra inferior.
- Navegação na barra inferior com 5 abas: Lotes, Triagem, Meus lances, Grupos, Importações. A antiga aba "Quadro" foi renomeada para "Triagem", que descreve a ação de classificar os lotes por etapas. Decisão confirmada: a navegação fica embaixo, não no topo.
- Decisão: o botão do grupo ativo no topo (Aracaju) foi removido das telas desktop. Quem troca de grupo usa a aba "Grupos".
- "Grupos" é sempre um submenu, mesmo com um grupo só. Decisão do usuário, que substitui a ideia de ir direto à página do grupo.
- A aba "Grupos" abre um submenu com todos os grupos da pessoa. O grupo ativo tem um check dourado. A última linha é "Entrar ou criar grupo". O componente é "Submenu Grupos", com variantes de tema.
- No desktop, o submenu abre logo abaixo do item "Grupos" da navegação superior, com largura de 260px e o mesmo componente do mobile.
- No mobile, o submenu aparece acima da barra de abas, na tela de Grupo.
- Os nomes dos outros grupos são exemplos a definir. Hoje só existe o grupo Aracaju nas telas.
- Onboarding é tela de altura fixa (844px), com o botão principal no rodapé.
- Status das telas mobile está na seção 15.

## 5. Componentes

Componentes com variantes de tema (escuro e claro), no componente "Componentes mobile":

- Status Bar: variante por tema.
- Barra de abas: variante por tema. Aba selecionada recebe fundo de seleção e texto em negrito.
- Botão: variantes por tema e tamanho (cheio 48px, compacto 36px).
- Card Lote: variantes por tema e estado (repouso, arrastando). Tem alça ⋮⋮, código, badge de veredito, nome, valor e motivo.
- Vaga: área de destino do drop, variante por tema.

Componente avulso:

- Badge Situação: status e veredito. Tem ícone opcional, desligado por padrão e ligado para os vereditos.

Regra: telas reutilizam componentes. Não copiar frames.

## 6. Triagem e arrastar e soltar

- Cada card da triagem é arrastável, no desktop e no mobile. O card inteiro é a área de arraste. Não existe alça ⋮⋮ visível (decisão do usuário).
- No topo do card, o veredito (ícone e texto) fica alinhado à esquerda, e o código do lote à direita.
- Estado "arrastando": borda dourada.
- Coluna de destino mostra uma Vaga com o texto "Solte o card aqui".
- Todos os cards da triagem têm a mesma largura e a mesma altura (67px no desktop). Texto longo é cortado em reticências, com tooltip.
- Triagem mobile: colunas em seções recolhíveis, com a coluna Diligência aberta por padrão.
- Ação "Registrar lote manualmente": botão secundário no cabeçalho da triagem, no canto superior direito, no desktop e no mobile. Não fica dentro de cada coluna nem tem ícone de mais.
- Colunas da triagem, nesta ordem: Descobriu (casa com a busca salva), Em análise (vale no veredito), Diligência (edital e matrícula), Pronto para lance (sem tarefa crítica, teto aprovado e voto), Lance dado (lance registrado pelo titular), Arrematado (lance registrado como ganho) e Descartado (prejuízo no veredito ou voto de descarte).
- Cada coluna mostra a sua regra de entrada e a contagem de lotes.
- Banner "Automação pausada": aparece quando o grupo ainda não salvou o alvo. Texto: o Knockdown não move cards sozinho até o grupo salvar o alvo. Ação: "Salvar alvo".

## 7. Vereditos

Cada veredito tem texto e ícone Lucide. Os ícones usam a cor do texto ao lado e ficam alinhados à linha de base.

Cores dos vereditos (texto e ícone, iguais):
- Escuro: vale a pena e ganho #6FBF95, abaixo do alvo e risco a pesar #D8A44E, faltam dados #9AA29E, dá prejuízo e superado #E08C7C.
- Claro: vale a pena e ganho #2E6B4C, abaixo do alvo e risco a pesar #A2700F, faltam dados #68706F, dá prejuízo e superado #C4501F.
- Proposta pendente de aprovação: "faltam dados" passa a dourado (#D8A44E no escuro e #A2700F no claro), porque exige uma ação do grupo. Se aprovado, o ícone de círculo tracejado diferencia esse veredito de "abaixo do alvo" e "risco a pesar", que também são dourados. Espaço entre ícone e texto: 5px no badge, 6px nas linhas de veredito e 8px no destaque grande do lote. No destaque grande, a frase do veredito fica abaixo da linha do ícone e do texto, e não ao lado.

Regra de alinhamento ícone com texto (definida pelo usuário): a base do ícone fica na linha de base do texto, e a altura do ícone fica perto da altura das maiúsculas. Na prática:
- Vereditos pequenos (texto 11 a 12px): ícone de 10px.
- Destaque grande (texto 22 a 26px): ícone de 22px.
- Espaço embaixo do ícone: 1px nos textos de até 12px (9 a 12px), e 6px nos textos grandes (20 a 26px). A base do texto pequeno fica mais perto da parte de baixo da caixa do que a regra de porcentagem supunha, então 3px deixava o ícone alto.
- Todo par ícone e texto deve seguir essa regra, inclusive badges, links e botões. Pendência: aplicar nos badges e nos demais pares.

Os ícones de veredito não têm haste embaixo. A haste existe só na régua do lote, descrita na seção 11.

| Veredito (dado) | Texto exibido | Ícone | Cor |
| --- | --- | --- | --- |
| vale | vale a pena | Ícone leilão (componente próprio) | verde |
| abaixo do alvo | abaixo do alvo | trending-down | dourado |
| risco a pesar | risco a pesar | triangle-alert | dourado |
| incompleto | faltam dados | circle-dashed | cinza |
| prejuízo | prejuízo | circle-x | vermelho |
| superado | superado | history | vermelho |
| ganho | ganho | trophy | verde |

O martelo de "vale a pena" é o componente **Ícone leilão**, desenhado a partir do SVG de martelo batendo sobre o bloco. Tem variantes de tema e de tamanho:

- Tamanho 16px, com cabeça em 80%: usado no badge "Vale a pena" e nos ícones de veredito das tabelas.
- Voltamos ao ícone Lucide `hammer` (decisão do usuário): 12px nos vereditos das tabelas e nos badges, e 22px no destaque grande do lote e do dossiê, com o espaço inferior que alinha o ícone à linha de base.
- O componente "Ícone leilão" foi removido. Ele fica registrado como tentativa não aprovada.
- Cor: verde #6FBF95 no escuro e #2E6B4C no claro.
- Os outros vereditos continuam com ícones Lucide (ver tabela).
- Sem haste embaixo do ícone.

Pendência menor: o componente tem cantos aproximados, sem o arredondamento fino do SVG original. Se a referência for trocada, é só substituir o componente.

## 8. Situação dos lances

- Status: planejado, colocado, ganho e retirado. Badge com a primeira letra maiúscula.
- Legenda na lista explica cada status:
  - Planejado: ainda não colocado.
  - Colocado: lance enviado, aguardando resultado.
  - Ganho: arrematado.
  - Retirado: saiu da disputa.
- Observações em coluna própria, chamada "Obs.", logo depois do veredito. Não ficam dentro da célula de situação.
- Notas de cada lance ficam na coluna Obs., e não na seção "Como isto funciona", que explica regras gerais.
- Registro dividido em Data de criação (data e horário) e Pessoa (nome).
- Colunas de dinheiro (lance, preço, mínimo, valor, cota, aporte, caixa, falta, resultado) alinhadas à direita, com o cabeçalho.
- Texto livre (observações, notas e cabeçalhos de texto) sempre à esquerda, mesmo quando está ao lado de valores. Ex.: coluna Obs. da lista.
- Coluna da parte do sócio no lance: "MINHA COTA" (antes "MEU QUINHÃO").

## 9. Grupo e admin

- Só o admin edita o grupo, convida e remove membros.
- Admin atual assumido: Rafael. Confirmar se é ele ou a Ana.
- Badge "Admin" na lista de sócios.
- Ações de admin: "Editar grupo" e "remover do grupo" por sócio.
- Regra visível na tela: "só o admin edita o grupo, convida e remove membros".

## 10. Lote: fonte, matrícula e débitos

- Mostrar a fonte do lote (CAIXA) com uma etiqueta "Fonte: CAIXA" ao lado das outras etiquetas, e o link para o site original no topo do lote.
- Botão "Verificar matrícula": link para o cartório. Registrar quem verificou e quando.
- Linha de débitos (IPTU, condomínio e outros), com status (verificado, pendente, não encontrado) e "Verificar débitos".
- Débito pendente bloqueia o veredito. Verificação é manual, com registro de quem checou.
- Endereço do imóvel com ícone de link externo. Endereço e ícone formam uma única área clicável. O texto "abrir no mapa" foi trocado só pelo ícone.

## 11. Régua do lote

- Campo de valor sem unidade (o R$ já aparece no valor).
- Sem botões + e -. Faixa com trilho e limites (mínimo R$ 0, máximo R$ 135.000, a confirmar).
- Haste do martelo: traço cinza claro descendo do martelo dourado até o rótulo "lance simulado".
- Botão "Usar este lance no cenário": ação secundária.

## 12. Clicável

- Tudo que é link ou ação é clicável na área inteira (texto e ícone juntos), não só no ícone.
- Ações de link e de botão ficam nomeadas com o prefixo "Ação:" nas camadas, para o desenvolvimento.

## 13. Animação e feedback

Regras gerais (pedidas pelo usuário, valem para todas as telas):
- O sistema é mobile-first. Cada tela é desenhada primeiro em 390px e depois expandida para 1440px. O layout precisa se adaptar a qualquer largura entre os dois, sem rolagem horizontal (exceto chips de filtro). Tamanhos intermediários, como tablet (768px), ainda não foram desenhados.
- Responsivo ao máximo: nenhum elemento tem largura fixa quando pode ser fluido. Texto longo corta em reticências com tooltip.
- Bonito e fluido: nenhuma mudança de estado é seca. Cada estado tem transição.
- 100% animado: nenhum botão, card, aba, filtro, sheet, modal ou toast aparece ou some sem animação.
- Cliques com resposta: cada ação dá retorno visual imediato (pressionado, esvaecimento ou marcação) antes de terminar.
- Ícone sem texto ao lado, que seja controle, tem tooltip com o nome da ação. O tooltip aparece no hover e no foco de teclado.

Movimentos por componente. São propostas minhas, a confirmar. Todas as transições ficam em até 0,15 s (D-65). O atraso do tooltip é um atraso antes da transição, não uma transição. Todos respeitam reduced-motion, que remove as animações:
- Botão: hover clareia o fundo, pressionado reduz para 98% da escala, carregando esvanece o texto. Até 150 ms.
- Card de lote (lista e quadro): hover eleva o card 2 px e mostra a sombra, a entrada das linhas é em cascata, com 40 ms entre um card e o próximo. Ao arrastar, o card ganha sombra e segue o cursor. Até 150 ms.
- Abas e alternância Tabela/Cards: o indicador desliza até a opção escolhida, em 150 ms.
- Filtros, chips e toggles: mudança de cor e de posição em 150 ms.
- Sheet e modal: entram por baixo ou por cima com fade e deslocamento de 12 px, em 150 ms. Saem na mesma duração.
- Toast: entra pela borda inferior e sai pelo mesmo caminho em 150 ms. Permanece por 5 s, com Desfazer.
- Tooltip: aparece após 300 ms de hover, com fade de 100 ms.

Tooltip nos ícones sem texto (aplicado nesta rodada): o controle de tema e o de ajuda do vocabulário têm o componente Tooltip, desligado no canvas (enabled falso), com o nome da ação. Os 30 controles das telas escuras e claras foram marcados. Os ícones de veredito e de documento têm texto ao lado, não precisam. A marca do martelo na tela de onboarding é decorativa, não é controle, e não tem tooltip.

Pendente: os estados animados (hover, pressionado, carregando, entrada) ainda não existem no canvas como variantes dos componentes. Só existem os estados de Card Lote (repouso e arrastando). Ver item 18.

- Tudo é animado: hover, botões, ações e o martelo do veredito.
- Estados (hover, pressionado, foco, carregando) são variantes dos componentes.
- Toast de confirmação para ações: registrar lance, remover membro, verificar débito.
- Duração e easing documentados por componente, na implementação.
- Marca (martelo do cabeçalho), no hover: o martelo gira para baixo, de -15 graus até 0, em 180ms com ease-out, batendo no bloco. Logo após, as marcas de impacto aparecem por 200ms. Volta ao repouso em 300ms.

## 14. Importação

- Botão "Importar manualmente" abre um menu com três ações:
  - Enviar a lista da CAIXA (.csv): por estado, o arquivo que você baixou.
  - Colar o link da lista: para quando a lista já está aberta no navegador.
  - Ver o formato esperado: 12 colunas, e o cabeçalho é validado antes de gravar.
- Nota da seção: a importação automática continua sendo o padrão, e o envio manual é exceção, para corrigir uma falha do dia ou trazer um estado que não veio.
- Card "Última execução": data e horário, badge de situação, tempo de execução, download da CEF e contadores (novos, alterados, sem mudança, fora da lista e rejeitados).
- Histórico de execuções com badge de situação (concluída, recusada, sem novidade, parcial) e coluna Observações.
- Linhas rejeitadas do dia, com número da linha e motivo.
- Regra: a importação é uma transação. Uma parte que falha não grava nada, e as partes já salvas continuam válidas. Nenhum valor é adivinhado.

## 14b. Fotos do imóvel e placeholders

- Todo imóvel tem um espaço de foto de 40x32px na lista, mesmo sem imagem. Nunca deixar o espaço vazio nem quebrado.
- Componente "Foto do imóvel", com variantes de tema e estado:
  - Sem foto: fundo de card, contorno sutil, ícone `image-off` em cinza. Usado quando o imóvel não tem imagem.
  - Falha: mesmo formato, ícone `image-off` em vermelho. Usado quando a integração não consegue carregar a foto.
- Tooltip (quando existir o componente): "Sem foto deste imóvel" ou "Não foi possível carregar a foto".
- No tema claro, o placeholder usa a variante clara: fundo #F7F8F4, contorno #E3E6DF e ícone #8A918F. Nunca a variante escura sobre fundo claro.
- Pendência: definir a regra de quando a falha aparece (tempo limite, erro da CAIXA ou link quebrado).

## 15. Telas e status

Mobile, escuro (390px): Meus lances, Triagem, Lista, Lote, Grupo, Importação, Dossiê e Onboarding.

Mobile, claro (390px): Triagem, Meus lances, Grupo, Importação, Dossiê e Onboarding.

Telas claras antigas, de 360px ("Lista — 360" e "Lote — 360"): ainda usam o padrão antigo de topo e quatro abas, com "Lances" no lugar de "Meus lances".

## 16. Vocabulário

- Página de vocabulário criada no canvas, no tema escuro, em desktop (1440px) e mobile (390px). Termos em ordem alfabética, cada um com definição.
- Campo de busca no topo da lista, com o texto "Buscar termo" e ícone de lupa.
- Link "Ver vocabulário →" no fim da seção "Como isto funciona", em Meus lances, desktop escuro e claro. A ligação real será feita na implementação.
- O vocabulário é consulta de referência, então não entra na barra inferior. Ele fica no menu do avatar, entre o tema e "Sair", com ícone de livro aberto (decidido).
- Pendente: o menu do avatar ainda não existe no cabeçalho mobile das telas. Definir onde fica o acesso ao avatar no mobile.
- Pendente: versão clara da página, e ícone de ajuda "?" nos cabeçalhos das telas.
- Termo normalizado: "cota" é a parte de cada sócio. "Quinhão" não é usado no app.
- Termos que já aparecem no app: triagem (tela que classifica os lotes por etapas), praça, cota, fração ideal, teto aprovado, teto do bolso, Knockdown, arrematado, régua, edital, matrícula, veredito e lote.
- Decisão: "cota" é o termo único para a parte de cada sócio. Na tabela de lances, a coluna que era "MEU QUINHÃO" virou "MINHA COTA".

## 17. Lista, Lote, Dossiê e Onboarding

- Lista: cabeçalho "Lotes" com subtítulo de resumo (lotes, valem, abaixo do alvo e leilões nos próximos 7 dias). Busca por lote, bairro ou matrícula, filtros em chips e card "O que mudou" com contadores (novos, alterados, fora da lista e recusado).
- Lote: título com o código e o endereço. Abas "Decidir" e "Conferir". Na aba Decidir: veredito, figuras (retorno, alvo, maior lance para o alvo e custo total), régua do negócio, teto do grupo com votos por sócio, próxima tarefa crítica e documentos.
- Teto do grupo: teto aprovado com votos, teto calculado hoje e quem prende o bolso. Ação: "Aprovar outro teto".
- Dossiê: documento de leitura do lote, com veredito, identificação, premissas usadas, planilha de custos, resultados e pontos de equilíbrio, grupo e teto, pendências e histórico de versões. Rodapé: não é recomendação, laudo, parecer jurídico ou tributário.
- Dossiê impresso: sai claro, com papel branco e tinta preta, na mesma estrutura. O tema é da tela, não do papel.
- Onboarding: passo 1 "Você no grupo", com os limites do produto: não dá lance, não guarda dinheiro e não dá parecer. Passos seguintes: "O que você vê", "Como ler os números" e "O primeiro passo". Ação principal: "Continuar". Ação secundária: "ver o grupo primeiro".
- Classes dos números: Confirmado (tem fonte, autor e data), Não confirmado (relato, premissa ou padrão) e Ausente (vira "não calculado").
- Aviso de premissas vazias: sem premissas salvas, os lotes ficam como "incompleto" e nenhum card se move.
- Regras e automação: diálogo (bottom sheet no mobile, modal no desktop) aberto pelo botão "Regras e automação" da triagem. Título "Regras e automação" (não só "Regras", porque o primeiro bloco é a automação). Fecha pelo X no canto superior direito, com tooltip "Fechar", pelo toque fora do sheet e por arrasto da alça para baixo. O X tem alvo de 44 px. No desktop, o modal tem 680 px de largura, centralizado, com altura pelo conteúdo, sem puxador (o puxador é só do sheet mobile) e com a tela de fundo com 900 px de altura, para nada ficar cortado. Tem três blocos:
  - Automação: estado (pausada ou ativa), motivo, e a ação "Salvar alvo do grupo".
  - Regras por coluna: a regra de entrada de cada uma das sete colunas.
  - Voto do grupo: a regra de cada decisão (todos ou maioria das cotas) e o placar.
  - Rodapé: o veredito é cálculo sobre premissas, não recomendação.
  - Desenhada em mobile, nos dois temas. Falta a versão desktop.

## 17c. Visualizações (tabela e cards)

- As telas de listagem têm um seletor "Tabela | Cards" no cabeçalho, no desktop. Componente "Alternar visualização", com as duas variantes.
- Na Lista de lotes desktop, a visão em cards mostra os lotes em grade de três colunas. Cada card tem código, badge de veredito, nome, bairro, maior lance, mínimo, praça, frase do cálculo e observação.
- A escolha é persistida por usuário e por tela. Ao abrir a tela de novo, ela usa a última visão escolhida.
- Pendente: aplicar o seletor em Meus lances e na lista de membros do grupo. Versão mobile dos cards da lista ainda não tem o seletor.

## 17d. Atualizações de produto (commits recentes)

Informado pelo usuário em resumo dos commits. O repositório da aplicação não foi localizado neste ambiente, então esta lista vem do resumo e não foi conferida no código.

- Praça atual x lance máximo: quando o lote só compensa em uma praça seguinte, o sistema avisa e mostra quanto o lance mínimo da próxima praça passa do lance máximo. Esses lotes aparecem depois dos que compensam agora. Design: aviso no lote e grupo de ordenação na lista.
- Cenários otimista, provável e pessimista, com retorno ao ano. Lote que bate a meta mas perde dinheiro no pessimista vira "risco a pesar". Design: tabela de três cenários no lote e no dossiê, com retorno ao ano em cada um.
- Novos custos: assessoria jurídica de 5% do lance, certidões e documentos, desocupação, e custas e notificações (estas duas só quando o imóvel não está desocupado). Design: linhas novas na planilha de custos do dossiê e no custo total do lote.
- Estimativas: certidões R$ 500 e custas R$ 1.000 são estimativas. Devem ser editáveis nas premissas do grupo.
- Não é custo: a taxa de ocupação de 1% ao mês. Pela lei é paga ao arrematante, não por ele.
- Dívidas: cada dívida mostra a chance de ficar com o arrematante (baixa, média ou alta) e o motivo. Design: badge de risco na linha de débitos do lote.
- Matrícula: ganhou um risco geral (baixo, médio ou alto). Design: badge de risco na linha de matrícula.
- Extrajudicial: o sistema confere a intimação para purgar a mora e o aviso das datas do leilão. Alerta imóvel foreiro (laudêmio). Design: bloco de alertas jurídicos no lote, visível só quando a modalidade é extrajudicial.
- Comparáveis: registrar anúncios do mesmo condomínio, rua ou bairro. O sistema calcula a mediana do m² e sugere o preço de venda com 10% de desconto de negociação. Design: seção de comparáveis no lote, com botão para adicionar anúncio.
- Fora do escopo por enquanto: financiamento, FGTS, entrada mínima, locação e busca automática de processos e do edital na internet. Não desenhar esses itens.

## 17e. Conflitos com o repositório (github.com/rafaelss95/knockdown)

Verificado em docs/decisions.md, docs/glossary.md e nos commits de main. Decisão do usuário: o design tem prioridade. Navegação, nome da tela, classes de evidência e valores visuais ficam como estão no canvas. Os pontos abaixo servem de referência de implementação.

- Navegação mobile (D-62): o repositório trocou a barra inferior por um botão de menu que abre a navegação no celular. Nosso canvas tem barra inferior de cinco abas. Escolher uma das duas.
- Nome "Quadro" x "Triagem": no glossário, Quadro é o board com as colunas, e Triagem é o voto do grupo sobre cada lote novo. Nós renomeamos a tela de colunas para Triagem. Sugestão: voltar para "Quadro" na tela de colunas e manter "Triagem" para a ação de votar.
- Classes de evidência: o repositório usa quatro, Confirmado, Relato, Hipótese e Ausente. Nosso canvas usa três, Confirmado, Não confirmado e Ausente. Atualizar para as quatro.
- Movimento (D-65): nenhuma transição pode passar de 0,15 segundo, e reduced motion remove as animações. O martelo da marca estava em 180ms e precisa cair para 150ms ou menos. Hover clareia, o pressionado encolhe um pouco, e a requisição em andamento esvanece.
- Alvo de toque (D-62): no mínimo 2,75rem, cerca de 44px. Nosso botão compacto tem 36px e precisa crescer.
- Cores de status e de veredito: conferir se a paleta do repositório (D-60, direção sóbria) bate com a nossa.

## 17f. Mudanças do repositório para o design

- Lote: aviso de "compensa na próxima praça", com quanto o lance mínimo da próxima praça passa do máximo (D-72).
- Lote: tabela de três cenários (D-73). Otimista: venda 5% maior e 3 meses a menos. Provável: o cenário registrado. Pessimista: venda 10% menor e 6 meses a mais. Cada um com lucro, retorno sobre o custo total e retorno ao ano. Lote que bate a meta mas perde no pessimista vira "risco a pesar".
- Custos novos (D-74): assessoria jurídica de 5% do lance, certidões e documentos de R$ 500, desocupação de R$ 3.000, e custas e notificações de R$ 1.000. Desocupação, custas e notificações só entram quando o imóvel não está declarado desocupado. Esses custos de manutenção não reduzem o ganho tributável.
- Imposto (D-69): o IR de 15% incide sobre o ganho mais os custos de manutenção. O cenário lista as isenções e pede contador (D-24).
- Padrões do sistema (D-67): todo valor vazio usa um padrão marcado como "padrão do sistema". Lista: alvo de 20%, venda de 90% da avaliação, 12 meses, comissão de 5% (zero em venda direta), ITBI de 3%, escritura e registro de R$ 3.000, reforma de R$ 200 por m² (zero em terreno), condomínio de R$ 300 por mês (só apartamento), IPTU de R$ 80 por mês, corretagem de 6% e IR de 15%.
- Dívidas (D-75): chance de ficar com o arrematante, alta, média ou baixa, com o motivo. Matrícula com risco geral, alto, médio ou baixo. Em leilão extrajudicial, falta de intimação para purgar a mora bloqueia o veredito, e falta de aviso das datas gera alerta. Imóvel foreiro avisa sobre laudêmio e taxa anual. Débitos ganham taxa de incêndio, INSS de construção e laudêmio.
- Leitura da matrícula (D-68): o membro cola o texto da matrícula no navegador, e cada achado vira um alerta com peso. Alerta bloqueante transforma "vale" em "risco a pesar". O arquivo não sai do aparelho.
- Comparáveis (D-76): cada anúncio tem link, preço pedido, área, data da checagem e escopo (mesmo prédio, rua ou bairro). O lote mostra a quantidade, a mediana do m², a faixa, e alerta quando há menos de três. Sugestão de venda: mediana vezes a área do lote, menos 10% do preço pedido. Um clique salva como hipótese com a fonte.
- Comparação com o bairro: a avaliação do lote é comparada com o preço do m² do bairro.
- Resumo de hoje (D-66): a lista abre com os lotes que valem, a contagem abaixo da meta e as praças dos próximos sete dias. O mesmo resumo vai por e-mail.
- Tempo até a próxima praça: contagem regressiva no card da lista e no lote.
- Filtros: veredito, faixas de preço e de área, quartos, andar e elevador. Filtros de apartamento só aparecem para apartamento, e filtros escolhidos ficam nomeados.
- Passos depois de arrematar e lista de leilões simultâneos no lote.
- Fotos do imóvel e link de mapa, já em produção.
- Regras de decisão do grupo listadas na ordem em que o lote as encontra (ec76dc3). Pode entrar no painel "Regras e automação".
- Data por extenso no padrão do app: "9 de dez. de 2026". Nossas datas curtas (12/03) seguem o padrão do app, a confirmar.

## 17g. Vocabulário: termos do glossário que faltam na nossa página

Lance mínimo, Desconto, Arrematação, Arrematante, Leiloeiro, Escritura, ITBI, Inscrição imobiliária, Dívida ativa, Imissão na posse, Vistoria, Reforma, Corretagem, Imposto de renda sobre ganho, Leilão extrajudicial, Alienação fiduciária, Venda direta, Licitação aberta, UPI, FGTS, Financiamento, Caução, CAIXA, MSB, CVM, CPF e CNPJ, Grupo de compra, Lance máximo pelo bolso, Relato, Hipótese, Confirmado, Ausente, Resumo de hoje, Quadro, Régua do negócio, Martelo, O que mudou.

### Tema claro alinhado ao escuro (rodada atual)

- Verificação: todas as 24 telas escuras têm versão clara "(claro)" com as mesmas funcionalidades. Foram geradas Grupo desktop, Onboarding desktop e Onboarding mobile, que faltavam. A versão antiga do Onboarding mobile claro foi removida.
- Originais da página Telas (Quadro, Lote, Grupo, Meus lances, Importação, Dossiê, Lista, Onboarding em 1440px, e os desenhos de 360px) ficaram como estavam. Estão desatualizados em relação ao escuro e devem ser substituídos pelas versões "(claro)".

- Cada tela escura atualizada ganhou uma versão clara com o sufixo "(claro)", gerada a partir da escura atual, para que o claro reflita o que foi feito no escuro.
- Telas claras cobertas: Lista, Lotes em cards, Lote, Dossiê, Importações, Vocabulário, Lista com filtros, Triagem, Meus lances, Regras e automação (modal e sheet), Grupo, aba Conferir.
- Componentes: Toast, Tooltip e Estados dos componentes têm versão clara.
- Seletor "Tabela | Cards" ganhou variantes de tema, e as versões claras usam a versão clara.
- Os originais da página Telas (desenhos claros antigos, como Wn7tL e Uhbem) não foram alterados. Se forem mantidos, devem ser substituídos pelas versões "(claro)".
- Pendente: revisão visual das versões claras, porque foram geradas por mapa de cores e podem ter detalhes a ajustar.

### Aplicado no canvas (rodada final)

- Lote: etiqueta "Fonte: CAIXA" no topo, com o link "Abrir no site original", em desktop e mobile.
- Lote: bloco "Verificações manuais", com "Verificar matrícula" e "Verificar débitos", em desktop e mobile.
- Lote mobile: aba Conferir com valores e evidências (classe confirmado, hipótese ou ausente), documentos e histórico.
- Componentes novos: Toast (confirmação com Desfazer), Tooltip (texto completo) e "Estados dos componentes" (repouso, hover, pressionado e carregando, com as regras de duração).
- Ícone "?" no topo de todas as telas desktop escuras, levando ao vocabulário.
- Avatar no cabeçalho das telas mobile escuras, abrindo o menu do avatar.
- Regras e automação no desktop: modal sobre a Triagem, com escurecimento de fundo.
- Versões claras das telas novas, criadas a partir das escuras com a mesma estrutura: Lista desktop e em cards, Lote desktop e mobile, Dossiê, Importações, Vocabulário, aba Conferir e modal de regras.

### Aplicado no canvas (restante das novidades de hoje)

- Lote desktop e mobile: prazo até a praça como "faltam N dias".
- Lote desktop: bloco "Depois de arrematar" (comissão do leiloeiro, pagamento do restante, registro e imissão na posse) e alerta de leilão simultâneo.
- Lote desktop e mobile: avaliação comparada à mediana do bairro (exemplo: 4% abaixo).
- Lote mobile: alerta de leilão simultâneo.
- Lista mobile: resumo de hoje, filtros de quartos, andar e elevador, e ordenação por veredito e praça.
- Tabela desktop, veredito do lote 0188: chip "compensa na 2ª praça" (exemplo de estado).
- Importações desktop e mobile: bloco de download diário da lista da CAIXA e resumo por e-mail, com estados de exemplo.
- Dossiê: nota sobre o imposto de renda, com o custo de manutenção e as isenções, e a indicação de contador.
- Vocabulário: 81 termos, incluindo os do glossário do repositório, em desktop e mobile, com busca.
- Regras e automação: a ordem das regras por coluna já segue a ordem em que o lote as encontra. Nenhuma mudança necessária.

### Aplicado no canvas (lista, desktop escuro e cards)

- Bloco "Resumo de hoje" no topo da lista: lotes que valem agora, lotes que valem só na próxima praça, contagem abaixo da meta e praças dos próximos sete dias.
- Filtros: "Quadro" virou "Triagem", e entraram Quartos, Andar e Elevador (só para apartamento).
- Filtros, modelo híbrido (decidido pelo usuário): chips rápidos na barra (Veredito, Triagem, Leilão em 7 dias) e o botão "Filtros · N", que abre o painel com todos os critérios. No desktop, o painel abre à direita. No mobile, abre como sheet. O painel tem Veredito, Coluna da triagem, Só os lotes esperando meu voto, Tipo de imóvel, Quartos, Banheiros, Área, Preço, Desconto mínimo, Cidade, Bairro, Modalidade de venda, Leilão em até (dias), a opção de incluir lotes sem o dado informado, e os botões Filtrar e Limpar. Faixas em "a" (R$ 5.000 a R$ 1.435.000), sem travessão.
- Ordenação: "Ordenar por: veredito e praça", com os lotes que compensam agora primeiro.
- Tempo até a próxima praça: "faltam N dias" na praça de cada lote.
- Pendente: versão mobile da lista com o resumo e o filtro, e o chip "compensa na 2ª praça" na célula de veredito.

### Aplicado no canvas (lote)

- Desktop e mobile escuros: aviso "compensa só na 2ª praça" no card de veredito, com o valor que o lance mínimo da próxima praça passa do máximo.
- Desktop e mobile escuros: bloco de cenários (otimista, provável e pessimista) com lucro e retorno ao ano. Os valores são ilustrativos, calculados a partir do lote 0231.
- Desktop e mobile escuros: débitos com chance de ficar com o arrematante (média para condomínio e baixa para IPTU em leilão judicial), com o motivo.
- Desktop escuro: risco geral da matrícula (médio). Mobile escuro: linha de matrícula com o mesmo risco.
- Desktop e mobile escuros: comparáveis no bairro, com mediana do m², faixa e preço sugerido (mediana × área, menos 10%). Valores ilustrativos.
- Desktop escuro: leitura da matrícula (área para colar o texto, achados bloqueantes e avisos).
- Desktop escuro: alertas do leilão extrajudicial, marcados como visíveis só nesse caso.
- Dossiê escuro: planilha com assessoria jurídica (5% do lance), certidões e documentos (R$ 500,00), desocupação e custas, que ficam "não se aplica" quando o imóvel está desocupado. O agregado cai para R$ 29.146,27 e o custo total continua em R$ 112.130,89.
- Pendente: validar os valores de exemplo com o motor, e definir como a leitura da matrícula aparece no mobile.

## 17h. Auditoria de cores (rodada atual)

Verificado em 53 telas, desktop e mobile, escuro e claro, com contraste calculado pelo critério WCAG (4,5 para texto).

Paleta escura, em uso: fundo #0E1113, superfície #171B1D, card #1E2326, texto #C8CCC5, texto secundário e muted #8B938E (antes #6F7873, que dava 3,8), linha #2A2F31, dourado #D8A44E (ação e destaque), verde #6FBF95, vermelho #E08C7C, dourado de destaque em texto #D8B87A.

Paleta clara, em uso: fundo #F3F4F1, superfície #FFFFFF, card #F7F8F4, texto #14171A, texto secundário #68706F, muted #5F6762 (antes #8A918F), linha #E3E6DF, destaque dourado em texto #8F600D, verde #2E6B4C, vermelho #A8431A.

Correções aplicadas nesta rodada:
- Textos muted do escuro passaram para #8B938E.
- Textos muted do claro passaram para #5F6762, e o dourado de texto para #8F600D.
- Vermelho claro de texto passou para #A8431A, e o tom claro antigo #E39A8B saiu.
- Restos da paleta escura nas cópias claras (#2A3135, #39403F, #5B6266) foram trocados pelos equivalentes claros.
- Texto branco sobre dourado no claro passou para preto, na mesma regra dos botões.
- Estados de hover e pressionado do claro passaram para texto preto.

Atualizado depois: a varredura final não encontrou nenhum #F2F3EF, nem outra cor fora da tabela, em nenhuma das quatro páginas (cópias escuras e claras, telas originais da página Telas, referência de estados e itens soltos da página de componentes). Verificado por leitura das propriedades de fill e stroke, mais duas capturas (Lista 390 escuro e Lotes em cards 1440 claro), sem quebra de layout.

Ressalva: nas telas originais, o #F2F3EF foi trocado por um tom único (#C8CCC5 no escuro, #14171A no claro), sem olhar caso a caso. Se um texto ficava sobre dourado, o contraste precisa ser conferido: lá o texto deveria ser #171B1D.

## 17i. Paridade entre temas, tamanhos e páginas (levantamento)

Levantado sobre a página Telas — escuro e a página Telas. Só leitura, nenhuma tela alterada nesta rodada.

Pares escuro e claro (página Telas — escuro): 24 telas, 12 em 1440 e 12 em 390. Em todos os pares, a contagem de textos é igual e os componentes instanciados são os mesmos. Paridade completa dentro da página Telas — escuro.

Lacunas:
- Página Telas (originais claras), fora de paridade com o escuro:
  - Lista 1440 não tem a alternância Tabela/Cards nem a tela de Lotes em cards.
  - Lista 360 e Lote 360 são o layout antigo, sem Status Bar e sem Barra de abas.
  - Só há versão 390 de Importação e Dossiê. Faltam Quadro, Grupo, Meus lances, Lote, Lista e Onboarding em 390.
  - Telas 1440 originais (Quadro, Grupo, Meus lances, Importação, Dossiê, Onboarding) não usam os componentes novos.
- Mobile (390): nenhum tema tem a visualização em cards. Ainda não desenhada.
- Componentes, na página Telas — escuro:
  - Telas 1440 são cópias, não instâncias. Quadro e Lote, por exemplo, não usam Card Lote nem Badge Situação.
  - Lista 1440 e Lote 1440 não usam Badge Situação, e Lote 1440 não tem nenhuma instância de componente.
  - Botão, Tooltip e Toast não são instanciados em nenhuma tela 1440.
  - Lotes em cards 1440 não usa Card Lote, montado com cópias.

Corrigido nesta rodada: no Onboarding 1440 (claro), o botão "Continuar" e o marcador do passo 1 tinham fundo dourado (#A2700F) com texto escuro. Agora são pretos (#14171A) com texto claro (#F3F4F1), como manda a regra do botão principal no claro. O botão ainda é uma cópia com ícone de seta, não uma instância do componente Botão (ver item de componentes acima).

Arquivado nesta rodada: as 12 telas antigas da página Telas (Lista 1440 e 360, Lote 1440 e 360, Quadro, Grupo, Meus lances, Importação e Dossiê em 1440 e 390 claro, Onboarding 1440) foram movidas para a página "Página 1 — telas antigas", sem apagar nada. A página Telas ficou só com Índice, Notas, Marca e Tema. O Índice ainda cita as telas arquivadas e precisa ser atualizado.

Decisões pendentes que bloqueiam a correção:
- Qual conjunto de telas claras é o oficial: as cópias de Telas — escuro (recomendado) ou as originais da página Telas.
- A visualização em cards deve existir no mobile.

## 17j. Verificação de discrepâncias (após arquivar)

Varredura de cores, fontes, textos e paridade em todas as páginas.

- Cores: nenhuma cor fora da tabela nas telas do app (Telas — escuro, Telas e página de arquivo). Na página Knockdown (documentação) restam 23 usos de #C9CEC9, #3A4044 e #5B6266 (pendente de decisão, ver item de cores).
- Cor de tema errado: na tela Lote 1440 (escuro), o campo da régua usa #FFFFFF com 6% de alfa. Trocar por #C8CCC5 com alfa baixo, para não ter branco no escuro.
- Fontes: 100% Archivo nas telas do app. A página Knockdown usa fontes antigas, por decisão registrada.
- Textos: as telas do app não têm travessão nem ponto e vírgula, exceto um nome entre aspas na nota "00 Escuro Rotulo" (tokens e regras em "Tema — claro e escuro"). A página Knockdown tem 62 casos, também pendentes.
- Paridade escuro e claro: sem mudança desde o levantamento. Pares com a mesma contagem de textos e de componentes.
- Componentes: as lacunas da seção 17i continuam (telas 1440 em cópia, botão de Onboarding 1440 em cópia, Lotes em cards em cópia, Badge Situação ausente em Lista 1440 e Lote 1440, Botão, Tooltip e Toast sem instância).
- Mobile: visualização em cards continua ausente nos dois temas.
- Documentação: o Índice das telas ainda cita as telas arquivadas.

## 17k. Correções da paridade (rodada seguinte)

Feito:
- Régua do Lote 1440 escuro: o branco com 6% de alfa virou #C8CCC5 com o mesmo alfa.
- Índice das telas: a nota agora diz que as telas antigas estão arquivadas e aponta para as versões atuais.
- Página Knockdown: 62 textos sem travessão nem ponto e vírgula, e 23 cores fora da tabela trocadas (#C9CEC9 para #C8CCC5 no texto, #3A4044 e #5B6266 para #8B938E).
- Mobile em cards: novas telas "Lotes em cards — 390" nos dois temas, com os cards de 350 px do desktop e o controle Tabela/Cards.
- Alternância Tabela/Cards: adicionada às telas "Lista — 390" nos dois temas, como no desktop.
- Botão: o componente ganhou um ícone de seta desligado por padrão (biblioteca lucide). O botão "Continuar" do Onboarding 1440 claro e escuro agora é instância do Botão, com o ícone ligado.

Ainda em cópia (parte de "componentes" do item 17i):
- Badge Veredito não existe como componente. O veredito de 1440 é um painel inteiro (topo, linha de ícone e palavra, frase e números), não um badge pequeno. Precisa de decisão de design antes de virar componente.
- Cards de "Lotes em cards — 1440" são cópias. Card Lote é o card de arrasto do Quadro, com outro layout.
- Cabeçalhos desktop ("Lote Barra", "Quadro Barra" etc.) não usam o componente Top Bar.
- Toast e Tooltip existem, mas não aparecem nas telas.
- Filtros "Filtro Andar" e "Filtro Elevador" no mobile aparecem cortados, como rolagem horizontal. Confirmar se é o comportamento desejado.

## 17l. Paridade entre temas (verificação de 9 de dezembro, depois do modal e do X)

Comparado cada tela escura com a clara: altura, frames, textos, ícones, tooltips e instâncias. Os textos, as alturas, a contagem de frames e de ícones e os tooltips batem em todos os pares.

Diferenças encontradas:
- Badge Situação (componente) não tem variantes de tema. As instâncias claras sobrescrevem a cor (fundo e texto #2E6B4C), em vez de usar o tema. Se o componente mudar, os dois temas quebram. Precisa de variantes escuro e claro, como o Botão.
- Badge Situação mostra o texto "Vale a pena" nas listas. Isso é um veredito, não uma situação. O veredito precisa de componente próprio (Badge Veredito, ainda não existe).
- Alternar visualização: o escuro usa o componente antigo (u65Dq, sem tema) em Lista 1440, Lotes em cards 1440, Lista com filtros 1440, Lista 390 e Lotes em cards 390. O claro usa o componente com tema (HMRAO). Trocar o escuro pelo HMRAO com tema escuro.
- Tooltip é escuro nos dois temas. É uma escolha aceita, porque o tooltip sempre fica sobre o fundo.

Corrigido em seguida:
- Badge Situação agora tem variantes de tema (escuro e claro) e de tom (neutro, dourado, verde, vermelho). Neutro: Planejado, Sem novidade e Admin. Dourado: Colocado e Parcial. Verde: Ganho e Concluída. Vermelho: Retirado e Recusada. As cores vêm do tema, não de sobrescrita por instância. As 94 instâncias foram trocadas, e nenhuma cor fica fora do tema.
- Badge Veredito criado como componente, com variantes de tema e de veredito: vale (verde, martelo), abaixo do alvo (dourado, seta para baixo), risco a pesar (dourado, triângulo), faltam dados (cinza, círculo tracejado) e prejuízo (vermelho, X). Os badges de veredito saíram do Badge Situação.
- Alternar visualização escuro: as cinco instâncias antigas (sem tema) foram trocadas pelo componente com tema escuro.
- O componente antigo Badge Situação (sem tema) foi apagado. Nenhuma instância dele restou.

## 17m. Commits de 9 de dezembro na main do repositório (diferenças com o desenho)

Revisados: títulos dos 126 commits de hoje, docs/decisions.md, product-requirements.md e main.css. Os diffs de código não foram lidos um a um.

Conflitos que dependem de escolha:
- Navegação mobile: o repositório escolheu botão de menu (D-62, commit 0c1d2851). O canvas tem barra inferior de cinco abas. Escolher uma das duas e atualizar a D-62 ou o canvas.
- Martelo: o repositório usa gavel no cabeçalho (commit 7a0ec4f1) e o martelo amarelo na régua. O canvas usa o martelo, como você pediu. Confirmar.
- Paleta: o repositório usa azul de ação (#2563eb), índigo de marca (#3340e0), fundo #f4f5f8 e #0f1222, martelo #ffc83d, lucro #12784f e #43c990, perda #c02e26 e #ff7066. O canvas usa dourado #D8A44E, neutros quentes, verde #6FBF95 e vermelho #E08C7C. Decidir qual é o padrão. Se for o do canvas, o código precisa de tokens novos e um novo teste de contraste.

Funções que o repositório já tem e o canvas não:
- Tela de erro inesperado com o que fazer (174078e9), formulários recusados com explicação (3dae258c) e arquivo recusado com as colunas que faltam (51705bcf).
- Lista com 50 lotes por vez (1f571f6a): falta o "Mostrar mais".
- Página do lote: versões dos termos de venda (513dcc7d) e histórico de alterações de membros (1f7320ca).
- Lances: titular e minha parte de cada lance do grupo (c7df3c7a), caução, etapa e forma de pagamento (a417fec1). Meus lances não tem essas colunas.
- Tarefas: por que existe, o que precisa e quem faz (fb50c13e), e a conferência dos termos na semana do leilão (74102719).
- Filtros: Quartos, Andar e Elevador só aparecem para apartamento (4d22c0b8). O canvas mostra sempre.
- Votos: quem votou e quem não votou em cada decisão (827f8433).
- Compra: estrutura de compra e regra de saída (36073b14).
- Alertas no feed quando valor, termo ou documento muda (467808ea). Desfazer movimento automático (d4e73f0a). Simular outro grupo (d2df4b0c).

Valores e regras a alinhar:
- Cenários (D-73): otimista é venda 5% acima e 3 meses a menos. Pessimista é venda 10% abaixo e 6 meses a mais. O canvas usa valores ilustrativos e precisa desses rótulos.
- Planilha de custos (D-74): quatro linhas novas. Assessoria jurídica em 5% do lance, certidões e documentos em R$ 500,00, desocupação em R$ 3.000,00, custas e notificações da desocupação em R$ 1.000,00.
- Dívidas (D-75): chance baixa, média ou alta, com o motivo. Risco do registro alto, médio ou baixo. Notificações extrajudiciais com alerta bloqueante, aviso ou nota.
- Veredito (D-72): o canvas já tem "compensa só na 2ª praça". Conferir o texto que explica a praça e o mínimo.
- Comparáveis (D-76): alinhado, com 10% de negociação e mediana.
- Tema (D-63): segue o aparelho na primeira visita e guarda a escolha manual. Falta registrar essa regra no canvas.
- Animação (D-65): mesmo princípio. O repositório fixa até 0,15 s e reduced motion. As propostas de atraso do tooltip (300 ms) e de duração do toast (5 s) não são transições. Confirmar.
- Contraste: o repositório testa 4,5:1 nos dois temas. Se a paleta mudar, refazer a auditoria.

## 17n. Decisões sobre os commits de 9 de dezembro

Conflitos resolvidos a favor do canvas: navegação mobile com barra inferior de cinco abas, martelo (e não gavel) e a paleta do canvas. A D-62 e a paleta do repositório precisam ser atualizadas por quem mantém o repositório.

Paginação: "Mostrar mais" com a contagem ("Mostrando 50 de 293 lotes") nas listas, nos dois temas e tamanhos. A rolagem infinita foi descartada, porque o rodapé e a ordenação perderiam a referência.

Filtros condicionais ao tipo de imóvel. Os campos aparecem ou somem conforme o tipo escolhido:
- Quartos, Banheiros e Vagas de garagem: aparecem para Todos, Apartamento, Casa e Comercial. Somem para Terreno e Outro, que não têm esses dados. São números digitados, como mínimo: "Qualquer" quando vazio, com a dica "Só número inteiro. Vazio mostra todos.". Não são select.
- Andar: aparece para Apartamento e Casa, porque a casa também pode estar à venda por andar ou só o térreo. Some para Terreno.
- Elevador: aparece só para Apartamento, no bloco "Só para apartamento". Casa e terreno não têm.
- Área, Preço, Desconto, Cidade, Bairro, Modalidade, Leilão em até, Veredito, Coluna da triagem e a opção de incluir lotes sem dado: sempre visíveis.
A regra de Andar vem do requisito do produto (andar e elevador por apartamento), que foi ampliado para casa. Usei Apartamento, Casa e Terreno. Não confirmei no repositório a lista completa de tipos, e o repositório só diz que terreno recebe apenas a área.
Os chips de Andar e Elevador saíram da lista mobile.

Votos: cada decisão do grupo mostra quem votou e quem falta (linha "Votos" com nome e situação). Na reforma com 2 de 3 votos, falta o Cláudio.

Termos de venda e membros, na página do lote (desktop e mobile, na aba Conferir): "Versões dos termos de venda" (cada versão com data e autor) e "Alterações de membros" (entradas, saídas e mudanças de cota, com autor e data).

Meus lances: colunas Titular e Minha parte (%) no desktop. Caução e forma de pagamento (à vista) aparecem na linha de detalhe abaixo do lote, para a tabela caber. Data e pessoa de registro também vão para a linha de detalhe. No mobile, uma linha de titular e parte e outra de caução e pagamento. A etapa continua como "2ª praça" abaixo do lote.

Tela de erro inesperado (desktop e mobile, escuro e claro): ícone de erro, a explicação de que os dados estão salvos e a ação "Tentar de novo". No mobile, o botão ocupa a largura toda.

Cenários (D-73): rótulos e valores batem com o repositório. Acrescentada a regra de que um pessimista com prejuízo vira risco a pesar.

Planilha de custos (D-74): desocupação com R$ 3.000,00 como valor padrão, e custas e notificações com R$ 1.000,00, ambos só quando o imóvel não é declarado desocupado.

Dívidas (D-75): condomínio com chance média e IPTU de leilão judicial com chance baixa, com o motivo. Alertas extrajudiciais já batem com a regra (purgação bloqueia o veredito).

Gaps dos commits de 9 de dezembro fechados nesta rodada:
- Tarefas (D-39, fb50c13e): cada tarefa do lote mostra motivo, o que precisa, o que afeta e quem faz. Nova tarefa "pedir nova conferência dos termos de venda" (commit 74102719), para a semana do leilão. Vale no desktop e no mobile.
- Regra de saída (D-37): decisão do grupo "Saída antes da venda: fora desta versão", com regra escrita pelo advogado e estado "pendente, a combinar com o advogado".
- Alerta de mudança no feed (467808ea): linha "Alerta" em "O que mudou", com o valor antigo, o novo, o autor e o veredito recalculado. Exemplo: preço mínimo do lote 0231.
- Simulação de outro grupo (d2df4b0c): telas "Grupo simulado" (1440 e 390, escuro e claro) com aviso de que o negócio salvo não muda e link para voltar ao grupo.

Ainda sem desenho:
- Participantes de cada negócio, com teto de aporte, cota e papel (D-38).
- Card segurado por movimento manual de um membro (D-08), além do estado de desfazer já existente.
- Alertas de termo e de documento alterados no feed. Só o de valor foi desenhado.
- Métricas do piloto na página de membros (commit 5440baf5, seção 11 da documentação). Não há nada no canvas.
- Formulário de novo lote (commits 84fb3268 e b484dca7): há o botão "Registrar lote manualmente", mas não a tela do formulário, nem o pedido do link de origem quando o lote é digitado sem ele.
- Checklist de diligência com status e fonte por item (commit 796b93b0). Há o bloco "Verificações", mas sem o status e a fonte de cada item.
- Revisão das demais mudanças: os títulos dos commits foram lidos, mas os diffs de código não. Pode haver outros pontos.

Organização da página Telas — escuro: cada tela tem as quatro variações numa linha só, da esquerda para a direita: desktop escuro, desktop claro, mobile escuro e mobile claro. Uma linha por tela, em ordem alfabética. Os estados de filtro ficam numa área própria, abaixo de todas as telas. Ao adicionar uma tela nova, colocar as quatro variações na mesma linha.

## 17o. Os seis gaps dos commits, desenhados

1. Participantes de cada negócio (D-38): bloco "Negócio: quem entrou" no lote, com teto e cota de cada participante. Quem não entrou aparece como fora deste negócio. Desktop na coluna lateral, mobile na aba Decidir.
2. Card segurado (D-08): card com o texto "segurado: movido por Marina · automáticos suspensos". No mobile, a linha fica logo abaixo do card, porque o card é uma instância do componente Card Lote.
3. Alertas de termo e de documento no feed: além do de valor, um alerta de termo alterado (2ª praça com nova data) e um de documento trocado (matrícula sem link). Os três ficam em "O que mudou".
4. Métricas do piloto (seção 11 da documentação): bloco "Métricas do piloto" abaixo da lista de sócios, com lotes triados por semana, tempo do import à decisão, entradas confirmadas e lances acima do teto. Valores de exemplo.
5. Formulário de novo lote: tela "Registrar lote manualmente", em desktop e mobile, nos dois temas. Os campos seguem o tipo, e o link de origem mostra o erro quando falta.
6. Checklist de diligência: bloco em "Verificações", com status, o que falta e a fonte de cada item.

Organização da página Telas — escuro: cada tela tem as quatro variações numa linha só, da esquerda para a direita: desktop escuro, desktop claro, mobile escuro e mobile claro. Uma linha por tela, em ordem alfabética. Os estados de filtro ficam numa área própria, abaixo de todas as telas. Ao adicionar uma tela nova, colocar as quatro variações na mesma linha.

## 17p. Contraste de chips e estados

- Chip "Desligado" da verificação de resumo por e-mail: o texto tinha a mesma cor do fundo (#8B938E) e sumia. Agora o fundo é #2A2F31 com texto #9AA29E no escuro, e #E3E6DF com texto #5F6762 no claro.
- Chip "Intimação para purgar a mora" no claro: fundo e texto na mesma cor (#A8431A). O fundo agora é o tom de 12% da mesma cor, como os demais chips.
- Formulário de novo lote no claro: rótulos e valores vieram com as cores do escuro (#9AA29E e #C8CCC5), o que deixava o texto cinza e pouco legível. Rótulos agora em #5F6762 e valores em #14171A, com a nota do formulário também em #5F6762. Os campos copiados do painel devem ser revisados por tema ao copiar.
- Regra: texto de chip nunca tem a cor do próprio fundo. Chips de estado usam o tom de 12% da cor do estado, ou um fundo neutro para o estado desligado.

## 17q. Tipos de imóvel no filtro (app real, lot-filters.tsx e copy.ts)

- Tipos: Apartamento, Comercial, Casa, Terreno e Outro. Escolha de vários tipos, em lista com caixas de seleção. "Todos" é o padrão.
- Terreno é um tipo, como os outros. O custo padrão de reforma e de condomínio é zero para terreno.
- Campos condicionais, no app real: o grupo de andar e elevador só aparece quando Apartamento está escolhido. Quartos e banheiros aparecem sempre. Não há filtro de garagem no app, só o dado de vagas.
- Divergências com o desenho:
  - Andar para casa (decisão do usuário): o app ainda mostra andar só para apartamento.
  - Garagem: o desenho tem o filtro, o app não.
  - Comercial e Outro: nenhuma regra definida ainda, no app nem no desenho.
- Regra de união, proposta: com vários tipos escolhidos, um campo aparece se pelo menos um dos tipos escolhidos o usa. Por exemplo, Casa com Terreno mostra quartos, porque casa tem quartos.

Regra por tipo (decidida em 9 de dezembro, após a pergunta sobre Comercial e Outro):
- Apartamento: quartos, banheiros, garagem, andar e elevador, além dos comuns.
- Casa: quartos, banheiros, garagem e andar. Sem elevador.
- Comercial: quartos, banheiros, garagem e andar. Sem elevador. Decidido: quartos fica no filtro, como o usuário escolheu, e a maioria dos comerciais não tem o dado, então o lote entra na busca quando a opção "incluir lotes sem dado" está marcada. Elevador segue o repositório, que só filtra elevador para apartamento.
- Terreno: nenhum campo do imóvel construído, só a área.
- Outro: só os filtros comuns (preço, área, cidade, bairro, modalidade, leilão em até dias, veredito, coluna e a opção de incluir lotes sem dado).
- Todos: todos os campos.

## 17r. Formulário de novo lote

- Mobile: sem barra de abas. Cabeçalho com seta de voltar (ícone sem texto, com tooltip "Voltar") e título "Novo lote". O rodapé fica fixo, com "Salvar lote" em cima e "Cancelar" embaixo, ambos em largura total. "Cancelar" é botão secundário, com contorno.
- Tipo de imóvel é select, com seta para baixo, no desktop e no mobile. A lista de opções segue o app: Apartamento, Comercial, Casa, Terreno e Outro.
- Estados por tipo desenhados (ver 17s). A lista aberta do select com as cinco opções ainda não foi desenhada como estado separado.

Campos de escolha (select) e de digitação, no formulário e nos painéis de filtro:
- Select: Tipo de imóvel (Apartamento, Comercial, Casa, Terreno e Outro), Modalidade de venda, Cidade, Bairro e Leilão em até (dias). Esses são escolhas de uma lista.
- Digitação: Link de origem, Endereço, Área privativa (m²), Preço mínimo da 1ª praça, Andar, Quartos, Banheiros e Vagas de garagem. O andar é número, porque o térreo é o zero, e a lista de andares passa de dez.
- Elevador: caixa de seleção, só para apartamento.

Regra dos campos numéricos (Área, Preço e Andar):
- Aceitam só números. Letras e símbolos não entram. Área e preço aceitam vírgula ou ponto para centavos, com ou sem pontos de milhar (decisão do repositório, D-61).
- Andar, Quartos, Banheiros e Vagas de garagem são números inteiros digitados, com a dica "Só número inteiro.". Não são select: não fazem sentido como escolha.
- Quando o valor é inválido, o formulário não salva e mostra a mensagem do repositório, no campo: "Um valor está negativo ou não é um número válido." para valores em dinheiro e área, e "Digite a quantidade como um número inteiro." para o andar. Área usa a mensagem de área maior que zero: "Digite a área em m², maior que zero."
- No canvas, cada campo numérico tem uma dica fixa abaixo, com o formato esperado.
- Modalidade de venda e Cidade/Bairro foram adicionados ao formulário, e o valor de exemplo é Leilão judicial, Aracaju, SE e Jabotiana.

## 17s. Estados dos filtros por tipo

Desenhados nesta rodada, em desktop (380 px) e mobile (390 px), nos dois temas, abaixo das telas de novo lote:
- Casa: quartos, banheiros, garagem e andar. Sem o bloco de apartamento.
- Comercial: quartos, banheiros, garagem e andar. Sem o bloco de apartamento.
- Terreno: sem quartos, banheiros, garagem e andar. Sem o bloco de apartamento.
- Outro: sem quartos, banheiros, garagem e andar. Sem o bloco de apartamento.
- Apartamento: todos os campos, como nas telas de lista com filtros.

Os campos comuns (veredito, coluna, tipo, área, preço, desconto, cidade, bairro, modalidade, leilão em até dias e incluir sem dado) aparecem em todos os tipos.

## 17t. Endereço por CEP

- Ordem do formulário: Link de origem, CEP, Logradouro, Número, Complemento, Bairro, Cidade, Estado, Tipo de imóvel, Modalidade, Área, Preço, Quartos, Banheiros, Vagas de garagem, Andar e Elevador.
- O campo "Endereço" passa a ser "Logradouro".
- CEP: digitado com máscara 00000-000, só números. Ao completar os 8 dígitos, o navegador consulta um serviço público de CEP e preenche Logradouro, Bairro, Cidade e Estado. Cada campo preenchido mostra a fonte: "consulta do CEP".
- Número e complemento são digitados. O CEP não traz o número do imóvel.
- Enquanto consulta: "Buscando o CEP..." em estado de carregamento, com transição de até 0,15 s.
- Provedores de CEP, gratuitos e sem chave, em ordem de tentativa: ViaCEP, BrasilAPI, OpenCEP e AwesomeAPI. Foram testados nesta data com o CEP 49010-000 e todos responderam. Cada provedor devolve os nomes dos campos de um jeito, então o navegador normaliza a resposta antes de preencher.
- Se um provedor falhar ou não achar o CEP, o próximo é consultado. Se todos falharem, nenhuma mensagem de erro aparece. Os campos continuam editáveis e a pessoa digita à mão. A falha é registrada só no log técnico.
- Durante a consulta, aparece "Buscando o endereço...", sem cor de alerta.
- Os valores preenchidos pelo CEP podem ser corrigidos. Quem corrige fica registrado, como qualquer valor do lote.
- O repositório ainda não tem consulta de CEP. Esta é uma decisão de produto nova, a ser implementada.
- Setas de seleção: ficam sempre à direita da caixa, nos formulários e nos painéis de filtro (ver 17x).

## 17u. Cor da mensagem de erro de formulário

- Mensagem de erro (como "Falta o link de origem deste lote"): vermelho. No escuro, #F2776A. No claro, #B42318. Contraste acima de 4,5:1 nos dois fundos.
- Não é o tom de perda do veredito (#E08C7C no escuro e #A8431A no claro). Perda e erro têm papéis diferentes, e o erro precisa ser visivelmente vermelho.

## 17v. Ler dados do link ou do texto colado (novo lote)

- O formulário atualmente desenhado oferece "Ler do link" e a lista de sugestões, mas não distingue visualmente o sucesso da leitura do link da leitura do texto colado. Esta regra substitui a anotação anterior de que não havia leitura do link; a viabilidade técnica da leitura do link ainda precisa ser confirmada.
- Se a leitura do link funcionar, mostrar os dados extraídos na mesma lista "Sugestões encontradas", com o trecho de origem e a indicação de que vieram do link. Não preencher automaticamente os campos: cada sugestão só entra no lote após "Aceitar", registrando quem aceitou como autor.
- Se o link não puder ser lido (bloqueio, erro ou conteúdo indisponível), informar a falha sem apagar o link e orientar a colar o texto do anúncio ou edital na área existente; então ler o texto e exibir as sugestões na mesma lista. Não tratar falha de leitura como ausência de dados no imóvel.
- Se a leitura funcionar mas nenhum valor for encontrado, mostrar "Nenhum valor encontrado. Preencha à mão." Não confundir esse estado com falha ao abrir o link.
- Bloco logo abaixo do link de origem nos quatro formulários: área para colar texto, ação de leitura e lista de sugestões. Cada sugestão mostra o valor, o trecho de onde veio e "Aceitar".
- Exemplo desenhado: Área privativa 44,25 m², Quartos 2, Vagas de garagem 1 e Tipo de imóvel Apartamento. O rodapé informa que quem aceita fica registrado e campos vazios continuam para preencher à mão.
- Durante a leitura, a ação mostra o estado de carregamento correspondente à origem (link ou texto). Os estados de sucesso do link, falha do link e ausência de valores ainda precisam de representação visual específica nos quatro formulários.

## 17w. Área de Grupos

- Meus grupos (desktop 1440 e mobile 390, nos dois temas): título, o que está acontecendo nos grupos e as ações "Criar grupo" (botão principal) e "Entrar com convite" (secundário). Cada grupo é um cartão com nome, marca "Atual" no grupo aberto, sócios, papel da pessoa, lotes e situação da importação. Ação "Abrir".
- Sem grupo (desktop e mobile, nos dois temas): estado vazio com ícone, a explicação de que o grupo reúne sócios que dividem a compra, e as ações "Criar grupo" e "Entrar com convite".
- Regra: ninguém entra num grupo por página pública. O convite vem de um sócio, por e-mail (D-30). "Entrar com convite" pede o convite, não um código público.
- Só o **admin** do grupo envia convites. O sócio pode repassar o link que recebeu, mas não convida ninguém dentro do produto. Por isso o texto do diálogo diz "por um sócio de um grupo" (descreve a origem do convite) e não "qualquer sócio pode convidar". A frase correta é: "Convites são enviados por e-mail por um sócio de um grupo. Abra o link recebido para aceitar. Não existe código público para entrar."
- O menu de grupos no mobile já está desenhado (submenu Grupos). Esta área é a tela cheia para ver e criar grupos.
- Ao tocar em "Criar grupo" (em Meus grupos ou Sem grupo), abrir o diálogo "Criar grupo" sobre a tela atual. Pedir apenas o nome. Ao clicar "Salvar" com nome válido, criar e abrir diretamente a tela do novo grupo, com toast "Grupo criado com sucesso."; não mostrar um segundo diálogo de sucesso nem repetir o campo de nome. Ali a pessoa configura premissas e convida sócios. Não exigir cotas nem convites antes da criação. Nome vazio mostra erro no próprio campo.
- Ao tocar em "Abrir" no cartão de um grupo, torná-lo o grupo atual e navegar para a tela "Grupo" correspondente (detalhes, sócios, decisões e premissas). Ao voltar para "Meus grupos", mostrar a marca "Atual" no grupo aberto. As telas "Grupo aberto — 1440/390" (claro e escuro), na página de trabalho "Telas — escuro", representam esse destino; a página "Página 1 — telas antigas" é arquivo e não deve ser usada como destino. O protótipo estático não executa a navegação.

## 17y. Ações em diálogos

- Desktop: ações no rodapé, alinhadas à direita; "Cancelar" à esquerda e a ação principal à direita. Em uma linha horizontal de ações, a principal fica à direita da secundária. No mobile empilhado, a principal fica embaixo.
- Mobile: ações em largura total, empilhadas no rodapé; "Cancelar" acima e a ação principal embaixo.
- Em diálogos de criação ou edição, a ação principal chama-se "Salvar", sem repetir o título (por exemplo, diálogo "Criar grupo" com botão "Salvar"). Em confirmação destrutiva, usar o verbo explícito "Remover" em vermelho, não "Salvar". Botões de navegação fora do diálogo continuam com rótulos descritivos, como "Criar grupo" e "Abrir".
- A lixeira na coluna de ação da tabela de sócios abre "Confirmar remoção" antes de remover. O título nomeia a ação e o grupo: "Remover Ana do grupo Aracaju?". O diálogo identifica o sócio, explica a perda de acesso e a preservação do histórico, e oferece "Cancelar" ou "Remover". Os quatro estados (desktop/mobile, claro/escuro) estão na página de trabalho.
- "Editar grupo" abre um diálogo com o nome atual do grupo e as ações "Cancelar" e "Salvar". Convites, sócios e premissas são gerenciados nas seções próprias; não são editados nesse diálogo. Os quatro estados estão na página de trabalho.

## 17x. Alinhamento dos campos e das dicas

- Rótulos, dicas e mensagens de erro ficam alinhados à esquerda, na mesma margem da caixa do campo. Não se centralizam em formulário.
- Dentro da caixa, o valor começa a 12 px da borda, e a seta de seleção fica à direita. Todos os campos seguem essa margem, nos quatro formulários.
- Campos do mesmo formulário têm a mesma largura: no mobile, 100% da coluna; no desktop, 560 px.

## 17ac. Ações dos filtros

- No painel de filtros, "Limpar" e "Limpar tudo" eram duplicados e não tinham escopos distintos definidos. Manter uma única ação secundária "Limpar": ela desmarca todos os filtros ativos do painel, restaura os valores padrão, atualiza a lista imediatamente e fecha o painel. Não exige clicar em "Filtrar" depois. No cabeçalho, manter apenas Fechar (que não altera os filtros). A ação principal "Filtrar" aplica as seleções atuais e também fecha o painel; fica à direita de "Limpar" no rodapé horizontal.
- Não apagar filtros salvos ou preferências persistentes com essa ação. Se futuramente houver escopos diferentes, nomeá-los explicitamente antes de exibir dois comandos.

## 17ab. Nome exibido após login Google

- Ao autenticar com Google e obter consentimento para o escopo `profile`, usar os campos `given_name` e `family_name` fornecidos pelo perfil quando disponíveis. O nome pode estar ausente ou incompleto; não presumir que todos os usuários terão sobrenome.
- Em rótulos compactos de pessoa, exibir o primeiro nome e a inicial do primeiro sobrenome, com ponto: `Rafael S.`, `Ana P.`, `Cláudio D.` — os três nomes usados em todo o canvas. Interpretar "segunda letra" como inicial do sobrenome, não a segunda letra do primeiro nome. Preservar acentos e capitalização do nome informado.
- Se não houver sobrenome, exibir só o primeiro nome. Se não houver nome confiável, usar um identificador não inventado (por exemplo, e-mail abreviado quando permitido) até a pessoa completar o perfil. Não derivar nome de endereço de e-mail automaticamente.
- Guardar o nome completo no perfil e usá-lo quando a identificação legal ou a auditoria exigir; a forma abreviada é apenas de apresentação. Não alterar nomes de exemplos existentes sem conhecer o sobrenome real de cada personagem.

## 17aa. Hierarquia dos botões

- Preenchido identifica a ação principal de uma região ou etapa: a próxima ação recomendada, como "Criar grupo" no estado vazio, "Convidar por e-mail" no cabeçalho do grupo e "Salvar" em formulários. Usar apenas um preenchido principal por grupo de ações e, no máximo, um botão preenchido por página.
- Paginação e ações de navegação ("Mostrar mais", "Carregar mais") nunca são preenchidas: são secundárias, com contorno. A ação principal da tela continua sendo a decisão do usuário, como "Salvar alvo do grupo". Em "Lotes", a paginação fica na mesma linha de "Mostrando X de Y", centralizada com a contagem, não empurrada para a direita.
- A contagem de lotes aparece em um único lugar: na linha da paginação ("Mostrando 6 de 293 lotes"), com o botão "Mostrar mais" ao lado. O rodapé da tabela mostra só a nota do veredito, sem repetir a contagem. Os números precisam ser verdadeiros: se há seis linhas na tabela, não anunciar cinquenta.
- Outline (contorno, sem preenchimento) identifica ações secundárias que não devem disputar atenção com a principal, como "Entrar com convite" ao lado de "Criar grupo" e "Editar grupo" ao lado de "Convidar por e-mail". Uma região sem ação principal pode ter apenas botões outline. Não usar branco preenchido como se fosse secundário: branco é superfície, não hierarquia.
- Transparente (sem preenchimento e sem contorno) é para ação terciária: está dentro do conteúdo ou do cabeçalho de onde age, ou é só um ícone. Exemplos: o X de fechar, "Editar" ao lado do X, a lixeira de remover sócio, os ícones de ver e editar premissas. No hover recebe um fundo sutil (seleção), nunca contorno.
- Como escolher: se a ação precisa de peso próprio ao lado de outra ação do mesmo grupo (rodapé de diálogo, cabeçalho de tela, estado vazio), use outline. Se a ação pertence a uma linha, cabeçalho de bloco ou é um ícone, use transparente. Não usar transparente para a única ação visível de uma seção: sem contorno, ela se confunde com texto.
- Ação perigosa continua sendo texto vermelho sem fundo, mesmo transparente; nunca ganha preenchimento.
- Rótulos de navegação usam o nome da área, sem "lista de": "Ir para lotes", não "Ir para a lista de lotes". Vale para 404 e para a tela de erro inesperado, que também passa a usar "Ir para lotes" no lugar de "Voltar para os lotes".
- Posição: numa linha horizontal, a principal fica ao final, à direita. No estado vazio sem grupo, "Entrar com convite" (outline) vem à esquerda e "Criar grupo" (preenchido) à direita. No mobile empilhado, a principal fica embaixo. Pares de ações têm a mesma altura e largura entre si.
- O X de fechar fica sempre no canto superior direito do diálogo, nunca à esquerda: é posição esperada e não disputa espaço com o título. Fechar não confirma nem descarta nada em diálogos que só informam: o convite continua pendente e pode ser aberto de novo.
- Em uma linha de ações, a ordem é da secundária para a principal, da esquerda para a direita. No cartão de convite, recusar usa ícone de proibido (`ban`) à esquerda do check de aceitar, em vermelho de perigo (escuro #E08C7C, claro #A8431A) e com contorno avermelhado; aceitar continua verde. Não repetir o mesmo desenho de X para fechar e para recusar na mesma tela.
- Diálogo cuja única saída é dispensar ("Fechar", "Concluir", "Entendi", "OK") não tem botão no rodapé: use **só o X** no canto superior direito, com tooltip "Fechar" e área de toque de 28 px. Um botão escrito para fechar é clique a mais para a mesma coisa.
- **Nunca X e Cancelar no mesmo diálogo**: são a mesma saída, com dois desenhos. Se o rodapé tem `Cancelar`, o X sai; se não tem nenhuma saída secundária, fica só o X. Aplicado nos 4 diálogos que ainda tinham os dois.
- `Esc` e clique no véu continuam funcionando como saída em qualquer diálogo, sem precisar de botão.
- No erro ao enviar convite, o rodapé com um único botão foi removido em favor do X. Vale para "Entrar com convite" e "Ver premissas", que são só leitura. O rodapé com "Cancelar" e ação principal fica só para diálogos com decisão a confirmar.
- Em diálogos, a confirmação principal é preenchida e "Cancelar" é secundário (outline ou discreto). Ações destrutivas não usam a cor da ação principal: aparecem em vermelho e exigem confirmação. Ícones isolados usam botão discreto e tooltip.
- A hierarquia é semântica, não depende do comprimento do rótulo. Não alternar outline/preenchido para representar seleção, carregamento ou disponibilidade: esses são estados próprios. Aplicar a mesma regra nos temas claro e escuro e em desktop/mobile.

## 17z. Texto de interface e referências internas

- Em diálogos, campos usam o rótulo curto: "Nome", não "Nome do grupo"; "E-mail", não "E-mail do convidado". O título e o contexto do diálogo já dizem de quem é o campo. o título do diálogo já informa o contexto. Não repetir no subtítulo o que o título e o campo dizem; No "Editar grupo", o subtítulo fica só com "Convites, sócios e premissas são gerenciados nas respectivas seções." e, no "Criar grupo", com "Depois de salvar, configure as premissas e convide os sócios."
- Não colocar nomes de pessoas ou grupos entre aspas em títulos e ações. Escrever "Remover Ana do grupo?", não "Remover “Ana” do grupo?". Aspas ficam reservadas a citação literal, como o trecho de origem de uma sugestão. Isso vale para os quatro estados do diálogo de remoção.

- Códigos de decisão como D-20 e D-33 pertencem somente a esta documentação. Não aparecem em legendas, dicas, estados ou mensagens da interface. A explicação útil ao usuário permanece em linguagem natural.
- O mesmo vale para requisitos (FR-xx) e referências de seção (§n). Nenhum texto do app cita FR, D ou §; essas referências ficam nas notas de produto. Aplicado em todas as telas da página "Telas — trabalho".
- Texto que era só referência (por exemplo "D-35 · §13 · §2" no canto de um cartão) é ocultado, não reescrito.
- Na faixa "O que mudou" da lista, mostrar um alerta por linha, com a largura disponível; não encadear vários alertas lado a lado. Se houver mais mudanças, resumir em uma linha adicional ("+2 outras mudanças").
- A contagem (novos, alterados, fora da lista, recusado) e a ação "ver o que mudou" são grupos distintos: separar com 16 px e um divisor vertical de 1 px. Contador nunca fica colado na ação.
- Na tabela de sócios, "Participação" indica o percentual do grupo e "Parcela do lance" indica o valor em reais atribuído ao sócio naquele lance. A remoção fica em coluna própria, representada por uma lixeira com tooltip "Remover membro do grupo"; ao acioná-la, abrir a confirmação antes de remover.
- O cargo de admin é uma permissão do grupo (editar, convidar e remover membros), distinta do titular do lance, em cujo nome o lance é feito. Uma pessoa pode exercer ambos os papéis.
- No resumo do teto do grupo, os três valores (teto do bolso, teto de lance e quem limita) alinham rótulo, valor e explicação pela mesma linha; o submenu de grupos permanece fechado na tela de detalhes e não se sobrepõe às métricas.
- No cabeçalho desktop do grupo, "Editar grupo" e "Convidar por e-mail" têm a mesma largura (190 px), altura (36 px), raio (8 px) e tipografia (13 px), inclusive nos estados com diálogo aberto.
- Na tabela de sócios, o selo "Admin" fica imediatamente ao lado do nome, sem usar a largura inteira da coluna de sócio para separá-los.

## 17an. Menu da conta

- Não existe diálogo de Preferências: o menu do avatar já concentra as escolhas, e uma tela intermediária só adicionaria um clique para chegar ao mesmo lugar. As telas de Preferências foram removidas.
- O menu fica com **Reiniciar onboarding** e **Sair**, separados por uma linha. Não há "Minha conta" nem "Preferências": identidade e conta vêm do Google e não são editáveis no app, então um diálogo só de leitura não paga o clique.
- Vocabulário não entra no menu: ele tem entrada fixa no cabeçalho, com tooltip "Vocabulário", em todas as telas.
- O controle do cabeçalho é um **livro aberto** (`book-open`), não interrogação. Interrogação comunica ajuda contextual ("o que é este campo?"); livro comunica consulta de referência, que é o caso do vocabulário.
- **Minha conta** é leitura, não formulário: avatar e nome abreviado, e-mail, origem do acesso ("Entrou com Google · conta verificada") e a nota de que o nome vem do perfil Google. Fecha pelo X. O link "Sair" fica no rodapé, em vermelho, para trocar de conta.
- Não pedir nome, foto ou e-mail por formulário: vêm do Google. Não oferecer exclusão de conta nem exportação de dados enquanto não existir regra de privacidade.
- A antiga tela "Minha Conta" do arquivo é de outro conceito (licitante com caução e extrato) e não serve como base. Desenhada como diálogo nos quatro formatos.
- Tema continua no controle sol/lua do cabeçalho e no menu de grupos, não aqui. Não trazer ajustes que o produto não aplica (notificações, idioma, densidade, atalhos).

## 17ao. Ícone do controle de tema

- **Desktop** oferece Tabela e Cartões em toda tela de lista: Lista, Meus lances, Importações, Lista com filtros, Lotes em cartões. **Mobile não tem alternador**: é sempre cartão. Em 390 px a tabela nunca cabe, e um controle que só troca para o formato ruim não é escolha.
- Preferência de visualização existe só no desktop, persistida por tela e entre sessões (localStorage). Primeira visita: tabela. Nada de alternador no mobile, portanto nada a persistir lá.
- Busca, filtros e ordenação formam um bloco só: a busca saiu da barra de ações e ficou **na mesma linha dos filtros**, à esquerda de "Ordenar" (240 px). No topo ficam só o título e as ações de contexto (alternador e ação principal).
- Ao trocar de visualização, seleção, filtros e rolagem se mantêm; não recarregar a tela nem voltar ao topo.
- Triagem é quadro por definição e não recebe alternador; Dossiê e Lote são documentos.
- O alternador de visualização mostra os dois modos com ícone **e** rótulo: "Tabela" e "Cartões". Nunca só ícones: sem texto ninguém sabe que o quadradinho significa outra visualização. O modo atual fica com fundo de seleção e texto em destaque.
- Usar "Cartões", não "Cards", em toda a interface.
- O controle mostra o tema de destino, não o atual: no escuro, ícone de sol (ir para o claro); no claro, ícone de lua (ir para o escuro). Aplicado nos 92 controles das telas de trabalho.
- Tooltip acompanha a ação: "Mudar para o tema claro" no escuro e "Mudar para o tema escuro" no claro. Não usar o mesmo ícone nos dois temas para a mesma ação.

## 17an. Menu da conta e reinício do onboarding

- O menu do avatar reúne, na versão final: **Reiniciar onboarding**, **Termos e privacidade** e **Sair** (separado por uma linha). "Minha conta" e "Preferências" foram removidas (ver 17an revisado em 17ao e 17ca). O reinício existe para rever as telas iniciais sem criar outra conta; ao acionar, confirmar antes, porque apaga o marcador de onboarding concluído, não os dados de lotes, lances ou grupo.
- Depois de reiniciar, o onboarding volta a abrir no próximo acesso e o marcador é gravado de novo ao concluir. Não reiniciar sozinho, nem em novas sessões sem confirmação.
- Desenhado em desktop/mobile e claro/escuro como "Menu da conta", sobre a lista.
- Sobre ter uma página de início: não criar um dashboard separado. A home do app é a lista do grupo atual, com o que mudou no topo; ela responde "o que eu faço agora". Triagem, Grupo e Dossiê já cobrem os outros recortes, e um dashboard duplicaria os mesmos números. Se for preciso um resumo diário, ele cabe na faixa "O que mudou", não em uma página nova.

## 17am. Nomes dos vereditos e rodapé da lista

- Os cinco vereditos ficam "Vale a pena", "Abaixo do alvo", "Risco a pesar", "Faltam dados" e "Prejuízo". Preferir "Prejuízo" a "Não vale a pena": prejuízo descreve a conta (custo acima do retorno), enquanto "não vale a pena" é julgamento do usuário e briga com a ideia de que o veredito é cálculo, não recomendação. "Abaixo do alvo" e "Risco a pesar" já cobrem o caso de retorno positivo mas insuficiente.
- Não repetir o aviso "veredito é cálculo sobre as premissas do grupo, não recomendação" no rodapé das telas: essa ressalva fica só no rodapé legal do Dossiê, onde é lida no contexto do documento. Removida da lista, do Dossiê recolhido e do onboarding.
- Mostrar mais: manter juntos a contagem e o botão, centralizados na mesma linha. A contagem contextualiza a ação; separá-la à esquerda cria um número solto e uma ação solta, e no mobile as duas metades ficam longe dos polegares. Ver 17ae para o alinhamento da contagem.

## 17al. Imagem nos cards de lote

- Todo card de lote mostra uma foto do imóvel no topo, sangrando até as bordas do card (canto superior arredondado), com preenchimento `cover`. Desktop: 132 px de altura; mobile: 168 px. A foto vem antes do código, do veredito e do nome.
- Enquanto não houver foto real do lote, usar imagem de imóvel como espaço reservado. Nunca usar foto de pessoa, logotipo ou ícone no lugar do imóvel.
- A imagem é ilustrativa do lote, não do leilão: não promete o estado do imóvel e deve ter descrição acessível na implementação.

## 17ak. Dossiê com divulgação progressiva

- O Dossiê completo empilhava tudo com o mesmo peso. A versão de trabalho passa a abrir assim: identificação e veredito visíveis; "Premissas usadas", "Planilha de custos", "Resultados e pontos de equilíbrio" e o histórico recolhidos por padrão, com chevron na linha do título.
- Sempre visível: identificação, veredito, bloco do grupo/teto, pendências e o rodapé legal. Pendências não podem ficar escondidas, porque exigem ação.
- O resumo precisa ser legível sozinho e na impressão; o histórico permanece acessível por ser auditoria, não decisão.
- Decisão confirmada: o Dossiê recolhido é a versão oficial. As telas "Dossiê — 1440/390", nos dois temas, na página "Telas — trabalho", são essa versão, com skeleton correspondente.
- A versão com todas as seções abertas foi renomeada para "Dossiê completo (referência)" e movida para a página de arquivo. Não é tela de produto.

## 17aj. Página não encontrada (404)

- Não havia 404 desenhada; só "Erro inesperado", que é falha nossa. São casos diferentes e não devem compartilhar a mesma tela.
- 404 (endereço inexistente ou link quebrado): bússola animada, título "Esta página não existe", ação principal preenchida "Ir para lotes" e texto "O endereço pode estar errado ou a página foi movida. Seus lotes, lances e dados do grupo continuam salvos.", A 404 não oferece "Tentar de novo": repetir o acesso ao mesmo endereço não resolve. As quatro telas de 404 foram corrigidas e não carregam mais o botão herdado da tela de erro inesperado. Mantém a barra do app, porque a pessoa continua autenticada.
- Erro inesperado continua como está: falha do sistema, com "Tentar de novo" e o aviso de que nada foi alterado. Na linha de ações, o link secundário "Ir para lotes" vem à esquerda e "Tentar de novo" (preenchido) à direita, seguindo a regra de posição da ação principal. Não sugerir que o endereço está errado nesse caso.
- A bússola da 404 é desenhada em shader (`shaders/bussola.glsl`): anel neutro e ponteiro dourado girando devagar, 56 px no desktop e 48 px no mobile. É a única animação da tela, não gira em loop rápido e não deve competir com o texto.
- Movimento reduzido: com `prefers-reduced-motion`, o ponteiro fica parado em um ângulo fixo em vez de girar. A animação não informa estado, é só acolhimento; nada depende dela para ser entendido.
- Ambos têm skeleton próprio e versões desktop/mobile, claro/escuro, na página "Telas — trabalho".

## 17ai. Visibilidade das ações de admin

- No grupo não existe etapa de "ver para depois editar": "Editar grupo" fica direto no cabeçalho e simplesmente não aparece para quem não é admin. O padrão de ver e editar dentro do diálogo vale só para as premissas, que são oito valores e merecem leitura antes.
- No cabeçalho, "Editar grupo" e "Convidar por e-mail" aparecem apenas para admin; na tabela, a lixeira de remover sócio também só aparece para admin.
- Sócio vê o grupo em leitura: dados do teto, sócios, decisões, premissas e o ícone de ver premissas, sem ações de edição. A ausência é a regra; não mostrar botão desabilitado nem explicar permissão em cada ação.
- **Quem é admin é sempre visível**, inclusive na visão de sócio: o selo `Admin` aparece na linha do sócio e o subtítulo do grupo traz `admin: Rafael A.`. Nunca esconder a informação de quem administra, mesmo quando o botão de editar está oculto.
- As telas "Grupo aberto — sócio" (desktop/mobile, claro/escuro) representam essa visão e contêm o par das telas de admin para comparação.
- Não confundir permissão de grupo com papel no lance: o titular do lance não ganha ações de admin.

## 17ah. Quem edita as premissas

- Editar premissas é ação de admin, como editar o grupo, convidar e remover membros. Sócio vê as premissas e o efeito no teto, mas não recebe o botão "Editar premissas".
- Na seção de premissas há um único ícone no canto superior direito do bloco, ao lado do título: ícone `eye` (olho, Lucide), 24 px, tooltip "Ver as 8 premissas", disponível a todos. Usar olho para leitura; seta indica navegação para outra tela.
- A edição mora dentro da leitura: em "Ver premissas", o admin vê a ação discreta "Editar" no cabeçalho, imediatamente à esquerda do X de fechar, que abre o formulário com os campos editáveis. Rótulo curto "Editar", não "Editar premissas": o diálogo já informa o contexto. Sem essa ação, o diálogo só tem o X.
- Um único ponto de entrada reduz ruído no bloco compacto e deixa a ordem natural (ver antes de editar). Não colocar dois ícones concorrentes no título. Ao salvar, o teto e os lotes são recalculados e quem salvou fica registrado como autor da mudança.
- A ação não fica desabilitada para sócio: o ícone de editar simplesmente não aparece.
- Ícones de ação da mesma linha têm **8 px entre si** (alvos de 28 px) e formam um grupo próprio de 64 px no fim da linha, com 10 px de respiro da última coluna de valor. Nunca posicionar ícone por cima da coluna de números: a coluna de ação entra no layout, não é absoluta.
- Coluna numérica que precisa ceder espaço usa `fill_container`; a coluna de ação tem largura fixa.

Colunas da tabela de sócios (mesma largura no cabeçalho e em todas as linhas, 988 px de tabela): sócio `fill_container`, papel 96, aporte 110, participação 90, parcela do lance 110, caixa antes da venda 126, falta 96, ação 64. No mobile, a tabela vira cartão e a grade se mantém: aporte à esquerda, participação e parcela à direita, falta abaixo da parcela.

A coluna de ação existe sempre com 64 px, mesmo para quem não pode agir: se ela desaparece na visão do sócio, todas as colunas deslocam 36 px e o cabeçalho deixa de bater com as linhas. Vazio à direita é menos ruim que tabela torta.

## 17ag. Paridade entre desktop e mobile

- Conteúdo, rótulos e ações devem ser equivalentes nos dois tamanhos. O mobile pode mudar a forma (cards empilhados em vez de tabela, textos em várias linhas), mas não pode omitir informação: cada decisão mobile mostra regra de votação, placar e quem votou, como no desktop.
- A remoção de sócio é sempre a mesma ação visual: lixeira com tooltip "Remover membro do grupo" e confirmação antes de remover, no desktop e no mobile. Não usar link de texto "remover do grupo". No cartão mobile do sócio, a lixeira fica no canto superior direito, sem disputar espaço com o nome e o selo Admin. O cartão do próprio admin não exibe lixeira; nesse caso, o selo "Admin" ocupa o canto superior direito do cartão, no mesmo ponto onde os demais cartões mostram a lixeira.
- Rótulos de coluna acompanham a mesma nomenclatura em todos os tamanhos: PARTICIPAÇÃO e PARCELA DO LANCE. Nomes e notas do grupo usam os mesmos textos nos dois tamanhos.
- Selo de papel ou permissão ("Admin", "Sócio") aparece para todos os membros, em qualquer permissão de acesso; esconder o papel porque o observador não é admin é erro. Não usa as cores de situação: dourado comunica aviso e verde comunica sucesso. Usar o tom "papel" do badge, com contorno, sem preenchimento, texto em maiúsculas pequenas e 9,5 px. Escuro: contorno #4A5254, texto #B9C2BC. Claro: contorno #CBD2CB, texto #4A534E. Não usar dourado para papel.
- No cartão mobile do sócio, os valores ficam na mesma grade do desktop: aporte à esquerda; participação e parcela do lance alinhadas à direita nas duas colunas seguintes. "Falta" ocupa a terceira coluna, exatamente abaixo de "Parcela do lance", com rótulo e valor à direita, conforme a regra geral de números. Não alinhar "Falta" apenas ao final da linha de caixa.

## 17af. Skeletons de carregamento

## 17as. Dossiê, Conferir e diálogos como rotas

- O Dossiê é aberto a partir do Lote, pelo item "Dossiê", e não só pela aba Conferir. É um documento longo, com histórico, rodapé legal e impressão em A4: sendo assim, é **rota própria** (`/grupo/:grupo/lote/:lote/dossie`), não diálogo. Diálogo é para decisão curta; documento que se lê, imprime e compartilha precisa de endereço.
- O que tem em **Conferir** (aba do Lote): valores e evidência (cada valor com classe confirmado, hipótese ou ausente), documentos (edital e matrícula), histórico de alterações, versões dos termos de venda e alterações de membros. No desktop em duas colunas; no mobile empilhado.
- Diálogos também são rotas. Abrir um diálogo muda o endereço (por exemplo `?dialog=criar-grupo`), para poder compartilhar, voltar pelo histórico e recarregar sem perder o estado. O botão voltar/Aba fecham o diálogo em vez de sair da tela.
- Regra prática: diálogo é decisão curta sobre a tela atual; rota é conteúdo que a pessoa lê, imprime, compartilha ou abre em outra aba.

## 17bt. Uso solo é de primeira classe

- Concordo: o app **não deve exigir sócio**. O caso mais comum é uma pessoa avaliando sozinha; grupo é container de dados, não requisito de uso nem conceito que essa pessoa precise ver.
- Regra: **o vocabulário acompanha o tamanho do grupo**, o modelo de dados não muda.
  - Com 1 pessoa: nada de "grupo", "sócio", "cota", "voto", "admin", "quem limita". Fala-se de "meu teto", "minhas premissas", "meus lances". A aba Grupos e o menu de grupos não aparecem.
  - Com 2 ou mais: entram grupo, papéis, cotas, votos, quem limita e convites, e a navegação ganha Grupos.
- Convite é o único caminho para sair do solo. Criar grupo manualmente deixa de ser ação de primeira tela: quem quiser compartilhar usa "Convidar" dentro do espaço atual.
- Se todos saírem e sobrar 1 pessoa, volta ao vocabulário solo, mantendo histórico, premissas e lotes.
- Nada de duas contas ou dois apps: um único espaço por pessoa, que pode virar grupo.
- Pendente: desenhar as telas em modo solo (Lista, Triagem, Lote, Meus lances) sem os blocos de cota, voto e admin, e a navegação sem a aba Grupos.

## 17by. Marca no cabeçalho

- Distância do martelo até o nome: **8 px** (era 26). O símbolo e o nome são uma unidade; 26 px os separava como se fossem dois elementos independentes.
- A navegação mantém 18 px de respiro depois do nome, para não encostar no logo. Aplicado nas 106 barras do canvas.

## 17bx. Princípios de produto: mobile-first, fluido, autônomo

- **Mobile-first**: cada tela nasce em 390 px e é expandida para 1440. Nada de recurso que só exista no desktop; o desktop ganha respiro e colunas, não funções novas.
- **Fluido, nunca seco**: toda troca de estado tem transição curta (120–200 ms) e curva de saída suave. Toque responde na hora com feedback visual (cor, elevação) e o resultado entra com animação, não como salto. Vale para abrir diálogo, trocar visualização, expandir seção, aparecer toast e navegar.
- **Movimento com propósito**: animar o que muda de lugar, não o que já está parado. Entradas em sequência (30–50 ms de diferença), nunca tudo de uma vez. Respeitar `prefers-reduced-motion`: sem deslocamento, só o estado final.
- **Nada de toque seco**: alvo mínimo de 44 px no mobile, estado de pressão visível em qualquer elemento clicável, e nenhuma ação dispara sem confirmação visual imediata (mesmo que o resultado demore).
- **Feedback em toda ação**: nenhuma interação termina sem resposta visível — toque, clique, hover, foco, arrasto, envio, erro e espera. Se a ação demora, o próprio elemento mostra que está trabalhando (spinner no botão, skeleton no bloco, barra fina no topo em troca de página).
- **Cards e listas se movem**: card entra com fade e 8 px de deslocamento, sobe levemente no hover, afunda no toque (escala 0,99), e se reorganiza animando a posição quando a ordem muda. Sem "pisca" de lista: o item que muda ganha destaque curto, não recarrega a página.
- **Cliques respondem no mesmo frame**: cor ou elevação muda em até 80 ms do toque; a transição de estado vem depois (120–200 ms). Nunca esperar o servidor para dar a primeira resposta.
- **Transições que preservam contexto**: trocar de aba ou de visualização mantém o conteúdo anterior enquanto o novo entra (crossfade curto), sem tela em branco.
- **Sucesso, erro e espera têm desenho próprio**: toast para confirmação, mensagem no bloco para erro de campo, skeleton para carregamento inicial, spinner no controle para ação pontual. Nada de silêncio depois de uma ação.
- **Altamente autônomo**: o app faz o trabalho chato sozinho — importa todos os dias, recalcula veredito e teto quando uma premissa muda, sugere valores a partir do link, avisa o que mudou e qual é a próxima tarefa. Cada tela responde "o que eu faço agora" sem precisar de suporte.
- **Sem becos**: todo estado vazio, erro ou falta de permissão traz a próxima ação possível. Nunca uma tela sem saída.
- **Uma mão**: as ações principais ficam ao alcance do polegar; navegação e confirmação no rodapé no mobile.
- **Consistência antes de novidade**: mesmo controle, mesmo desenho em todas as telas (já registrado em 17be e 17bq).

## 17bz. (Descartado) Contêiner sem nome

- Estudo avaliado e rejeitado: manter **grupo** como está. Trocar o substantivo não compensa — "espaço" é genérico, "compra" e "projeto" são piores e nenhum resolve de fato o caso de uma pessoa só.
- Os quadros do estudo (`Opção 1 — sem nome de grupo` e `Opção 1 — onboarding`) foram movidos para a página de arquivo.
- Fica valendo: um dicionário só, grupo em toda parte, e com 1 membro apenas a estrutura muda (sem cotas, votos, convites pendentes e papéis).

### Registro do estudo (histórico)

- Não é decisão ainda. Estudo desenhado em `Opção 1 — sem nome de grupo (temporário)`, comparando sozinho e com sócios.
- Como fica: a marca é seguida por um **seletor** com o nome do que está dentro. Sozinho, o seletor diz `Meus lotes`; com sócios, diz o nome próprio do grupo (`Aracaju`). A navegação não tem aba de grupos.
- Título da página continua `Meus lotes`; o contexto de pessoas aparece à direita do título (`3 sócios · 293 lotes · importação hoje, 06:00`) com a ação `Convidar`.
- O que se ganha: a palavra "grupo" some do caminho de quem está sozinho, sem inventar vocabulário novo e sem dois dicionários.
- O que se perde: não há substantivo para citar em textos ("no seu grupo…"); convites e permissões precisam falar em "sócios" e no nome próprio.
- Falta para decidir: versão mobile do estudo, o que acontece ao convidar (o seletor passa de `Meus lotes` para um nome?) e como a pessoa renomeia o conjunto depois.
- **Onboarding no estudo** (`Opção 1 — onboarding (temporário)`): quatro passos, iguais para quem chega sozinho e para quem chega por convite, mudando só a origem.
  - Sozinho: (1) "Seus lotes já estão aqui" — a lista da CAIXA entra todo dia às 06:00; (2) "Como ler os números" — classes e veredito é cálculo; (3) "O primeiro passo" — revisar as premissas; (4) "Quando quiser sócios" — o botão Convidar fica no cabeçalho, e convidar traz cotas e votos.
  - Convidado: (1) "Ana P. convidou você" — acesso pelo Google, você vê os lotes e decisões de Aracaju; (2) mesmas classes, mesmas premissas de Aracaju; (3) "Você não dá lance" — o titular registra no site do leiloeiro; (4) o que pode fazer — aceitar valores, votar, acompanhar o teto; editar só como admin.
  - Não há passo de "criar grupo" nem pedido de nome. O nome próprio só aparece quando existe convite.

## 17cc. Filtros à esquerda (protótipo)

- Filtro é entrada da lista, então fica à **esquerda**: faixa de 288 px, colapsável, com grupos de opção (veredito, praça, tipo, valor), `Limpar` no topo e `Aplicar filtros` no rodapé.
- À direita ficam só detalhe e contexto (coluna lateral do Lote, premissas do Grupo). Duas colunas de painel no mesmo lado confundem.
- Chips continuam existindo acima do resultado, como resumo do que está ativo e atalho para remover.
- No mobile, a faixa vira sheet, como já estava.
- Aprovado e aplicado nas telas de `Lista — 1440` (claro e escuro): faixa à esquerda de 288 px, chips desativados, tabela dentro da coluna restante.
- Para a tabela caber em 1076 px, a coluna **Observações** saiu (o texto longo do motivo já aparece no Lote e no Dossiê), a praça saiu do veredito (já tem coluna própria) e as colunas de valor foram de 118/110/104 para 100/96/88. O veredito agora mostra só `vale a pena` + a frase de retorno.
- A versão mobile continua com sheet; os chips seguem em `Lista — 390`.

- Sim: como todo o produto é o grupo atual, o **nome do grupo fica ao lado da marca**, como seletor. Clicar abre a lista: grupos da pessoa, o atual marcado, e "Ver todos os grupos →".
- **Não substitui "Meus grupos".** São trabalhos diferentes: o seletor troca rápido o contexto; `Meus grupos` é a tela de gestão (criar, convidar, ver sócios, lotes e situação da importação de cada grupo).
- O seletor mostra só nome; a tela de grupos mostra o que decide qual abrir.
- Trocar no seletor não recarrega a página inteira: atualiza contexto, título e dados, mantendo a aba atual.
- Se a pessoa está em um grupo só, o seletor continua visível (dá acesso a "Criar grupo" e "Ver todos os grupos"), mas não abre lista de um item: abre direto em `Meus grupos`.
- No mobile, o seletor vira o nome do grupo no cabeçalho da página, abrindo uma sheet com a mesma lista.
- Implementado: o seletor está em todas as barras desktop (142 telas), logo depois da marca, e nos cabeçalhos mobile como chip acima do título (98 telas).
- Os quadros de estudo foram **removidos** do canvas: `Estudo — seletor de grupo`, `Estudo — onboarding`, as duas `Opção 1 — …` e `Filtros à esquerda — 1440`. O que foi aprovado virou tela; o que foi descartado fica só no texto desta documentação.
- Estados do seletor: fechado (nome + seta), aberto (lista com o atual marcado e "Ver todos os grupos →"), e sem grupos (leva a Meus grupos).

## 17ca. Decisões fechadas nesta rodada

**As oito premissas do grupo** (as que aparecem em Ver/Editar premissas):
1. Alvo de retorno sobre o custo (%) — padrão 20,00
2. Preço de venda estimado (% da avaliação) — 90,00
3. Meses até a venda — 12
4. Reforma (R$/m²) — 200 (zero em terreno)
5. Comissão do leiloeiro (%) — 5,00 (zero em venda direta)
6. ITBI (%) — 3,00
7. Escritura e registro (R$) — 3.000,00
8. Corretagem (%) — 6,00
Fora das oito, entram como **custos condicionais** e não como premissa: assessoria jurídica (5% do lance), certidões (R$ 500), desocupação (R$ 3.000) e custas/notificações (R$ 1.000), além de condomínio, IPTU e IR.

**Faixas do veredito** (sobre o retorno do custo total):
- `prejuízo`: retorno < 0.
- `abaixo do alvo`: 0 até o alvo − 5 pontos percentuais.
- `vale a pena`: do alvo − 5 até acima (com o alvo em 20%, vale a partir de 15%).
- `risco a pesar`: atinge a meta no cenário provável, mas perde no pessimista, ou tem alerta bloqueante da matrícula.
- `faltam dados`: falta valor obrigatório para o cálculo (por exemplo IPTU do exercício).
- Sempre mostrar a regra aplicada ao lado do veredito.

**Fórmula do teto por praça (algoritmo)**:

1. venda = avaliação × (% de venda da premissa)
2. receita_liquida = venda × (1 − corretagem)
3. custos_fixos = escritura e registro + assessoria jurídica (% do lance) + certidões + custas/notificações + desocupação (esta só se o imóvel não estiver declarado desocupado)
4. resultado_alvo = receita_liquida − custos_fixos − reforma
5. teto_retorno = resultado_alvo ÷ (1 + alvo) − (comissão do leiloeiro + ITBI) × lance − dívidas do imóvel que ficam com o arrematante
6. teto_bolso = soma dos aportes máximos dos sócios
7. **teto = menor entre teto_retorno e teto_bolso**, arredondado para baixo em centavos
8. Por praça: repetir com a comissão, o ITBI e o desconto daquela praça; o resultado é congelado quando o grupo aprova e não muda com o tempo
9. Premissa registrada no lote vence a premissa do grupo (D-28), e o lote deve exibir de onde veio cada valor

Exemplo ilustrativo (não é dado real): avaliação R$ 120.000, venda 90%, corretagem 6%, custos fixos R$ 7.500, reforma R$ 8.850 (44,25 m² × R$ 200), alvo 20%, comissão 5%, ITBI 3%, sem dívidas → teto de retorno R$ 59.494,40. O valor de tela de R$ 56.425,89 só fecha com os aportes e a praça reais do grupo, por isso fica marcado como exemplo até a base entrar.

Pendência para fechar os números de cada lote (depende de dado real, não de design): avaliação da CAIXA, desconto e comissão da praça, dívidas que ficam com o arrematante, e a soma dos aportes do grupo. Com essas quatro entradas a fórmula acima fecha o teto de qualquer lote; sem elas, qualquer valor na tela é exemplo.

**Campos obrigatórios do novo lote**: link de origem, CEP, logradouro, número, bairro, cidade, estado, tipo de imóvel, modalidade, área privativa, preço mínimo. Complemento, quartos, banheiros, vagas, andar e elevador são opcionais; faltando algum, o lote aparece como incompleto na triagem e bloqueia o veredito quando o custo depender dele.

**Limites da importação**: arquivo CSV até 20 MB e 50 mil linhas; leitura do link com tempo limite de 20 s; envio manual no máximo 3 vezes por dia por grupo, com a automática como padrão.

**Retenção e exclusão**: dados do grupo ficam enquanto houver sócio ativo; ao excluir a conta, os dados pessoais saem em 30 dias e os registros de auditoria (quem aceitou valor, quem votou) ficam anonimizados por 5 anos. Exportação em CSV pelo menu da conta, disponível até o último dia de retenção.

**Notificações**: além do resumo diário por e-mail, só três avisos — convite recebido, mudança de preço ou praça em lote que o grupo acompanha, e voto pendente há mais de 48 h. Nada de notificação por lance registrado ou por lote novo na lista.

## 17bw. Espaço pessoal: descartado

- Decisão revista a pedido do produto: **não haverá "espaço pessoal"** com nome próprio, controle de troca de espaços ou vocabulário neutro. A complexidade de manter dois dicionários de texto e um controle de espaços não se paga.
- O produto fala **grupo** em toda parte. Quem está sozinho tem um grupo de uma pessoa, criado automaticamente, e vê apenas o que faz sentido (cotas, votos, convites e papéis não aparecem sem segundo membro).
- As seções 17bv e 17bu abaixo ficam como registro do que foi considerado e descartado. Os parágrafos abaixo descrevem o modelo **descartado**, mantidos só como histórico.

- (Descartado) **Criação**: no primeiro acesso, o sistema cria o espaço automaticamente. Nome inicial: "Espaço de Rafael A.". A pessoa entra direto na lista do seu espaço; não há tela de "criar grupo".
- **Conteúdo**: o espaço pessoal tem o mesmo conteúdo do grupo — lista de lotes, triagem, lances, importações, premissas, dossiê — porque é o mesmo objeto. O que não aparece: tabela de cotas, votos, selo de papel, quem limita, convites pendentes e menus de grupo.
- **Premissas**: começam com os padrões do sistema e podem ser editadas por qualquer um (é dona do espaço). São "minhas premissas", não "do grupo".
- **Teto**: o cálculo é o mesmo, mas o texto fala de "meu teto" e do "meu bolso"; não existe aprovação por voto nem número congelado por decisão coletiva.
- **Troca de espaço**: o controle de espaços fica no cabeçalho, à esquerda do avatar, mostrando o nome do espaço atual. Lista: espaços pessoais e grupos, com o atual marcado, e a ação "Criar espaço". A troca não recarrega a página; muda o contexto e recarrega os dados.
- **Virar grupo**: o botão "Convidar" existe no espaço pessoal. Ao enviar o primeiro convite, pedir o nome do grupo (o nome atual é sugerido) e então o espaço passa a ter 2 membros: aparecem cotas, papéis, votos e a aba de espaços. O que já existia continua igual, mesmo `id` de espaço.
- **Voltar a ser pessoal**: se todos os convidados saírem e restar 1 membro, o vocabulário solo volta, sem perder dados.

## 17bv. (Descartado) Um espaço só, que pode virar grupo

Dá para usar solo e em grupo ao mesmo tempo, sem duplicar o produto:

- O modelo tem **um tipo de espaço**: o grupo. O espaço pessoal é um grupo com 1 membro. Nada de "modo pessoal" paralelo.
- A pessoa pode ter **vários espaços**: o pessoal ("Meu espaço") e os grupos de que participa. A troca é no menu de espaços, que substitui o menu de grupos e mostra todos, com o atual marcado.
- Cada espaço tem seus próprios lotes, premissas, triagem e lances. Nada é compartilhado entre eles, e nada é migrado automaticamente.
- Convidar alguém **dentro do espaço pessoal** promove aquele espaço a grupo: nome sugerido, histórico e premissas continuam, só entram sócios. Não cria cópia nem segundo espaço.
- Quem nunca convida fica no solo sem ver vocabulário de grupo; quem entra num grupo passa a ver a aba de espaços com dois itens.
- Custo aceito: uma regra de visibilidade (blocos de cota, voto, admin, convites) condicionada ao número de membros do espaço atual, e dois dicionários de texto. É menos complexo que manter dois contextos com dados separados e regras de migração.
- Rejeitado: modo pessoal separado com dados próprios e "mover para o grupo" depois. Duplica dados, confunde de quem é o lote e cria duas regras de premissa.

## 17bu. (Descartado) Mapa de telas do modo solo

**Continuam (com texto ajustado, sem grupo/sócio/cota/voto):**

| Tela | Ajuste no solo |
| --- | --- |
| Onboarding | fala de lotes e veredito, não de sócios |
| Lista de lotes (tabela e cartões) | sem aba Grupos na navegação |
| Lista com filtros | igual |
| Lote · Decidir | sem votos e sem "quem limita"; o teto é "meu teto" |
| Lote · Conferir | sem "alterações de membros" |
| Dossiê | sem bloco de grupo e votos; continua útil como documento |
| Triagem (quadro e regras) | colunas de decisão pessoais, sem quórum |
| Meus lances | sem valor do grupo nem minha cota |
| Importações | importação do espaço da pessoa |
| Novo lote manual | igual |
| Vocabulário, 404, erro inesperado | igual |

**Não existem no solo:** Meus grupos, Grupo aberto (admin e sócio), Criar grupo, Editar grupo, Confirmar remoção, Convites pendentes, menu de grupos, submenu de grupos.

**Existem, mas só vêm do lado de fora:** Convidar por e-mail, Convite enviado, Convite recusado, Entrar com convite, convite aceito, e-mail inválido, erro ao convidar. São o caminho de solo para coletivo; aparecem quando a pessoa convida ou recebe convite, não na navegação.

**Novas telas a desenhar:** `Meu espaço` (identidade do espaço solo: nome, foto opcional, premissas padrão) — ou reaproveitar `Ver premissas` como "Minhas premissas", que já cobre; e a navegação sem a aba Grupos nas quatro telas principais.

Pendente: desenhar esse conjunto em desktop/mobile e nos dois temas.

## 17bs. Cabeçalho fixo e área de rolagem

- Sim: barra do app e cabeçalho da página são **fixos** (sticky) no topo. O conteúdo rola por baixo e a rolagem termina no limite inferior do cabeçalho, nunca o atravessa nem aparece por cima dele.
- A barra tem fundo sólido (superfície do tema), não translúcido: nada de texto passando por trás. Se precisar de blur, o fundo continua opaco o bastante para o texto manter contraste.
- Área rolável = tudo abaixo do cabeçalho, até a margem inferior (ou até a barra de abas, no mobile). O `scroll` fica nesse contêiner, não no `body`: evita o efeito elástico arrastar o cabeçalho.
- No mobile ficam fixos: status bar, cabeçalho e barra de abas. O conteúdo rola só na faixa do meio. No Lote, o título e as abas da página também fixam juntos.
- Rolagem horizontal não existe. Cabeçalho de tabela fixa apenas dentro do contêiner da tabela.
- Ao abrir diálogo, a rolagem do fundo trava e volta na mesma posição ao fechar.
- As 134 barras e cabeçalhos do canvas foram marcados como fixos para a implementação não herdar barra rolante.

- No cartão de lance, o campo **titular** é texto, não número: rótulo e valor alinhados à esquerda, um sob o outro. Antes o rótulo ficava à esquerda e o nome à direita, criando um vão e um texto torto.
- Cartão de lance tem a mesma foto do imóvel que o cartão de lote: no desktop 96×72 à esquerda, com o texto ao lado (cartão horizontal); no mobile banner de largura cheia com 150 px de altura.
- A foto é a do lote, não do lance: mudar a foto do lote reflete em todos os lances dele.
- Se o lote ainda não tem foto, vale o placeholder de foto do imóvel, não uma área cinza sem explicação.

## 17bq. Visualização em cartões por tela

- O alternador `Tabela / Cartões` existia em Meus lances sem a versão em cartões desenhada. Agora existem `Meus lances em cartões` em desktop e mobile, nos dois temas: cada cartão traz lote, descrição, praça, valor do grupo, minha cota e titular, com valores à direita.
- Importações ganhou o alternador no desktop; a versão em cartões ainda precisa ser desenhada — registrada como pendência. No mobile não há alternador, então não há pendência lá.
- Regra: o controle só aparece quando os dois modos existem. Não mostrar alternador para um modo que a tela não tem.
- O alternador tem **variantes de tema** (dark e light): escuro com superfície `#171B1D`, seleção `#2A2F31`; claro com superfície `#FFFFFF`, seleção `#EEF0EB` e textos `#14171A`/`#5F6762`. Ele estava só com as cores escuras e aparecia preto no tema claro. Toda instância recebe o tema da tela.
- Posição fixa na barra de ações, em todas as telas: **alternador primeiro**, depois a ação principal ("Registrar lance", "Salvar alvo do grupo"), depois a busca. Havia telas com o alternador à direita do primário em `Meus lances` e em `Importações`; as seis instâncias foram movidas para antes. É controle de visão, não ação: fica antes do primário, nunca à direita dele.
- Sem rótulo externo ("Visualização"): o próprio controle já escreve "Tabela" e "Cartões", e o rótulo ao lado duplicava a informação e colidia com o controle.
- Vale para toda tela: mesma ordem e 8 px entre os itens da barra.

## 17bp. Página, diálogo, toast ou inline: o critério

Decide-se pela tarefa, não pelo tamanho da tela. Quatro perguntas, nesta ordem:

1. **A pessoa precisa voltar, linkar, imprimir ou deixar aberto em outra aba?** Então é **página** (rota própria, barra do app, breadcrumb).
2. **É conteúdo que se lê ou consulta, com mais de um assunto na tela?** Então é **página**, mesmo que seja curto.
3. **É uma decisão curta sobre o que já está na tela (confirmar, nomear, enviar um e-mail, ajustar valores)?** Então é **diálogo**: no máximo dois campos, ações no rodapé, fecha com Esc e clique fora, devolve a pessoa ao mesmo ponto.
4. **É só avisar que algo aconteceu, sem decisão?** Então é **toast** (se a tela continua) ou **mensagem no bloco** (se o problema está num campo ou num bloco específico).

Consequências práticas:

- Diálogo **nunca** tem conteúdo longo, lista extensa, histórico ou impressão. Se o conteúdo passa de uma dobra, vira página.
- Diálogo é sempre rota também (`?dialog=...`), para voltar pelo histórico e compartilhar link, mas continua sendo camada sobre a tela, não destino.
- Página tem barra do app, breadcrumb quando está dentro de grupo/lote, e não fecha com Esc.
- Se um diálogo precisa de "ver mais" para caber, o certo é página: foi o caso do Dossiê, que saiu de diálogo para rota.
- Se uma página tem só um bloco curto e nenhum link próprio, provavelmente devia ser diálogo.

Mapa atual: **páginas** — Onboarding, Meus grupos, Grupo aberto, Lotes (Lista/cartões), Lote, Lote · Conferir, Dossiê, Meus lances, Importações, Vocabulário, Erro inesperado, Página não encontrada. **Diálogos** — Criar grupo, Editar grupo, Confirmar remoção, Convidar por e-mail, Ver e Editar premissas, Entrar com convite, Menu da conta. **Toasts** — grupo criado, entrada no grupo, convite enviado, convite recusado, alterações salvas.

## 17bo. Ritmo do cabeçalho do Dossiê

- O bloco de título estava comprimido: gap 4, título e subtítulo colados, e o bloco com largura fixa de 472 px (menor que o texto), o que quebrava o título em duas linhas com "SE" sozinho.
- Padrão: breadcrumb 11 px, 8 px de respiro, título 24 px com `lineHeight` 1.2, 6 px, subtítulo 12 px com `lineHeight` 1.5. O bloco ocupa a largura disponível (respeitando a coluna de meta à direita), e cada texto é `fixed-width` para quebrar por conta própria.
- Título de página não quebra por falta de espaço: se quebrar, a coluna está estreita demais.

## 17bn. Margem lateral das páginas

- Padrão único: **28 px** de respiro lateral no desktop e **20 px** no mobile, na barra do app e no conteúdo. A marca do cabeçalho e o título da página começam na mesma linha vertical.
- O Dossiê usava 56 px, o dobro das outras telas, e o título ficava desalinhado da barra. Corrigido para 28 px, com a mesma largura útil de Lote e Lista (1384 px em 1440).
- Conteúdo que precisa de mais respiro usa coluna interna (por exemplo, texto de leitura com largura máxima), não aumenta a margem da página.
- Não criar margens próprias por tela: se uma tela parece apertada, o problema está na coluna de conteúdo.

## 17bm. Dividir Lote entre Decidir e Conferir

- A coluna lateral do Lote tinha 14 blocos (valores, documentos, versões, alterações, cenários, débitos, comparáveis, matrícula, alertas, depois de arrematar, leilões simultâneos, verificações, checklist, negócio). Poluía e enterrava a decisão.
- Regra: **aba Decidir = decisão**. Só veredito, régua do negócio, teto do grupo com votos, próxima tarefa e, na lateral, o essencial: valores com classe, documentos e verificações.
- **Aba Conferir = dados**. Cenários, comparáveis, débitos, leitura da matrícula, alertas do edital, depois de arrematar, versões dos termos e alterações de membros pertencem a Conferir, não a Decidir.
- Bloco que serve às duas abas não é duplicado: fica em Conferir e a Decidir só referencia o número essencial.
- Aplicado nas telas de Lote em desktop (claro e escuro). Pendente: mover os blocos ocultados para as telas de Conferir e revisar o mobile com a mesma divisão.

## 17bl. Uma única contagem por lista

- Sobrou contagem no rodapé da tabela ("6 de 293 lotes") além da paginação. O rodapé agora só traz a nota do veredito, quando houver; a contagem existe apenas na linha da paginação.
- A paginação é o componente único `Paginação` / `Paginação mobile`: contagem e botão centralizados, 14 px entre eles. Não desenhar a linha à mão em cada tela — era a origem da divergência de alinhamento.
- Aplicado em Lista, Lista com filtros e Lotes em cartões, nos dois temas e tamanhos.

## 17bk. Papéis de admin

- Sim: admin pode promover outro sócio a admin. A ação fica na coluna de ações da tabela de sócios, como ícone `shield-plus` ("Tornar admin"), à esquerda da lixeira, apenas para quem já é admin.
- **Nunca ficar sem admin**: o último admin não pode ser removido nem se rebaixar. Promover antes de sair é obrigatório. O botão de rebaixar (`shield-minus`) só aparece quando existe outro admin.
- Admin não pode se remover do grupo sozinho; precisa transferir o papel ou pedir a outro admin.
- Promover é imediato, sem confirmação; rebaixar e remover pedem confirmação. Quem foi promovido recebe aviso no grupo e o selo `Admin` muda para ele na tabela de todos.
- Admin é papel de permissão, não de propriedade: o grupo não tem "dono" separado, e qualquer admin pode editar grupo, premissas, convites e membros.
- Registrar quem promoveu quem, com data, no histórico de alterações de membros.

## 17bj. Grupo é o centro do produto

- Decisão final: **tudo parte do grupo**, inclusive quem trabalha sozinho. Grupo é um grupo de uma pessoa, não um "modo solo".
- Onboarding leva a criar ou entrar em grupo; não há espaço pessoal, controle de espaços nem vocabulário alternativo. Um dicionário só: grupo, sócio, cota, voto, admin.
- O que muda é só a estrutura visível: com **1 membro**, cotas, votos, "quem limita" e convites pendentes não aparecem porque não há o que dividir; o convite fica disponível para quando fizer sentido. A partir de 2 membros esses blocos entram.
- `Sem grupo` continua existindo como estado de primeira execução e de quem saiu de todos os grupos, com "Criar grupo" e "Entrar com convite".
- Toda rota de dados exige `grupoId`; nenhuma tela de conteúdo funciona sem ele.
- Ao criar o grupo, as premissas padrão do sistema já entram preenchidas, para o veredito funcionar no primeiro lote.
- Consequência para a implementação: toda rota de dados exige `grupoId` no contexto; nenhuma tela de conteúdo funciona sem ele.

## 17bi. Cabeçalho e breadcrumb do Dossiê

- O Dossiê é página, então tem barra do app (marca, navegação, tema, avatar) em todas as telas, igual a Lote e Lista. Antes o desktop começava direto no título.
- Breadcrumb completo no topo, em caixa normal e 11 px: `Grupo Aracaju › Lotes › Lote 0231 › Dossiê`. Cada trecho é link; o último é o atual e não é clicável. Substituiu o rótulo em caixa alta "DOSSIÊ · LOTE 0231 · GRUPO ARACAJU".
- Ordem: barra do app → breadcrumb → título do lote → subtítulo com endereço e matrícula → meta de geração.
- No mobile: status bar, cabeçalho com voltar e breadcrumb curto (`Lotes › Lote 0231 › Dossiê`), sem a barra completa.
- Regra geral: toda tela que é página tem barra do app e breadcrumb. Diálogo não tem nenhum dos dois.

## 17bh. Etiquetas do cabeçalho do lote

- A fileira de etiquetas estava torta por dois motivos: a etiqueta "Fonte: CAIXA" e o link "Abrir no site original →" estavam aninhados dentro da etiqueta da praça, e as peças tinham alturas diferentes (22, 20 e 16 px).
- Padrão: todas as pílulas com 20 px de altura, raio 4, padding 0/8, texto 9,5 px; a etiqueta de fonte vira uma pílula igual às outras; o link de sair para a CAIXA fica solto na mesma linha, sem pílula.
- No mobile a fileira encurta em vez de quebrar: "2ª praça · 12/03" e "8/12" (sem "confirmados") e o link para o site original sai da fileira, porque já existe no bloco de origem.
- Nenhuma etiqueta envolve outra; se precisar caber mais informação, crie outra pílula.

## 17bg. Hierarquia de ações, o padrão fechado

- Botões que **criam ou registram algo** levam um `+` antes do rótulo: `+ Registrar lance`, `+ Registrar lote`. O ícone entra à esquerda do texto, 14 px, herdando a cor do rótulo, com 6 px de respiro. Não usar lápis nem outro ícone nesses botões: o ato é acrescentar algo novo, não editar. Aplicado nos 16 botões do canvas; `Criar grupo` passa a `+ Criar grupo` quando o componente de botão ganhar slot de ícone.
- **Um único botão primário por tela ou diálogo.** No formulário de novo lote, o primário é "Salvar". "Ler do link" é ação de apoio: outline, nunca preenchida.
- Rótulo do primário é o verbo, sem repetir o objeto: **Salvar**, não "Salvar lote"; **Salvar**, não "Salvar alvo do grupo" (o título/serviço já dão o contexto).
- Posição: numa linha, secundária à esquerda e principal à direita. No mobile empilhado, a principal fica embaixo.
- Em par de ações do mesmo grupo, as duas têm a **mesma largura** e a mesma altura. O `Filtrar` deixa de ser largo e o `Limpar` estreito: os dois dividem a linha em partes iguais (com 8 px entre eles), o que deixa claro que são um par e não que uma é mais importante pelo tamanho. A hierarquia vem do preenchimento, não da largura.
- **Cancelar é sempre outline**: transparente, contorno de 1 px (escuro #3C4547, claro #AAB5AC), raio 8, mesma altura da principal. Nunca preenchido com cinza, nunca só texto. Aplicado aos 28 botões de cancelar e às ações do novo lote.
- Ações de apoio do formulário ("Ler do link") usam o mesmo desenho de outline, com o mesmo raio e altura; só o primário é preenchido.
- No rodapé do formulário de lote, `Cancelar` e `Salvar` ficam alinhados à **direita**, com 14 px entre eles e a mesma altura de 36 px. Não centralizar nem alinhar à esquerda: a ação principal termina na margem direita da coluna do formulário.
- "Ler do link" é **bloco**: largura total da coluna, 38 px de altura, logo abaixo da área de texto. A ação conclui o que está acima dela (o texto colado), então acompanha a largura do campo; alinhar à direita deixaria uma ação solta ao lado de um campo largo.
- Não existe "primário discreto": se não deve competir, não é primário.

## 17bf. Componentes reutilizáveis e fidelidade

- Sim, componentes no canvas existem e são a forma de garantir que trocar em um lugar troca em todos: uma peça marcada como reutilizável (`reusable`) e instâncias (`ref`) nas telas. Alterar a peça muda todas as instâncias.
- A paginação era o caso mais divergente (contagem errada, botão preenchido, alinhamento à esquerda em "Lotes em cartões"). Virou o componente **Paginação** (desktop, em linha centralizada) e **Paginação mobile** (empilhada, 342 px), ambos com variantes de tema e a contagem sobrescrita por instância ("Mostrando 6 de 293 lotes").
- Regra: controle repetido em duas ou mais telas vira componente na `Biblioteca de componentes`; a tela guarda só a instância e o que é específico dela. Nada de cópia manual.
- Antes de finalizar uma tela, comparar com o componente equivalente: mesma altura, mesmo raio, mesmo rótulo, mesma ordem de ações. Divergência visual é bug de implementação.

## 17be. Um único alternador de visualização

- Existiam dois componentes: `Alternar visualização` (só ícones, 154 px) e `Alternar visualização tema` (com rótulos, 164 px). As telas de Lista usavam o de ícones, então "Cartões" não aparecia escrito em lugar nenhum.
- Ficou um só: `Alternar visualização`, com ícone e rótulo ("Tabela", "Cartões"). As 22 instâncias antigas foram trocadas e o componente de ícones só deve sobreviver como histórico.
- Regra: não manter duas variantes do mesmo controle com aparências diferentes. Um controle, um desenho, um texto.

## 17bd. Convites pendentes na tela do grupo

- A tabela de sócios mostra, abaixo dos que já entraram, um bloco **CONVITES PENDENTES** com e-mail, quando foi enviado e "ainda não aceitou". Assim a lista de pessoas do grupo não mente sobre quem está a caminho.
- Visível para todos os membros: saber quem foi convidado é informação do grupo. As ações ficam só para admin: **Reenviar convite** (`rotate-cw`) e **Cancelar convite** (`x`, em vermelho), com tooltip, 26 px cada. Sócio vê o bloco sem ações.
- Cancelar convite remove a pendência na hora, com confirmação; reenviar não duplica o convite, só remarca a data de envio.
- Se não houver pendências, o bloco não aparece. Não usar linha vazia nem "nenhum convite".
- No cartão mobile, o bloco entra no mesmo cartão, abaixo do último sócio, com os dois ícones à direita.

## 17bc. Layout do Grupo aberto

- O "buraco" à direita vinha da coluna fixa de 380 px com um único bloco (premissas), mais curto que a coluna principal.
- Composição atual: coluna principal com teto, sócios e métricas; coluna lateral com premissas e **revisões que faltam**, que é conteúdo útil e ocupa a altura restante. Decisões continuam na coluna principal.
- Regra: coluna lateral sempre tem pelo menos dois blocos e termina alinhada ao rodapé da principal; blocos de dados não deixam área vazia maior que um bloco.
- Se a lateral ainda terminar antes, ela distribui o espaço entre os blocos em vez de acumular vazio no fim.

## 17bb. Papel no cartão de Meus grupos

- O cartão não marca mais "Atual" nem diz "você é admin/sócio" no texto. O papel vira **selo ao lado do nome do grupo**: `Admin` ou `Sócio`, no estilo de papel (contorno, sem preenchimento, maiúsculas pequenas).
- O cartão inteiro é a ação de abrir o grupo: sem botão "Abrir". A área toda é clicável, com cursor de link, hover que eleva a superfície e anel de foco de 2 px; o cartão é um link com nome acessível ("Abrir Grupo Aracaju").
- Motivo: papel é atributo do grupo, então fica junto do nome; "Atual" competia com essa informação e repetia o subtítulo.
- A linha de informação fica só com fatos do grupo: sócios, lotes e situação da importação ("3 sócios · 293 lotes · importação hoje, 06:00").
- Qual grupo é o atual continua identificável pelo nome do grupo na barra e pelo contexto do quadro, não por etiqueta no cartão.

## 17ba. Validação de campo

- Toda mensagem de validação começa com o verbo, no imperativo, e diz o que fazer: **Informe** o nome do grupo; **Informe** um e-mail válido; **Informe** o link de origem. Não usar "Falta…", "Campo obrigatório", "Erro:" nem caixa alta.
- Segunda frase só quando acrescenta consequência: "Informe o link de origem. Sem ele, o dado não pode ser conferido." Nunca repetir o nome do campo que já está no rótulo.
- **Erro ocupa o lugar da dica.** O campo tem uma única linha de apoio abaixo da caixa: mostra a dica em repouso e a mensagem de erro depois da validação. As duas nunca aparecem juntas, e a dica volta quando o erro some. Se a dica for essencial para corrigir (formato, máscara), ela entra no próprio texto do erro: "Informe o CEP com 8 números."
- Mensagem de erro nunca fica só no tooltip nem só na cor: texto visível, borda do campo em vermelho e ícone de alerta dentro da linha.
- Erro aparece ao sair do campo (blur) ou ao tentar enviar, não a cada tecla. Depois que o campo tem erro, revalidar enquanto digita.
- Acessibilidade: `aria-invalid="true"` no campo, `aria-describedby` apontando para a linha de apoio (dica ou erro), e `role="alert"` na mensagem quando ela troca para erro.
- Erro de ação ("Não foi possível enviar o convite") não é validação de campo: fica no bloco/diálogo, com ação de tentar de novo.

## 17az. Quando não usar diálogo

- Confirmação de uma ação que já aconteceu não vira diálogo, vira **toast**. Um diálogo com um único botão "Fechar" obriga a pessoa a clicar para continuar e não decide nada. Assim, "Convite enviado" passou a toast: "Convite enviado. A pessoa aparece como pendente até aceitar.", na posição padrão de toast.
- Regra: diálogo só quando há decisão (dois caminhos ou campo a preencher). Se a única saída é fechar, é toast (confirmação) ou mensagem no próprio bloco (erro que exige correção).
- Exceções que continuam diálogo sem ação de decisão: leitura longa com X ("Ver premissas") e documentos que a pessoa lê ou imprime; nesses casos o conteúdo é grande demais para um toast.
- Se um diálogo tiver **um só botão** e ele for uma ação real (tentar de novo, salvar, remover), fica alinhado à direita; no mobile, ocupa a largura toda. Se o único botão só dispensasse, ele não existe: fica só o X (ver 17az).
- Em "Erro ao convidar", o rodapé com um único botão foi removido em favor do X. A versão ideal é a mensagem inline dentro do diálogo de convite, com "Tentar novamente", porque a pessoa corrige o e-mail no mesmo lugar — pendência de tela, não de regra.

## 17ay. Marcadores de classe da informação

- Os quadrados chapados (verde, meio preenchido e vazio) foram substituídos por ícones com significado: `circle-check` para **confirmado**, `circle-half` para **não confirmado** e `circle-dashed` para **ausente**. Quadrado cheio não comunica classe, só cor.
- Cores: confirmado em verde (escuro #6FBF95, claro #2E6B4C), não confirmado em dourado (escuro #D8B87A, claro #8F600D), ausente em neutro (escuro #6F7873, claro #8A918F).
- Tamanho 12 px, alinhados ao centro da linha, com 8 px de respiro até o texto. Na legenda compacta o ícone fica na mesma linha do rótulo; na versão grande fica acima da descrição.
- Sempre acompanhados do termo escrito: cor e ícone sozinhos não explicam a classe.

## 17ax. Toast: posição, tempo e fechamento

- **Tom**: verde só para sucesso de verdade (criar grupo, entrar no grupo, salvar). Recusar convite é decisão consciente, não falha: usa toast neutro, com superfície, contorno neutro e ícone de informação. Vermelho fica para erro.
- **Posição**: desktop no canto superior direito, a 24 px da borda e 76 px do topo (abaixo da barra). Mobile na parte inferior, 20 px das laterais e acima da barra de abas. No mobile o topo é ocupado por título e ações, e o toast cobriria justamente o que a pessoa acabou de tocar.
- **Duração**: 4 s para confirmação simples ("Lance registrado", "Alterações salvas"); 8 s quando há instrução ou ação ("Convite recusado. Você pode aceitar depois pelo link do e-mail.", com "Desfazer"). Erros que exigem decisão não usam toast: viram mensagem no próprio bloco ou diálogo.
- **Fechamento**: sempre pode ser fechado, pelo X à direita; fecha também com Esc. Passar o mouse ou focar pausa a contagem. Um toast não bloqueia a tela nem rouba o foco.
- **Empilhamento**: no máximo 3 na tela, o mais recente no topo (desktop) ou acima dos anteriores (mobile), 8 px entre eles. A mesma mensagem repetida não empilha: reinicia o tempo.
- **Conteúdo**: uma frase, sem título, com ícone de estado à esquerda (check para sucesso, alerta para erro) e, opcionalmente, uma ação de texto à direita. Não usar toast para pedir confirmação.
- **Acessibilidade**: `role="status"` com `aria-live="polite"` para sucesso, `role="alert"` para erro; o fechamento é um botão com `aria-label="Fechar"`.
- Dentro de diálogos não se usa toast. O toast vive acima da página, não do diálogo: ele fica atrás do véu, fora do alcance do teclado enquanto o foco está preso no modal, e some antes de a pessoa terminar a tarefa. Se o diálogo continua aberto, a mensagem pertence ao próprio diálogo — linha de erro no campo ou aviso no bloco, acima das ações.
- Quando a ação fecha o diálogo (criar grupo, enviar convite, aceitar convite), o toast aparece depois do fechamento, na tela de destino. Nunca os dois ao mesmo tempo.

## 17aw. Vocabulário do veredito

- O termo oficial é **vale a pena**, não "compensa". Substituído nas 18 ocorrências (aviso de praça, motivo na linha e no cartão do lote).
- Concordância: "os lotes que valem a pena", nunca "que vale a pena".
- "Compensa na 2ª praça" vira "vale a pena só na 2ª praça", mantendo o "só" porque a ideia é de condição, não de aprovação total.

## 17av. Blocos de dados sempre em superfície

- "Métricas do piloto" estava solto no fundo da página, sem superfície. Nenhum bloco de dado (métricas, lista, tabela, premissas) fica solto: ele recebe superfície (`#171B1D` no escuro, `#FFFFFF` no claro), contorno de 1 px e raio 10.
- O mesmo vale para texto de apoio dentro de bloco: não usar o fundo da página como separador.
- Aplicado nos 44 blocos de métricas do piloto, em todas as telas.

## 17au. Nomes das áreas: Meus lances e Meus grupos

- Havia inconsistência: a navegação dizia "Grupos" e a tela dizia "Meus grupos"; "Meus lances" já era igual nos dois lugares. Padronizado em **Meus grupos** e **Meus lances**, na navegação, no título da tela, no menu e nos estados vazios.
- Motivo de manter o possessivo: as duas áreas mostram só o que é da pessoa, e o rótulo deixa isso explícito. Descartadas as formas curtas "Grupos" e "Lances", que sugerem catálogo geral ou lances de terceiros.
- Áreas de conteúdo coletivo continuam sem possessivo: Lotes, Triagem, Importações, Dossiê.
- Não abreviar na navegação só porque cabe menos: os rótulos usam o mesmo nome da tela. Em 9 px, "Meus grupos" cabe na barra inferior de 390 px.

## 17at. Organização do canvas por fluxo de uso

- As telas deixam de ficar em ordem de criação e passam a seguir o uso, com faixas de título na página "Telas — trabalho":
  1. **Entrada**: onboarding, página não encontrada, erro inesperado, sem grupo, convites, criação de grupo, meus grupos e ações de admin do grupo.
  2. **Lotes**: lista, lotes em cartões, lista com filtros, triagem e regras, novo lote e estados da leitura do link.
  3. **Lote e Dossiê**: Lote, aba Conferir, Dossiê.
  4. **Meus lances e Importações**.
  5. **Referência de design**: vocabulário, estados de interação, marca, tema, biblioteca de componentes e skeleton inteligente.
  6. **Skeletons**.
  7. **Painéis de filtro**, um por tipo de imóvel.
- Cada linha mostra a mesma tela nas quatro variações, na ordem desktop escuro, desktop claro, mobile escuro, mobile claro. Sem colisão entre quadros.
- Ao criar tela nova, colocá-la na faixa do seu fluxo, não no fim do canvas.

## 17ar. Duplicatas removidas do canvas

- Encontrados 16 protótipos duplicados na página de trabalho: `Grupo` (4) e `Grupo simulado` (4), ambos substituídos por `Grupo aberto`; e os skeletons `Skeleton Grupo` (4) e `Skeleton Grupo simulado` (4), substituídos por `Skeleton Grupo aberto`. Movidos para a página de arquivo, sem apagar.
- Os nomes `Quadro` foram corrigidos para `Triagem` (4 telas e 4 skeletons). A decisão de renomear existia, mas o canvas ainda dizia Quadro.
- Regra contra duplicata: uma tela, um nome e quatro variações (desktop/mobile × claro/escuro). Estado diferente é sufixo do mesmo nome (ex.: `Grupo aberto — sócio`), nunca uma tela nova com nome antigo.

## 17aq. Biblioteca de componentes no canvas

- As peças reutilizáveis ficam na página de trabalho, num quadro "Biblioteca de componentes", em vez de escondidas no arquivo. Cada peça tem rótulo com o nome e mantém instâncias conectadas nas telas.
- Peças na biblioteca: Botão, Badge Situação, Badge Veredito, Card Lote, Foto do imóvel, Barra de abas, Status Bar, Toast, Tooltip, Submenu Grupos, Alternar visualização e Barra do app; mais as novas Campo, Paginação, Linha da tabela e Estado vazio, todas com variantes de tema.
- Regra de montagem: a tela compõe peças da biblioteca, não desenha cópias soltas. O que é repetido três vezes ou mais vira peça; o que é único da tela fica na tela.
- O mapa do produto segue a mesma lógica de lego: peças (átomos) → blocos (cabeçalho, tabela, cards, painel de filtros, diálogo) → telas. Alterar a peça deve refletir em todas as telas; se uma tela precisa de algo diferente, isso vira variante, não cópia.

## 17ap. Skeleton como componente paramétrico

- Em vez de um skeleton desenhado por tela, um componente único que recebe a forma do conteúdo: variante (`tabela`, `cards`, `quadro`, `documento`, `formulario`), número de linhas, número de colunas, tema e espaçamento. Ele gera os blocos no tamanho que recebe (`scripts/skeleton.js`).
- O skeleton não adivinha o conteúdo: recebe a mesma descrição de forma que o componente real usa (quantas linhas, quantas colunas, se tem imagem). Assim os dois não divergem e a troca não causa salto de layout.
- Onde há dado conhecido antes da resposta (número de colunas, existência do cabeçalho), passar já; nunca inventar números de negócio no skeleton, como totais ou contagens.
- Referência desenhada em "Skeleton inteligente — exemplos", com as quatro variantes principais, na página "Telas — trabalho".

- Auditoria de cobertura: toda tela existe nos quatro formatos, sem lacuna de tamanho ou tema. Única diferença intencional é `Triagem com regras`, modal no desktop e sheet no mobile; não criar a versão do outro tamanho. `Lote — aba Conferir — 1440` (claro e escuro) foi criada nesta rodada, com skeleton, fechando a última lacuna.
- Toda tela de conteúdo tem skeleton em desktop/mobile e claro/escuro: Lista, Lote, Lote — aba Conferir, Lotes em cards, Lista com filtros, Triagem (colunas), Triagem com regras (modal e sheet), Grupo aberto (inclusive a visão do sócio, que usa a mesma estrutura), Grupo simulado, Meus grupos, Sem grupo, Importação, Meus lances, Dossiê, Vocabulário, Onboarding, Novo lote e Erro inesperado.
- Diálogos e estados sobrepostos (Criar grupo, Editar grupo, Confirmar remoção, convites, leitura do link, mensagens de erro) não têm skeleton próprio: eles aparecem sobre a tela de base, que já mostra o skeleton enquanto carrega. Os quadros de "Estados de interação" são referência visual, não tela do produto. Na organização do canvas, os skeletons ficam em quatro linhas logo abaixo de "Marca — martelo", "Tema: claro e escuro" e das galerias "Estados de interação", formando a área do sistema visual. Preservar a navegação e substituir apenas o conteúdo ainda indisponível por blocos neutros de tamanho semelhante ao layout final; não mostrar dados fictícios como se fossem reais.
- Skeleton aparece enquanto os dados iniciais daquela região são buscados. Ao concluir, substituir pelo conteúdo, estado vazio ou erro conforme o resultado. Não usar skeleton durante uma ação pontual como "Salvar" ou "Filtrar": nesse caso, manter o conteúdo anterior visível e mostrar um indicador de carregamento no botão. O rótulo original permanece ("Salvar" continua "Salvar"); não trocar por "Aguarde". Impedir acionamentos repetidos enquanto a operação está em andamento.
- Evitar animação excessiva; se houver shimmer, respeitar preferência por movimento reduzido. Texto acessível de carregamento deve existir na implementação, ainda que os blocos não exibam texto visual.

## 17ae. Alinhamento de campos numéricos

- Regra geral, em tabela, card, lista, resumo, diálogo ou campo de formulário: todo valor numérico é alinhado à direita. Isso inclui dinheiro, percentual, área, quartos, banheiros, vagas, andar, meses, placares de votos ("3 de 3") e contagens. Rótulos, títulos e dicas ficam à esquerda; o alinhamento à direita vale para o valor e para o cabeçalho da coluna numérica correspondente.
- No mobile, manter a mesma grade de colunas do desktop sempre que a largura permitir; quando o cartão empilhar linhas, a coluna numérica continua na mesma posição relativa e alinhada à direita, com o rótulo também à direita. Não alinhar números à esquerda por falta de espaço: reduzir texto ou quebrar linha.
- Não tratar identificadores como números calculáveis: CEP, telefone, CPF/CNPJ, número de lote e código ficam alinhados à esquerda, preservando a leitura da máscara. Número de endereço também fica à esquerda por ser parte textual do endereço, não uma medida.
- Em todos os campos editáveis de premissas, colocar a unidade fixa no rótulo, nunca dentro do valor: Retorno sobre o custo (%), Preço de venda estimado (% da avaliação), Meses até a venda, Reforma (R$/m²), Comissão do leiloeiro (%), ITBI (%), Escritura e registro (R$) e Corretagem (%). Os inputs recebem apenas números formatados e alinhados à direita. Para leitura/resumo, exibir o valor com unidade (por exemplo, "R$ 200/m²" e "3,00%"). A regra vale para os dois temas e para desktop/mobile.

## 17ad. Organização atual do documento

- O arquivo .pen tem somente duas páginas: "Arquivo — telas e pesquisa" (telas antigas, fontes, pesquisa, índice, notas e componentes legados) e "Telas — trabalho" (protótipos em evolução, marca e tema). As antigas páginas "Knockdown" e "Telas" foram esvaziadas e removidas sem excluir seus quadros; marca e tema foram trazidos à página de trabalho.
- Referências anteriores neste histórico a "Telas — escuro", "Página 1 — telas antigas", "Knockdown" e "Telas" descrevem nomes e organização da época, não páginas adicionais atuais. Componentes legados permanecem no arquivo porque instâncias da página de trabalho podem referenciá-los.

## 18. Pendências

### Telas criadas nesta rodada

- `Busca sem resultado` — **estado da lista**, não modal: a tabela some e o vazio ocupa o lugar dela, com termo, explicação e "Limpar busca". Não há dados visíveis atrás do aviso, e paginação e legenda também somem. Vale para desktop e mobile.
- `Ordenar lotes` — menu com cinco ordens e a atual marcada (mais perto da praça é o padrão). Opção não escolhida **não usa ícone**: só a atual leva check, as outras reservam 14 px vazios. Nunca usar ícone com nome vazio — o canvas e a implementação desenham um símbolo de interrogação no lugar.
- `Seleção múltipla` — barra no topo com contagem, "Classificar" (primário), "Arquivar" e "Desmarcar". O que cada um faz:
  - **Classificar**: abre o menu de etapas da triagem (Descobriu, Em análise, Diligência, Pronto para lance, Lance dado) e aplica a etapa escolhida a todos os selecionados de uma vez. Fecha a seleção, atualiza as colunas e mostra toast com "Desfazer". Não muda veredito nem premissa.
  - **Arquivar**: tira os lotes da lista e do quadro sem apagar nada; ficam recuperáveis em `Ver arquivados`. Sem confirmação, com toast e "Desfazer" por 8 s, porque é reversível.
  - **Desmarcar**: sai da seleção, desmarca tudo e volta à barra normal. Não altera lote nenhum. Rótulo mudou de "Cancelar" para "Desmarcar": cancelar sugere desfazer ação, e aqui só se encerra a seleção.
- Como se entra na seleção: checkbox na linha (desktop) ou toque longo no cartão (mobile); o cabeçalho da tabela oferece "Selecionar os 293". Shift+clique seleciona intervalo no desktop. No desktop tudo numa linha, contagem à esquerda e ações à direita; no mobile a barra empilha (contagem em cima, ações em linha abaixo, em largura total). Nunca dividir a mesma linha entre texto e três botões em 390 px.
- Cabeçalho de tela mobile com ação e avatar: 16 px entre o botão e o avatar, para o círculo não encostar na cor de ação.
- **Ação principal não fica ao lado do título no mobile.** O cabeçalho empilha: título (com o avatar à direita), contexto ("5 registros · …") e, abaixo, a ação em bloco de largura cheia (`Registrar lance`). Antes o botão dourado e o avatar disputavam a mesma linha de 350 px e o título quebrava. No desktop a ação continua à direita do título.
- `Cancelar lance` — diálogo que explica que o registro continua no histórico. Duas saídas explícitas: **Voltar** (secundária, outline) e **Cancelar lote** (destrutiva, em vermelho). O verbo do botão nomeia o objeto, então não se confunde com o ato de fechar o diálogo; por isso existe "Voltar" e não um segundo "Cancelar". Sem X quando há rodapé de ações.
- `Sem conexão` — faixa no topo com "Tentar de novo", mantendo dados salvos na tela. A mensagem ocupa a largura disponível e a ação fica fixa à direita, com 12 px de respiro; no mobile o texto encurta para "Sem conexão. Dados salvos." Em nenhuma largura o texto encosta na ação.
- A faixa encosta no cabeçalho e **empurra o conteúdo**: 44 px de altura e um espaço de 44 px antes do conteúdo. Conteúdo não pode começar no mesmo pixel em que a faixa termina, nem a faixa cobrir o cabeçalho fixo.
- `Sessão expirada` — diálogo com "Entrar com Google" e promessa de preservar o preenchimento.
- `Termos e privacidade` — página de leitura com cinco blocos, versão e data. Chega-se por **Menu da conta → Termos e privacidade** (ícone `file-text`), antes de `Sair`; e pelo rodapé da página de login, para quem ainda não entrou. Não entra na navegação principal.
- `Exportar dossiê` — diálogo com opções do que incluir e "Gerar PDF".
- Convite por link **não é uma tela própria**: cai no mesmo diálogo `Entrar com convite`, que já lista os convites pendentes. O convite do link aparece em primeiro, destacado, com a mesma ação de aceitar e recusar. Duas telas quase idênticas para o mesmo ato geram divergência de texto e de comportamento.
- Sem sessão: o link abre o login primeiro; depois de entrar, o mesmo diálogo aparece com o convite no topo. Nunca pedir Google para quem já está autenticado.
- `Acesso restrito` — aviso para quando o link é de uma ação de admin. Explica a permissão, nomeia quem pode liberar, e **só tem o X**: fechar devolve à tela anterior, que é o grupo. Sem botão no rodapé, para não duplicar a saída.
- Quando isso aparece: só em **acesso por link direto** (endereço de convidar/editar colado ou favoritado), ou quando o papel da pessoa **muda com a tela aberta** (deixou de ser admin e a ação estava visível). No uso normal a ação restrita simplesmente não é exibida, e não há diálogo de permissão.
- Não usar diálogo modal para isso: é um destino bloqueado, então é página. Na mudança de papel mid-sessão, avisar com toast ("Seu papel agora é sócio") e atualizar a tela, sem levar a pessoa para esta página.

### Concluído nesta rodada

- **Skeletons completos**: também para `Acesso restrito`, `Arquivados`, `Classificar em massa`, `Editar lote registrado`, `Renomear grupo`, `Convite com erro de entrega`, `Papel alterado`, `Importações em cartões`, `Lista com filtros em cartões` e `Exportar dossiê`. Removido um skeleton duplicado de `Busca sem resultado`.
- Pendência de cobertura conhecida e intencional: `Triagem com regras` é modal no desktop e sheet no mobile, então cada skeleton existe só no seu tamanho.
- **Cartões**: `Importações em cartões` e `Lista com filtros em cartões`, nos quatro formatos.
- **Skeletons**: `Seleção múltipla`, `Sem conexão`, `Sessão expirada`, `Termos e privacidade`, `Meus lances em cartões`, `Busca sem resultado` e `Ordenar lotes`, nos quatro formatos.
- **Fluxos**: `Arquivados` (com Desarquivar), `Classificar em massa` (menu de etapas), `Editar lote registrado` (faixa de edição + Salvar alteraçıes), `Renomear grupo` (diálogo), `Convite com erro de entrega` e `Papel alterado` (aviso inline ao virar sócio).
- **Design system**: componentes `Botão com ícone` (tema × tamanho, com `+`) e `Ícone de ação` (tema × repouso/hover/pressionado), ambos na biblioteca.
- Pendências que restam são de conteúdo do produto, não de protótipo: números definitivos de premissas em cada lote e conexão dos estados ao fluxo real.

### Ligações de fluxo (o que dispara cada estado)

| Estado | Dispara quando | Volta para |
| --- | --- | --- |
| `Busca sem resultado` | a busca não retorna nenhum lote | lista completa ao limpar a busca |
| `Ordenar lotes` | toque em Ordenar | lista mantendo a ordem escolhida |
| `Seleção múltipla` | primeiro lote marcado | barra normal ao desmarcar todos |
| `Classificar em massa` | Classificar com 1+ selecionados | lista atualizada, toast com Desfazer |
| `Arquivados` | Ver arquivados na seleção ou no menu da lista | lista ao desarquivar |
| `Cancelar lance` | ação de cancelar no lance | Meus lances atualizado, com o registro marcado como cancelado |
| `Editar lote registrado` | Editar no Lote | Lote atualizado, com autor e data no histórico |
| `Renomear grupo` | Renomear no seletor ou em Editar grupo | cabeçalho e convites com o novo nome |
| `Acesso restrito` | link direto de ação de admin, ou papel alterado com a tela aberta | tela anterior ao fechar |
| `Papel alterado` | o próprio papel mudou durante a sessão | mesma tela, sem ações de admin |
| `Convite com erro de entrega` | o e-mail do convite volta | bloco de convites, com Reenviar |
| `Sem conexão` | falha de rede com dados em cache | remove a faixa ao reconectar |
| `Sessão expirada` | 401 em qualquer requisição | tela anterior depois de entrar de novo |
| `Exportar dossiê` | ação Exportar no Dossiê | Dossiê, com o PDF gerado |
| `Convite aceito`, `Convite recusado`, `Convite enviado`, `Grupo criado` | ação conclui e fecha o diálogo | tela de destino com toast |

### Auditoria de paridade (claro/escuro e desktop/mobile)

- **Tema**: cada tela tem par claro/escuro com a mesma estrutura. A única divergência encontrada foi um skeleton duplicado de `Busca sem resultado` (um com conteúdo herdado, outro vazio) — o duplicado foi removido. Fora isso, contagem de textos e componentes por tela bate entre os temas.
- **Controles por plataforma**: verificado que nenhuma tela 390 tem alternador de visualização e que toda lista desktop o tem, com o mesmo componente e a mesma posição (antes do primário).
- **Seletor de grupo**: presente nas 142 barras desktop e em 98 cabeçalhos mobile. As telas sem seletor são diálogos, estados sobre a tela, onboarding, vocabulário e erros — nesses casos ele não deve aparecer.
- **Desktop x mobile**: o mobile é versão condensada, nunca ausente de informação. Comparações de volume de texto não servem como diagnóstico porque contam também camadas desativadas (colunas escondidas do conferir, por exemplo). O que se aplica: mesma informação essencial, mesmo vocabulário, mesma ordem de ações.

### Situação atual do canvas

- Cobertura de telas e estados: completa para o que está documentado, nos quatro formatos. As únicas diferenças de tamanho são intencionais (modal desktop / sheet mobile).
- Auditoria de recorte: os 67 skeletons novos foram corrigidos (o conteúdo estava ao lado da barra, por layout horizontal herdado, e agora flui abaixo dela).
- **Varredura concluída: nenhum quadro com corte.** O que foi corrigido:
  - rótulos da régua (zero, teto, venda, lance) passaram a ter largura máxima da coluna em vez de 240 px fixos;
  - cards e vagas da Triagem no mobile passaram a `fill_container` e as colunas, a `fit_content`;
  - números dos passos do onboarding ficaram só com o dígito, já que o título do passo diz o resto;
  - corpo do formulário de novo lote e o de editar lote ganharam altura `fit_content`;
  - nomes nos cartões de arquivados passaram a quebrar linha;
  - o skeleton duplicado de busca foi removido.
- Regra que ficou: largura fixa em texto longo é a causa mais comum de corte; usar `fixed-width` + `fill_container`, ou largura máxima da coluna.
- Trabalho que não é de protótipo: fechar os números reais (avaliação, desconto, dívidas, aportes), implementar a navegação e ligar os estados ao fluxo.

### O que ainda falta prototipar

**Telas de dado sem versão em cartões**
- `Importações` tem alternador no desktop, mas não existe a visão em cartões.
- `Lista com filtros híbridos` não tem cartões desenhados (só a lista).

**Estados sem skeleton**
- Telas de conteúdo criadas nesta rodada ainda não têm skeleton: `Meus lances em cartões`, `Busca sem resultado`, `Ordenar lotes`, `Seleção múltipla`, `Sem conexão`, `Sessão expirada`, `Termos e privacidade`. As demais sem skeleton são diálogos, toasts ou referência de design, que não precisam.

**Fluxos sem protótipo**
- `Arquivados`: lista dos lotes arquivados e ação de desarquivar (citada em Seleção múltipla).
- Triagem em massa: menu de etapas aberto, com a confirmação do que vai mudar.
- Edição do lote já registrado (fora do lance): abrir o formulário preenchido e salvar alterações.
- Renomear o grupo fora do diálogo de editar (hoje só por Editar grupo).
- Convite pendente com erro de entrega (e-mail devolvido), no bloco de convites.
- Permissão negada **inline** no bloco, quando o papel muda com a tela aberta.

**Do design system**
- Variantes de tema para o alternador já existem; faltam variantes de tema para o componente de botão com ícone `+`, e os estados hover/pressionado dos ícones de ação da tabela.

### Lacunas de tela (não desenhadas)

- Nenhuma das lacunas anteriores ficou em aberto: todas ganharam protótipo nesta rodada (ver lista acima) e decisão registrada em 17ca.
- Falta apenas ligar os estados ao fluxo real: a barra de seleção entra ao marcar o primeiro lote, e o menu de ordenação abre pelo controle à direita do título.

### Decisões de produto

- **Fechadas nesta rodada** (seção 17ca): as oito premissas, as cinco faixas do veredito, a fórmula do teto por praça, os campos obrigatórios do novo lote, os limites da importação, a retenção/exclusão e as três notificações permitidas.
- **Dependem de dado real, não de decisão**: avaliação da CAIXA, desconto e comissão por praça, dívidas que ficam com o arrematante e a soma dos aportes de cada grupo. Com essas quatro entradas a fórmula fecha qualquer lote; sem elas, valor em tela é exemplo.
- **Dependem de implementação**: ligar os estados ao fluxo real, a navegação entre rotas e o comportamento de cada ação descrito no mapa de ligações (seção anterior).

- Auditoria da página de trabalho "Telas — escuro": há protótipos de Entrar com convite, aceitar convite e convite aceito; Convidar por e-mail, e-mail inválido, convite enviado e erro ao convidar; Ver e Editar premissas; Criar grupo com nome obrigatório e Grupo criado (grupo aberto com toast); leitura do link (sucesso/falha/sem dados) e submenu Grupos vazio. Há também quadros de referência para estados padrão, hover, foco, pressionado e carregamento de controles, além de toast de sucesso. Esses estados foram desenhados em desktop/mobile e claro/escuro. São protótipos estáticos: navegação, validação, envio de convites e extração do link ainda dependem de implementação. Os quadros de estados são referência visual, não componentes interativos conectados.
- "Entrar com convite" não é formulário de código. Com convite pendente, mostra o convite: nome do grupo, quem convidou, quantidade de sócios e quando foi enviado. As duas ações ficam como ícones lado a lado no canto superior direito do cartão do convite: check verde para aceitar e ícone de proibido para recusar, 30 px cada, com tooltip ("Aceitar convite" e "Recusar convite"). Não usar botões de texto nem rodapé de ações nesse cartão. Sem convite, mostra a mensagem de nenhum convite encontrado e o X para fechar. Ao aceitar, o convite vira o grupo atual e a pessoa vai direto para a tela "Grupo aberto" desse grupo, com o toast "Você entrou no Grupo Aracaju."; não pedir confirmação extra nem mostrar tela intermediária. Enquanto a aceitação corre, o ícone de check mostra carregamento e recebe bloqueio para evitar toque duplo. Ao recusar, o convite sai da lista imediatamente, sem diálogo extra, e aparece o toast "Convite recusado. Você pode aceitar depois pelo link do e-mail."; a recusa não apaga o link recebido nem bloqueia novo convite do admin. A pessoa pode ter mais de um convite: nesse caso, listar todos com a mesma ação por convite. O estado de convite aceito é o próprio "Grupo aberto" com toast; não existe tela intermediária "Convite para Grupo Aracaju" com botões de texto. "Convidar por e-mail" pede o e-mail do convidado e prevê convites pendentes. As oito premissas exibidas são valores ilustrativos baseados nos padrões do sistema; confirmar quais oito devem compor a lista definitiva antes da implementação.
- "Ver premissas" é leitura; "Editar premissas" mostra cada valor dentro de um campo de entrada editável. O rodapé da edição traz "Cancelar" à esquerda e "Salvar" à direita no desktop; no mobile, "Cancelar" acima e "Salvar" abaixo. No tema claro, o texto de "Salvar" é branco sobre verde escuro.
- A leitura do link distingue sucesso com sugestões atribuídas ao link, falha de acesso com alternativa de colar texto, e leitura concluída sem valores encontrados. Falha não é ausência de dados. Sem grupo, o submenu Grupos oferece "Entrar ou criar grupo". Não presumir que Lotes ou Triagem exigem participação em grupo: os estados "Lotes precisa de um grupo" e "Triagem precisa de um grupo" foram removidos por não haver regra confirmada. Definir separadamente o que cada área mostra sem grupo, se necessário.

- Confirmar o admin inicial do grupo (Rafael ou Ana).
- Confirmar o máximo da faixa da régua (R$ 135.000 é o preço de venda estimado).
- Confirmar a página de vocabulário e os termos que entram nela (seção 16).
- Horário dos registros: só o lance 0188 tem horário (14:22). Os outros lances mostram só a data. Confirmar se o horário é obrigatório.
- Telas desktop e as versões claras "Lista — 360" e "Lote — 360" ainda não usam os componentes novos.
- Listas e lote mobile (escuro) ainda têm partes copiadas, que deveriam virar componentes.
- Aplicar reticências e tooltip nos textos longos das telas mobile (ainda não aplicado).
- Definir a regra de "Ação:" nas camadas para todos os botões e links.
- Aplicar a etiqueta "Fonte: CAIXA" e os botões "Verificar matrícula" e "Verificar débitos" no Lote.
- Transformar os quadros de referência dos estados de interação em variantes reais dos componentes. Não tratar os exemplos estáticos como componentes implementados.
- Transformar o exemplo estático de toast de sucesso em componente reutilizável e definir estados de erro e duração (seção 13).
- Revisar a legenda da lista: o usuário achou que ela estava estranha, e o ajuste ainda não foi definido (pontos coloridos, texto ou espaçamento).
- Definir o estilo do tooltip, e como ele aparece no canvas (nota ao lado ou componente).

## 19. Histórico de decisões

Registro em ordem cronológica das decisões mais recentes. Cada item aponta para a seção onde a regra está.

- 2026-12-09: a aba "Quadro" virou "Triagem" em todas as telas (seções 4, 6 e 15).
- 2026-12-09: a aba "Importação" virou "Importações", no mobile e no desktop (seção 4).
- 2026-12-09: "quinhão" foi normalizado para "cota" em todo o app e no documento (seção 16).
- 2026-12-09: o martelo de "vale a pena" virou o componente "Ícone leilão", em 16px e 24px, com cabeça em 80% (seção 7).
- 2026-12-09: a pedido do usuário, o martelo voltou a ser o ícone Lucide `hammer`, e o componente "Ícone leilão" foi removido (seção 7).
- 2026-12-09: alinhamento ícone com texto. A base do ícone fica na linha de base. Ícones de 10px nos textos pequenos (com 1px embaixo) e de 22px nos textos grandes (com 6px embaixo) (seção 7).
- 2026-12-09: cores dos vereditos aplicadas em texto e ícone, nos dois temas (seção 7).
- 2026-12-09: proposta de "faltam dados" em dourado, pendente de aprovação (seção 7).
- 2026-12-09: rótulos da barra inferior reduzidos para 9px, para caber "Meus lances" e "Importações" com folga (seção 4).
- 2026-12-09: a aba "Grupo" virou "Grupos", com submenu de grupos no mobile e no desktop (seção 4).
- 2026-12-09: botão principal no escuro passou a ser dourado, e a marca do cabeçalho também (seção 3).
- 2026-12-09: badges e vereditos ganharam espaço entre ícone e texto, e o ícone fica na linha de base (seção 7).
- 2026-12-09: ícone de veredito voltou para o martelo do Lucide, sem haste (seção 7).
- 2026-12-09: fonte única Archivo em todo o app (seção 2).
- 2026-12-09: colunas de dinheiro alinhadas à direita nas tabelas (seção 8).
- 2026-12-09: campo da régua sem unidade e com faixa no lugar do + e - (seção 11).
- 2026-12-09: tudo que é ação ou link é clicável na área inteira (seção 12).
- 2026-12-09: documentação da importação, da lista, do lote, do dossiê e do onboarding (seções 14 e 17).
