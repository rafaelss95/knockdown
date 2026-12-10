# Handoff — Knockdown (implementação do app)

Este arquivo existe para uma IA de código (Claude, Codex, Cursor) implementar o produto a partir do design.
Leia **este arquivo inteiro**, depois `DECISOES.md`, depois os arquivos de `handoff/`.

## 1. O que é o produto

Knockdown é um caderno de análise para grupos que compram imóveis em leilão (CAIXA e leiloeiros).
O app **não** dá lance, não paga, não guarda dinheiro e não emite parecer jurídico.

- Tudo pertence a um **grupo**. Grupo de 1 pessoa é válido; com 2+ aparecem papéis, cotas e votos.
- O grupo tem **premissas** (8 valores financeiros). Com elas o sistema calcula o **veredito** e o **teto de lance** de cada lote.
- A lista de lotes é importada automaticamente todo dia às 06:00 (download da CAIXA), e pode ser enviada manualmente.

## 2. Fontes de verdade, nesta ordem

1. `HANDOFF.md` (este arquivo) — stack, estrutura, rotas, regras resumidas.
2. `DECISOES.md` — decisões completas, em ordem cronológica. Quando houver dúvida, ele ganha.
3. `handoff/screens/*.html` — **122 telas exportadas em HTML + Tailwind**: todas as páginas, diálogos e estados, no tema claro, em 1440 e 390. É a fonte de fidelidade: contém marcação, espaçamento, tipografia e os textos reais. Abra no navegador (usa Tailwind por CDN, precisa de internet).
4. `handoff/prints/*.png` — capturas 1x no tema escuro das telas principais, desktop e mobile, para conferir contraste e cores escuras.
5. `handoff/*.html` — cinco telas soltas na raiz (Lista 1440/390, Lote, Grupo, Dossiê) para abertura rápida.
6. `telas-antigas.pen` — documento de design original (13 MB, abre no pen.dev). **Não** tente parsear o `.pen` no código: a exportação acima já contém tudo o que é preciso.

> Importante: o HTML exportado é **referência de layout**, não código de produção. Ele mostra a geometria e os textos exatos de cada tela — use para medir distância, tamanho de fonte e ordem dos elementos. Reproduza com componentes próprios e classes do seu design system, não copie as classes inline geradas.

### Como manter fidelidade

1. Abra o HTML da tela e o print escuro lado a lado ao implementar.
2. Comece pelos componentes da seção 6; a tela deve ser montada com eles, não com divs novas.
3. Compare larguras de coluna, alturas de linha e paddings com os valores do HTML (estão em `style` inline, em px).
4. Nada de aproximar cor: use exatamente os tokens da seção 4.
5. Ao terminar uma tela, rode o Playwright em 390 e 1440 e compare com o print — divergência é bug.

## 3. Stack recomendada

- Next.js (App Router) + TypeScript + React.
- Tailwind CSS v4 com **tokens em `@theme`** (nada de cor solta).
- Componentes próprios + Radix (ou Headless UI) para dialog/popover/sheet acessíveis.
- Dados: Postgres (Supabase/Neon) com Drizzle ou Prisma. Toda tabela carrega `grupoId`.
- Auth: Google (NextAuth/Auth.js ou Clerk), escopo `profile` + `email`.
- Gráficos simples em CSS/SVG; sem lib de chart.
- Testes: Playwright para fluxos críticos (login, convite, aceitar valor, salvar premissa, cancelar lance).

## 4. Tokens

```
Escuro:  fundo #0E1113 · superfície #171B1D · card #1E2326 · linha #2A2F31
         texto #C8CCC5 · secundário #9AA29E · muted #8B938E
Claro:   fundo #F3F4F1 · superfície #FFFFFF · card #F7F8F4 · linha #E3E6DF
         texto #14171A · secundário #5F6762 · muted #68706F

Ação principal:  escuro #D8AD54 (texto #171B1D) · claro #1F3830 (texto #FFFFFF)
Destaque texto:  escuro #D8B87A · claro #8F600D
Perigo:          escuro #E08C7C · claro #A8431A
Sucesso:         escuro #6FBF95 · claro #2E6B4C
Aviso:           fundo #2A2118 / #FBF3E4 · texto #D8B87A / #7A5A14
Marca:           quadrado #D8A44E em ambos os temas

Tipografia: Archivo (100–900). Títulos 24–32/700, corpo 13–14/400, rótulos 9–11/600 com letter-spacing 0.9.
Raio: 6 (chips) · 8 (botões, inputs) · 10 (cards) · 12 (diálogos) · 99 (avatar).
Espaço: 4 · 6 · 8 · 12 · 14 · 16 · 20 · 24 · 32 · 40 · 56.
Margem lateral: 28 px desktop · 20 px mobile. Conteúdo útil desktop: 1384 px em 1440.
Alturas: barra 60 · botão 40 (32 compacto) · input 36–44 · alvo mínimo de toque 44 no mobile.
Movimento: 120–200 ms, saída suave; feedback de pressão em até 80 ms; respeitar `prefers-reduced-motion`.
```

## 5. Rotas

```
/onboarding
/lotes                      lista (tabela | cartões, preferência persistida no desktop)
/lotes/filtros              painel de filtros (sheet no mobile)
/lotes/:lote                Lote · aba Decidir
/lotes/:lote/conferir       Lote · aba Conferir
/lotes/:lote/dossie         Dossiê (página; botão Exportar PDF)
/meus-lances
/importacoes
/meus-grupos
/grupo                      grupo atual (com ?dialog=... para diálogos)
/vocabulario
/termos, /privacidade
/404, /erro
```

Diálogos são rotas próprias também: `?dialog=criar-grupo`, `?dialog=editar-grupo`, `?dialog=confirmar-remocao`,
`?dialog=convidar`, `?dialog=premissas`, `?dialog=entrar-com-convite`, `?dialog=menu-conta`, `?dialog=exportar-dossie`.
Voltar do navegador fecha o diálogo; `Esc` e clique no véu também.

## 6. Componentes (do design system)

Todos existem na página de trabalho, seção "Biblioteca de componentes":

| Componente | Variantes | Observação |
| --- | --- | --- |
| Botão | tema × tamanho (cheio/compacto) | primário preenchido, secundário outline, terciário transparente |
| Botão com ícone | tema × tamanho | usada em "criar/registrar" com `+` |
| Campo | tema | rótulo + input + **uma** linha de apoio (dica ou erro) |
| Badge Situação | tom (neutro, dourado, verde, vermelho, papel) × tema | tom `papel` é contorno, para Admin/Sócio |
| Badge Veredito | veredito × tema | |
| Card Lote | tema × estado (repouso, arrastando) | |
| Linha da tabela | tema | grade de colunas fixa |
| Paginação | tema (desktop) e versão mobile | contagem + Mostrar mais centralizados |
| Alternar visualização | visão × tema | **só desktop**; no mobile é sempre cartão |
| Toast | — | canto sup. direito no desktop, rodapé acima das abas no mobile |
| Tooltip | — | ícone sem texto sempre tem |
| Estado vazio | tema | sempre com a próxima ação |
| Ícone de ação | tema × estado (repouso, hover, pressionado) | alvos de 28 px, 8 px entre si |
| Seletor de grupo | — | nome do grupo ao lado da marca |
| Foto do imóvel | tema × estado | placeholder e falha |

## 7. Telas (inventário)

Páginas: **Onboarding**, **Lotes** (lista em tabela e em cartões, com filtros), **Lote** (Decidir, Conferir),
**Dossiê**, **Meus lances** (tabela e cartões), **Importações** (tabela e cartões), **Meus grupos**,
**Grupo** (admin e sócio), **Vocabulário**, **Termos e privacidade**, **Erro inesperado**, **Página não encontrada**.

Diálogos: Criar grupo, Editar grupo, Renomear grupo, Confirmar remoção, Convidar por e-mail, Convites pendentes,
Entrar com convite, Ver premissas, Editar premissas, Menu da conta, Exportar dossiê, Cancelar lance (destrutivo).

Estados de página: Sem grupo, Busca sem resultado, Ordenar lotes, Seleção múltipla, Classificar em massa,
Arquivados, Sem conexão, Sessão expirada, Acesso restrito, Papel alterado, Convite com erro de entrega.

Carregamento: skeleton por tela (Lista, Lote, Lote Conferir, Grupo, Dossiê, Importações, Meus lances, Meus grupos,
Sem grupo, Vocabulário, Onboarding, Novo lote, Triagem, Erro, 404). Skeleton recebe a forma do conteúdo
(variante + linhas + colunas), nunca inventa número de negócio.

## 8. Regras de interface que não podem ser violadas

1. **Um único botão preenchido por tela/diálogo.** Posição: secundária à esquerda, principal à direita; no mobile empilhado, principal embaixo.
2. **Cancelar é sempre outline**; transparente é para ação terciária/ícone; preenchido é a principal. Perigo é vermelho e pede confirmação.
3. Diálogo com única saída de dispensa **não tem botão**, só o X. Nunca X e Cancelar juntos.
4. Confirmação de algo que já aconteceu é **toast**, não diálogo. Toast: 4 s (simples) / 8 s (com instrução); fecha no X e no Esc; hover pausa; no máximo 3.
5. Erro de campo ocupa **o lugar da dica**; nunca os dois. Erro no blur, revalidando ao digitar. `aria-invalid` + `aria-describedby`.
6. Mensagens começam com verbo: "Informe o nome do grupo.", "Apenas números. Se não houver número, deixe em branco."
7. Todo valor numérico alinhado à direita (tabela, card, resumo, input). Identificador (CEP, telefone, número da casa, código) fica à esquerda.
8. Unidade fixa no rótulo, nunca dentro do input: "Reforma (R$/m²)" → `200`.
9. Rótulo curto em diálogo: "Nome", "E-mail". Ação principal diz o verbo: "Salvar".
10. Coluna de ação existe sempre (64 px), mesmo vazia: se ela desaparece, as colunas desalinham.
11. Grade da tabela de sócios: sócio `fill`, papel 96, aporte 110, participação 90, parcela do lance 110, caixa 126, falta 96, ação 64.
12. Alternador de visualização **antes** da ação principal, com rótulos "Tabela" e "Cartões". Só no desktop.
13. Busca, filtros e ordenação num bloco só; filtros completos em faixa à esquerda (288 px, colapsável) e chips como resumo.
14. Cabeçalho (barra + header da página) é fixo; a rolagem acontece abaixo dele e não o atravessa.
15. Página tem barra do app + breadcrumb; diálogo não tem nenhum dos dois.
16. Selo de papel (Admin/Sócio) aparece para todos, inclusive na visão de sócio. Quem administra é sempre visível.
17. Vocabulário é consulta: ícone de livro no cabeçalho, tooltip "Vocabulário". Não existe Preferências nem Minha conta.
18. Seletor de grupo ao lado da marca; "Meus grupos" continua como tela de gestão.
19. Skeleton só para carregamento inicial; ação pontual usa loading no próprio botão.
20. Recorte/overflow é bug: nada de largura fixa em texto longo.

## 9. Regras de negócio essenciais

**Premissas do grupo** (com padrão do sistema, editáveis por admin):

| # | Premissa | Padrão |
| --- | --- | --- |
| 1 | Retorno sobre o custo (%) | 20,00 |
| 2 | Preço de venda estimado (% da avaliação) | 90,00 |
| 3 | Meses até a venda | 12 |
| 4 | Reforma (R$/m²) | 200 (0 em terreno) |
| 5 | Comissão do leiloeiro (%) | 5,00 (0 em venda direta) |
| 6 | ITBI (%) | 3,00 |
| 7 | Escritura e registro (R$) | 3.000,00 |
| 8 | Corretagem (%) | 6,00 |

Custos condicionais (não são premissa): assessoria jurídica 5% do lance, certidões R$ 500,
desocupação R$ 3.000 (só se o imóvel não estiver desocupado), custas/notificações R$ 1.000,
condomínio, IPTU e IR de 15%.

**Veredito** (retorno sobre o custo total):
- `prejuízo` < 0
- `abaixo do alvo` 0 até alvo − 5 p.p.
- `vale a pena` ≥ alvo − 5 p.p. (com alvo 20% → a partir de 15%)
- `risco a pesar` bate a meta no provável, perde no pessimista, ou tem alerta bloqueante da matrícula
- `faltam dados` falta valor obrigatório
Sempre exibir a regra aplicada ao lado do veredito.

**Teto por praça** (arredondar para baixo em centavos):
1. `venda = avaliação × % venda`
2. `receita_liquida = venda × (1 − corretagem)`
3. `custos_fixos = escritura + assessoria + certidões + custas + desocupação`
4. `resultado_alvo = receita_liquida − custos_fixos − reforma`
5. `teto_retorno = resultado_alvo ÷ (1 + alvo) − (comissão + ITBI) × lance − dívidas do imóvel`
6. `teto_bolso = soma dos aportes máximos`
7. `teto = min(teto_retorno, teto_bolso)`
8. Congelar quando o grupo aprovar. Premissa do lote vence a do grupo.

**Campos obrigatórios do novo lote**: link de origem, CEP, logradouro, número, bairro, cidade, estado,
tipo, modalidade, área privativa, preço mínimo. Demais são opcionais; incompleto bloqueia veredito
quando o custo depender do campo.

**Importação**: CSV até 20 MB / 50 mil linhas; leitura de link com timeout de 20 s; manual até 3×/dia por grupo.

**Papéis**: admin edita grupo, premissas, convida e remove; sócio lê e vota. Nunca ficar sem admin.
Promover é imediato; rebaixar e remover pedem confirmação.

**Retenção**: dados pessoais saem em 30 dias após excluir a conta; auditoria anonimizada por 5 anos.

## 10. Estado e persistência

- Contexto atual do grupo no cookie/URL; troca de grupo recarrega dados, não a página.
- Preferência Tabela/Cartões: `localStorage` por tela, só desktop. Padrão: tabela.
- Filtros: na URL (`?veredito=vale&praca=7d`), compartilháveis e recuperáveis no voltar.
- Seleção múltipla: em memória, some ao trocar de tela.
- Mutations otimistas com rollback: aceitar valor, votar, arquivar, reordenar triagem.

## 11. Pendências conhecidas (não invente)

- Números reais por lote: avaliação, desconto/comissão da praça, dívidas e aportes. Sem isso, valores de tela são exemplo.
- Mensagem inline do erro de convite dentro do diálogo de convite ("Tentar novamente").
- Convites múltiplos (lista com várias pendências) ainda simplificado.
- Multi-seleção de lotes para arquivar/triar: fluxo descrito, sem backend definido.

## 12. Como pedir ao Claude

Cole no início da sessão de implementação:

> Leia `HANDOFF.md`, `DECISOES.md`, e use `handoff/screens/` (122 telas em HTML, tema claro) e `handoff/prints/`
> (PNG do tema escuro) como referência do produto Knockdown. Implemente em Next.js + TypeScript + Tailwind v4 usando os tokens do HANDOFF, começando
> pela fundação: `@theme` com os tokens, componentes base (Botão, Campo, Badge, Card, Toast, Dialog, Skeleton) e
> layout do app (barra fixa com seletor de grupo, header fixo, navegação). Depois as telas na ordem: Onboarding →
> Lotes → Lote → Dossiê → Meus lances → Importações → Meus grupos → Grupo. Cada tela deve vir com skeleton,
> estado vazio, erro e responsividade mobile-first (390 → 1440). Respeite as regras de interface da seção 8 e as
> regras de negócio da seção 9. Não invente dados: use seed com os exemplos das capturas e marque `isExample`.
