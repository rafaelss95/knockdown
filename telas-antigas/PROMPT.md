Desfaça a interface feita na madrugada de 10 de dezembro de 2026 e refaça as telas a partir do desenho original. É indispensável que o design fique diferente da interface que você vai desfazer. Não reconstrua a mesma barra, os mesmos estilos, o mesmo espaçamento, a mesma altura de controle nem a mesma cara. O resultado tem de parecer o desenho original, e tem de parecer outra interface em relação à que foi revertida.

O desenho original é o arquivo `telas-antigas.pen`, nesta pasta. Não abra o `.pen` como texto. Leia pelo Pencil: quadros, posições, tamanhos, cores, letras, raios, espaços e o texto de cada tela. Se aparecer um JSON do mesmo desenho, ele existe apenas porque o `.pen` foi convertido para caber num prompt. Esse JSON não é um formato novo, não é uma API e não é um pedido para reinterpretar o desenho. É o mesmo `.pen`. Quando a documentação e o desenho discordarem na aparência, vale o `.pen`.

Nesta pasta estão o HANDOFF.md, o DECISOES.md, as imagens e o restante do pacote. Leia esses arquivos daqui. Eles valem para regra de produto, rota, token e decisão. Não procure o pacote em outro lugar.

Repositório: este repositório, na branch `main`
GitHub: git@github.com:rafaelss95/knockdown.git
Fuso: America/Maceio
A árvore boa, antes dessa interface, é o commit 071d298 (feat(comparables): record listings near the lot and suggest the sale price), de 9 de dezembro de 2026, 17:53.

A main publicada está limpa e alinhada com a origem, na ponta 6d105f7. Desfaça só estes cinco commits. Eles são a interface que não serviu, do mais novo ao mais antigo:

- 6d105f7 feat(client): open the record reading and the debt list
- 29d6239 fix(client): match field size and quiet dialog close
- b96d9fe feat(client): add a group member by email
- dbac93d feat(client): record a bid from the screens and color a loss
- 9bfc7e7 feat(client): rebuild the interface and park the old one in legacy

Não apague 071d298 nem nada anterior. Isso é produto de verdade: comparáveis, diligência, custos, cenário e veredito. Não apague documentação de produto, servidor, banco, migração nem teste que não seja só dessa interface. Não apague esta pasta `telas-antigas`.

A pasta `legacy` fica. Ela nasceu em 9bfc7e7 e guarda a interface anterior, com cerca de 109 arquivos em `legacy/client` (screens, parts, api, public) e `legacy/tests-client`. O revert apaga essa pasta, porque ela não existe em 071d298. Isso não pode acontecer. Antes do revert, copie `legacy/` para fora do repositório. Depois do revert, coloque a mesma pasta de volta, byte a byte, no mesmo lugar. Mantenha em `knip.json` o ignore de `legacy/**`. Sem esse ignore, a checagem quebra ou passa a cobrar código arquivado. Não edite os arquivos de `legacy/`. Não mova a interface nova para `legacy/`. Não apague `legacy/` num commit posterior. A interface nova volta para `source/client`. `legacy/` é arquivo morto da interface antiga e permanece na `main`.

Como desfazer: não use git reset, nem --hard, nem force-push. A pasta de trabalho tem de estar limpa. Confira com git status. Salve a cópia de `legacy/`. Então desfaça os cinco de uma vez, do mais novo para o mais antigo:

git revert --no-commit 071d298..HEAD

Recoloque `legacy/` e confira o ignore do knip. Se houver conflito, pare e resolva. Não troque para reset. O commit desse desfazer é:

git commit -m "revert(client): drop the overnight interface rebuild"

A árvore desse commit, comparada com 071d298, só pode diferir pela pasta `legacy/`, pelo ignore do knip que a mantém, e por esta pasta `telas-antigas` se ela já estiver na `main`. O restante volta ao que era em 071d298.

Pode ir commitando na `main` sempre, a cada pedaço que fechar, sem pedir licença. Push normal por SSH, para git@github.com:rafaelss95/knockdown.git main. Sem pull request, sem deploy e sem force-push. O único desfazer da interface da madrugada é o revert acima. O que vier depois entra em commits novos na `main`. O site publicado não muda com commit nem com push. Não publique.

Stack que fica: TypeScript, Cloudflare Worker, D1, Cloudflare Access, Solid 2.0. Node >=22.23.5 e <23. Sem Next.js, sem Tailwind, sem MUI, sem Ant Design, sem shadcn. A seção 3 do HANDOFF, se falar em Next.js, Tailwind, Postgres ou login do Google, não se segue. Não crie outro repositório. Não mova a árvore. A interface vive em `source/client`, onde já vivia antes de 9bfc7e7: rotas, telas e textos. Servidor, regra de negócio, banco e migração ficam onde estão.

Leia antes de desenhar, nesta ordem:

1. AGENTS.md do repositório
2. docs/coding-standards.md
3. docs/product-requirements.md
4. docs/architecture.md
5. docs/decisions.md
6. telas-antigas/HANDOFF.md, em especial a seção 4, os tokens, e as seções 8 e 9
7. telas-antigas/DECISOES.md, só quando uma regra da seção 9 estiver ambígua ou brigar com o código
8. telas-antigas/telas-antigas.pen, quadro por quadro, pelo Pencil

Fidelidade, medida no `.pen`, sem arredondar:

- Barra, título, seletor de grupo, abas, avatar, marca, ícones, cores, letra, peso, raios e espaços saem do quadro. Não saem de uma frase do HANDOFF.
- Tokens da seção 4 do HANDOFF entram como variáveis de CSS, sem renomear e sem arredondar. Quando o quadro e o token discordarem num pixel de uma tela, vale o quadro.
- Mobile first: desenhe e confira em 390, depois em 1440.
- No celular, alvo de toque de 44 px só onde o quadro não desenhar o controle menor. Botão, ícone e seletor de grupo ficam na altura que o quadro mostrar. A interface da madrugada errou ao esticar tudo para 44 px.
- Ícone de ação no tamanho do quadro.
- Movimento de 120 a 200 ms, ease-out. Aperto em até 80 ms. prefers-reduced-motion desliga o movimento. Sem pulo de layout.
- Um botão preenchido por grupo. Os outros da mesma região ficam secundários.
- Diálogo que só fecha tem o X sem contorno e sem fundo. Não tem botão Fechar embaixo.
- O que a API não manda fica marcado como exemplo, com isExample, e não se apresenta como dado real.
- Tabela e cartões persistem no localStorage. Filtro fica na URL. Seleção múltipla fica só na memória.
- Não invente rota, campo, número nem texto que não esteja no quadro ou na API.

O que não repetir da interface revertida, porque não está no desenho: a palavra Knockdown com maiúscula como marca, o seletor grande escrito "Eu", o botão de tema, a barra inventada a partir da frase do documento, e o controle mais alto que o quadro. A marca é a do quadro, não um ícone genérico de martelo no lugar dela.

Telas, nesta ordem. Cada uma com carregando, vazio, erro, 390 e 1440, antes de passar para a seguinte:

1. Onboarding
2. Lotes
3. Lote
4. Dossiê
5. Meus lances
6. Importações
7. Meus grupos
8. Grupo

Não invente rota nem dado. O que a API não manda fica marcado como exemplo.

- Lance: POST /api/opportunities/:id/bids. Planejado grava direto. Dado simula com GET ?bid= e só confirma com isConfirmed true. Também já existem POST .../bids/:bidId/status, POST .../bids/:bidId/undo e GET /api/groups/:groupId/bids. A lista de lances devolve o número do leilão, não a data. Não peça rota nova de lance.
- Matrícula: POST .../record-reading. Não existe número de matrícula, nem tabela, nem PDF no servidor. O dossiê é JSON. PDF, se o produto pedir, é impressão do navegador.
- Débitos: POST .../debts e POST .../debts/:id/remove.
- Convidar: POST /api/groups/:groupId/members com { email }. A pessoa entra na hora. Não há e-mail, aceite, código nem link. Não prometa convite pendente.
- Entrar com convite: não existe código nem POST de aceite. Siga o que o quadro mostrar. Não invente a rota.
- Importar: só arquivo CSV, em POST /api/groups/:groupId/import/parts e POST .../import/finish. Não existe colar link de lista. Esse controle, se o quadro mostrar, fica exemplo e avisa que a importação é por arquivo.
- Editar grupo e aprovar outro teto: não existe rota. Não invente campo. Se o quadro mostrar o controle, ele avisa que ainda não grava.
- Arquivar ou triar lote em massa, vários convites pendentes, e números reais por lote que a API não manda (avaliação, débitos, aportes) continuam buraco conhecido. Não invente o endpoint. Marque o exemplo.

Estilo do repositório: seletor de classe ou de elemento, variável de CSS para cor e fonte, comprimento em rem, sem seletor de id e sem estilo inline. Aspas duplas. Código e mensagem de commit em inglês, conventional commit. Texto da tela em português.

Guardrails: npm run check tem de sair 0. Ele roda oxlint, oxfmt, tsc, arquivos ordenados, fim de linha, regras de source, knip, vitest com cobertura e a checagem de commit. Ele não compara a tela com o desenho. Frase achada no código não conta como fidelidade. Não afrouxe script, hook nem regra para a tela passar. Não abra pull request. Não faça deploy. Não mande mensagem para outro agente, salvo um buraco real de API: uma ação que o quadro exige e o Worker não tem. Nesse caso, descreva o que a tela precisa e o que não fazer. Não peça deploy nem pull request a ninguém.

Pronto quando, ao mesmo tempo:

- git diff 071d298, logo após o commit de revert, só mostrar `legacy/`, o ignore do knip que a mantém, e esta pasta `telas-antigas` se ela já estiver na main
- a main publicada tiver esse revert, por push normal, sem force-push
- `legacy/` continuar no repositório, intacta, e fora do destino da interface nova
- as oito telas estiverem medidas no `.pen`, em 390 e em 1440, com carregando, vazio e erro
- a cara estiver visivelmente diferente da interface revertida
- lance, matrícula, débitos e convite por e-mail continuarem gravando nas rotas que já existem
- o que não existe na API continuar marcado como exemplo, sem rota inventada
- npm run check sair 0
