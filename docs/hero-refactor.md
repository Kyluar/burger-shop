# Refatoração do `Hero`

Documento de levantamento dos pontos de melhoria de `src/app/components/hero/hero.ts`
(Angular 22 + GSAP 3.15), com base nas diretrizes do `AGENTS.md` do projeto.

> Atualizado no commit `a2d7ce5` (branch `refactor/hero`). As referências de
> linha correspondem a esse estado (`hero.ts` com ~277 linhas) — confira antes
> de executar, elas já mudaram duas vezes desde o levantamento original.

---

## 1. Diagnóstico

O componente funciona, mas acumula cinco responsabilidades distintas:

1. Resolução de dados para o template (`whatsappUrl`, `menuUrl`).
2. Template queries — oito `viewChild.required`, incluindo leitura de `ElementRef`
   do host do `matButton`.
3. Regência de entradas GSAP (`SplitText`, wiggle, delays).
4. Interação de pointer: magnetismo do botão.
5. Interação de pointer: parallax das camadas.

O arquivo tem ~277 linhas e o componente conhece a estrutura do DOM, o ciclo de
vida e a coreografia das animações ao mesmo tempo. Isso dificulta teste, reuso
e manutenção, além de introduzir bugs de comportamento em dispositivos touch.

| Métrica | Atual | Alvo |
| --- | --- | --- |
| Linhas em `hero.ts` | ~277 | ~40–60 |
| `viewChild` no componente | 8 | 0–2 |
| `addEventListener` manuais | 7 | 0 |
| Pontos de cleanup independentes | 3 | 1 (`gsap.context`) |
| Presets de animação no componente | 4 constantes | 0 |

---

## 2. Bugs e riscos reais (prioridade máxima)

### 2.1 `magnetize()` roda em dispositivos touch ✅ *corrigido em `095a88c`*

`hero.ts:135` chama `this.magnetize()` dentro de
`mm.add("(prefers-reduced-motion: no-preference)", ...)`, sem restringir o tipo
de ponteiro.

Navegadores emitem `mouseenter` / `mousemove` / `mouseleave` emulados no tap.
Consequência: o botão **Order Now** pode terminar deslocado (`x`/`y`) depois do
toque, porque o `release` não é garantido. O parallax já se protege com
`(pointer: fine)`; o magnetismo não.

**Correção mínima:** mover a chamada para
`mm.add("(pointer: fine) and (prefers-reduced-motion: no-preference)", ...)`.

**Resolução:** magnet e parallax agora dividem um único `mm.add` com a query de
ponteiro fino, e o cleanup devolve os dois `stop*()`.

### 2.2 `pull()` cria dois tweens novos a cada `mousemove` ✅ *corrigido em `bd89eda`*

`hero.ts:236–244` chama `gsap.to()` duas vezes por evento de pointer.

O comentário de `PARALLAX_TWEEN` (`hero.ts:52`) documenta exatamente por que isso
é ruim — e o magnetismo faz o oposto do parallax. Em `mousemove` de alta
frequência, o custo de criação de tween é desnecessário.

**Correção:** criar uma única vez com `gsap.quickTo(button, "x", MAGNET_PULL)`
(um por propriedade/por elemento), como já é feito no parallax.

**Resolução:** quatro funções `quickTo` (`buttonX/Y`, `labelX/Y`) criadas em
`magnetize()`.

### 2.2.1 Regressão: `overwrite` mata o tween do `quickTo` ✅ *corrigido em `3a365b5`*

A primeira versão da correção 2.2 manteve `overwrite: "auto"` em `MAGNET_PULL`.
O `quickTo` cria **um único tween interno reutilizável**; quando o `release()`
(o `mouseleave`) rodava com `overwrite: "auto"` enquanto esse tween ainda estava
ativo, o GSAP matava o tween do `quickTo` — e ele **não pode ser revivido**:

```text
x not eligible for reset. Try splitting into individual properties
```

Sintoma: o magnet funcionava no primeiro hover e parava no primeiro
`mouseleave`.

**Correção:** `MAGNET_PULL` não tem mais `overwrite`; o `release()` guarda seu
tween em `releaseTween` e o `pull()` começa com `releaseTween?.kill()`. O tween
descartável é o release, nunca o do `quickTo`.

**Lição para a Etapa B:** qualquer `overwrite` que toque propriedades animadas
precisa de verificação em runtime. `tsc` e Vitest não pegam isso.

### 2.3 `querySelectorAll("a")` acopla a animação ao markup ✅ *corrigido em `0feb50f`*

`hero.ts:117` anima `this.actions().nativeElement.querySelectorAll("a")`.

O seletor é implícito: qualquer `<a>` descendente de `#actions` entra na
entrada, inclusive um link aninhado vindo de um componente filho.

> Verificação: trocar por `actions.children` **não resolve** — `children` inclui
> qualquer elemento filho direto (não só links), continua implícito e devolve
> uma `HTMLCollection` live. A correção real é marcar os alvos.

**Correção:** marcar os alvos com atributo/diretiva (ex.: `appRevealItem`) ou
usar `viewChildren`. Se ficar no seletor, `:scope > a` é mais estrito que
`querySelectorAll("a")` e que `children`.

**Resolução:** os dois links carregam `data-reveal-item` e a revelação usa
`querySelectorAll("[data-reveal-item]")`. Um link novo dentro de `.hero-actions`
só entra na entrada se optar pelo atributo.

### 2.4 `zone` é medido apenas no `mouseenter` ✅ *corrigido em `293afe9`*

`hero.ts:229–234` mede o `boundingClientRect` uma vez, na entrada do ponteiro.

Se a página rolar ou o layout reflowar durante o hover, `zone` fica obsoleto e o
pull puxa para a posição errada.

> Correção do levantamento original: o wiggle **não** desloca o centro do
> botão. A rotação acontece em torno do centro, então o `boundingClientRect`
> infla largura/altura mas mantém `left + width / 2` no mesmo ponto. O problema
> é apenas a validade do retângulo, não a rotação.

**Correção:** medir o retângulo descontando o `x`/`y` atual aplicado pelo GSAP
(para funcionar mesmo com o botão deslocado) e invalidar a medição em
`scroll`/`resize` — sem leitura de layout dentro do `mousemove`.

**Resolução:** o centro é medido sob demanda no primeiro `pull` e o `x`/`y`
atual do GSAP é descontado do retângulo. `scroll` (fase de captura, para pegar
ancestrais roláveis) e `resize` apenas descartam o cache; a próxima leitura é o
primeiro `mousemove` que precise dele. O listener de `mouseenter` deixou de
existir.

### 2.5 Leituras de `window.innerWidth` por `pointermove` ❎ *descartado após verificação*

`hero.ts:181–182` lê `window.innerWidth` / `window.innerHeight` a cada evento.

`window.innerWidth` / `innerHeight` são leituras baratas e **não** forçam
reflow — o custo de layout thrashing se aplica a `getBoundingClientRect()`,
`offsetWidth` e leituras de estilo depois de escritas no DOM. Cachear as
dimensões sem ouvir `resize` ainda introduziria staleness.

**Conclusão:** não é gargalo e não vale alterar. Se o parallax pesar no futuro,
o ganho viria de coalescer os eventos em `requestAnimationFrame`, não de
cachear dimensões.

### 2.6 `gsap.registerPlugin()` no escopo do módulo ✅ *corrigido em `473ced1`*

`hero.ts:19` executa o registro como efeito colateral de import.

Problemas: roda em testes que não animam, atrapalha tree-shaking e quebra se o
app passar a usar SSR/prerender (`SplitText` depende de DOM).

**Correção:** centralizar em `shared/animation/gsap.ts`, chamado uma única vez
no bootstrap (ex.: `provideAppInitializer` no `app.config.ts`).

**Resolução:** o registro e os presets (`WORDS_FROM`, `LINES_FROM`) foram para
`shared/animation/gsap.ts`. Em vez de `provideAppInitializer`, o registro virou
`setupGsap()`, idempotente e chamado no início de `animate()` — o que remove o
efeito colateral de import e garante que nenhum plugin seja registrado antes do
primeiro render. O `provideAppInitializer` fica reservado para quando (e se)
entrar SSR, junto de uma guarda de plataforma.

> Nota de bundle: como o `Hero` é importado de forma eager em `app.ts`, o gsap
> continua no bundle inicial hoje. O ganho de code-splitting só aparece quando
> o hero virar lazy — o que a centralização já deixa pronto.

---

## 3. Arquitetura Angular

### 3.1 Extrair diretivas e reduzir o componente a composição

Ponto central da refatoração. O `AGENTS.md` pede componentes pequenos e com uma
única responsabilidade; o hero hoje orquestra DOM, ciclo de vida e animação.

Estrutura proposta:

```text
src/app/components/hero/
  hero.ts                      # apenas links + composição
  hero.html
  hero.scss
  directives/
    split-text-reveal.ts       # entrada de title / copy / actions
    magnetic.ts                # pull do botão + label
    parallax.ts                # camadas com profundidade
src/app/shared/animation/
  gsap.ts                      # setupGsap() + presets (WORDS_FROM, LINES_FROM)
  listen.ts                    # helper de listener com cleanup
```

Com isso:

- `orderButton`, `orderLabel`, `figure`, `article` e `scene` deixam de existir
  como queries no componente;
- cada efeito fica testável isoladamente;
- o cleanup fica no `DestroyRef` da própria diretiva;
- o template passa a declarar intenção:

```html
<a #orderButton magnetic [magnetLabel]="orderLabel" ...>
<figure appParallax [depth]="{ x: 34, y: 26 }">
<h1 appSplitTextReveal="words">...</h1>
```

### 3.2 Listeners manuais espalhados

Sete `addEventListener`/`removeEventListener` manuais, com strings soltas: três
no parallax (`pointermove`, `pointerleave`, `blur`) e quatro no magnetismo
(`mousemove`, `mouseleave`, `scroll`, `resize`). Duas alternativas:

- **Diretivas com `host`** para eventos de elemento — alinhado ao `AGENTS.md`
  (nada de `@HostListener`), e o Angular remove os listeners no destroy:

  ```ts
  @Directive({
      selector: "[appParallax]",
      host: {
          "(pointermove)": "onMove($event)",
          "(pointerleave)": "onReset()"
      }
  })
  ```

  Em modo zoneless, `pointermove` não dispara change detection, então o custo é
  equivalente ao listener nativo. Manter `{ passive: true }` onde couber.

- **Helper único**, se os listeners nativos forem mantidos:

  ```ts
  export function listen<K extends keyof HTMLElementEventMap>(
      target: EventTarget,
      type: K,
      handler: (event: HTMLElementEventMap[K]) => void,
      options?: AddEventListenerOptions
  ): () => void {
      target.addEventListener(type, handler as EventListener, options)
      return () => target.removeEventListener(type, handler as EventListener)
  }
  ```

### 3.3 Cleanup disperso em vez de `gsap.context()`

Hoje existem três mecanismos independentes: `mm.revert()` no `DestroyRef`,
o retorno do `mm.add` (splits + `stopMagnet`) e o retorno de `parallax()`.

Um `gsap.context()` por diretiva, com
`destroyRef.onDestroy(() => ctx.revert())`, reverte tweens e estilos inline de
uma só vez. Apenas os listeners precisam de remoção explícita.

### 3.4 Tipagem redundante e não verificada do `orderButton`

`hero.ts:77–80`:

```ts
private readonly orderButton: Signal<ElementRef<HTMLAnchorElement>> =
    viewChild.required("orderButton", { read: ElementRef })
```

- A anotação `Signal<...>` é desnecessária — a inferência do `viewChild` já
  resolve.
- `read: ElementRef` resolve para `ElementRef<any>`; o cast para
  `HTMLAnchorElement` não é checado pelo compilador.
- O import de `Signal` existe apenas por causa dessa anotação.

Com a diretiva `magnetic`, o host é injetado como
`inject<ElementRef<HTMLAnchorElement>>(ElementRef)`, o cast vira desnecessário e
o import de `Signal` desaparece.

### 3.5 `animate()` faz demais

O método cria o `matchMedia`, o reveal, o wiggle, o magnetismo e o parallax.
Dividir em `setupReveal()` / `setupWiggle()` / `setupMagnet()` / `setupParallax()`
— ou eliminar o método com as diretivas — e renomear para algo com intenção
(`initHeroAnimations`).

### 3.6 `viewChild.required` é frágil a `@if` / `@defer`

Se o hero for colocado dentro de um `@if` (ex.: transição de rota) ou se a
`article` virar condicional, `.required()` lança em vez de degradar. Com
diretivas o problema deixa de existir; mantendo os queries, usar opcionais e
guardar no `afterNextRender`.

---

## 4. Qualidade e legibilidade

### 4.1 `delay` mágicos e `eventCallback("onComplete")`

`hero.ts:105`, `hero.ts:111`, `hero.ts:120` e `hero.ts:133` espalham números
soltos (0.1 / 0.5 / 1) que descrevem uma coreografia. Uma timeline com position
parameter expressa a ordem de forma explícita e evita que os delays divirjam
quando um deles for ajustado:

```ts
const tl = gsap.timeline()
tl.from(titleWords, WORDS_FROM, 0)
  .from(copyLines, LINES_FROM, 0.4)
  .from(actionLinks, LINES_FROM, 0.9)
tl.eventCallback("onComplete", () => wiggle.play())
```

### 4.2 Ease de wiggle parseado em runtime

`hero.ts:130` usa `ease: "wiggle({wiggles: 8, type: easeOut})"`. Preferir
`CustomWiggle.create("heroWiggle", { wiggles: 8, type: "easeOut" })` no setup
central e `ease: "heroWiggle"` — mais legível e sem parse por criação.

### 4.3 IDs usados como seletores de CSS ✅ *corrigido em `e4fc75f`*

`hero.html` define `id="title"`, `id="copy"` e `id="actions"`, e o `hero.scss`
usa `> #title`, `> #copy`, `> #actions`.

IDs precisam ser únicos no documento e elevam a especificidade sem necessidade.
Os `#refs` de template já bastam para o TypeScript; os `id` podem sair e o SCSS
usar classes (ex.: `.hero-title`).

**Resolução:** os `id` saíram do template e o SCSS passou a usar
`.hero-title`, `.hero-copy` e `.hero-actions`. Nenhum outro ponto dependia dos
ids (sem `aria-labelledby`, `getElementById` ou seletor nos testes).

### 4.4 Acessibilidade da imagem ✅ *corrigido em `4fefffd`*

`hero.html:30`:

```html
<img ngSrc="burger_1.png" fill priority alt="image of a delicious hamburguer" />
```

- `"image of"` é redundante — leitores de tela já anunciam "imagem".
- `"hamburguer"` está incorreto.
- Se a imagem é decorativa, o correto é `alt=""`; se é conteúdo, descrever o
  produto (ex.: `alt="Hambúrguer artesanal com queijo derretido e bacon"`).

Além disso, é o LCP da página e está com `fill`: adicionar `sizes` deixa a
dica de largura correta para quando o `srcset` existir (veja a ressalva sobre o
loader logo abaixo).

> Atenção: o Angular 22 rejeita `sizes` com valores em `px` quando não há
> `ngSrcset` — erro `NG02952` (`assertNoComplexSizes`). Ou seja,
> `sizes="(max-width: 1280px) 100vw, 1024px"` **lança em runtime**. Use só
> unidades responsivas, ex.:
> `sizes="(max-width: 1280px) 100vw, 64rem"`.

**Resolução:** `alt=""` (imagem tratada como decorativa) e
`sizes="(max-width: 1280px) 100vw, 64rem"`.

> Correção após verificar no browser: **`sizes` sozinho não gera `srcset`**. O
> `NgOptimizedImage` só gera quando `canGenerateSrcset()` é verdadeiro, e isso
> exige um `ImageLoader` registrado (`common.mjs:980–985`). Como o app usa o
> `noopImageLoader` padrão, o `srcset` continua `null` e o ganho de download não
> acontece — o `sizes` só fica preparado. A melhoria real de LCP exige
> `ngSrcset` apontando para variantes (ex.:
> `ngSrcset="burger_1-512.png 512w, burger_1.png 1024w"`) ou um loader de CDN.

### 4.5 Presets genéricos dentro do componente ✅ *corrigido em `473ced1`*

`WORDS_FROM` e `LINES_FROM` são presets reutilizáveis, não específicos do hero —
devem ir para `shared/animation/gsap.ts`. `MAGNET_*` e `PARALLAX_TWEEN` são
específicos e podem morar na diretiva correspondente.

**Resolução:** `WORDS_FROM` e `LINES_FROM` foram para
`shared/animation/gsap.ts`, junto de `setupGsap()`. `MAGNET_*` e
`PARALLAX_TWEEN` continuam no componente até a Etapa B.

### 4.6 Cobertura de testes ✅ *base criada em `a2d7ce5`*

`hero.spec.ts` validava apenas os links. A base agora cobre:

1. ✅ texto estático, sem split, com `prefers-reduced-motion: reduce`;
2. ✅ revelação ativa quando a animação é permitida (título dividido em
   palavras) — cobre de passagem o registro de plugin centralizado (2.6);
3. ✅ nenhum listener pendurado após `fixture.destroy()`: cada
   `addEventListener` é conferido contra o `removeEventListener` correspondente;
4. ✅ magnet não registrado em `(pointer: coarse)` — cobre o bug 2.1;
5. ✅ apenas os dois links marcados como alvo da revelação;
6. ⏳ ciclo pull → release → pull: só no browser (jsdom não faz layout).

Para isso, `src/test-setup.ts` deixou de devolver sempre `matches: false`: o mock
de `matchMedia` passou a interpretar as queries (`pointer`,
`prefers-reduced-motion`) com estado controlável por `setMediaState()` e
`resetMediaState()`. O padrão continua `reducedMotion: true` (página estática),
então nenhum outro spec mudou de comportamento.

> Armadilha encontrada: no jsdom, `window.addEventListener` é propriedade própria
> do `window` e **não** é o mesmo método de `EventTarget.prototype` — espiar só o
> protótipo perde os listeners de `scroll`/`resize`/`blur`.

> Os testes foram validados por mutação: removendo o gate `(pointer: fine)` e o
> cleanup do `blur`, os casos 3 e 4 falham e nenhum outro quebra.

> Item 6 continua manual — foi assim que a regressão de `3a365b5` foi encontrada.
> Ao verificar no browser: o rAF do Chrome headless fica limitado a ~1,5 fps, o
> que faz qualquer leitura de tween parecer errada. Iniciar um screencast pelo
> DevTools mantém o rAF em ~60 fps; aí dá para disparar
> `mouseenter`/`mousemove`/`mouseleave` sintéticos e comparar o `transform`.

---

## 5. Prioridades

| # | Ação | Tipo | Status |
| --- | --- | --- | --- |
| 1 | Gate do `magnetize` em `(pointer: fine)` | bug | ✅ `095a88c` |
| 2 | `quickTo` no magnetismo | performance | ✅ `bd89eda` |
| 2.1 | Não deixar `overwrite` matar o tween do `quickTo` | bug | ✅ `3a365b5` |
| 3 | Extrair `magnetic`, `parallax`, `splitTextReveal` | arquitetura | pendente |
| 4 | `listen()`/`host` + `gsap.context()` | arquitetura | pendente |
| 5 | `registerPlugin` central + presets compartilhados | legibilidade | ✅ `473ced1` |
| 5.1 | Timeline + `CustomWiggle.create` | legibilidade | pendente |
| 6 | `alt`, `sizes`, remover IDs do CSS | a11y/LCP | ✅ `e4fc75f` `4fefffd` |
| 7 | Invalidar `zone` em `scroll`/`resize` | robustez | ✅ `293afe9` |
| 8 | Alvos explícitos na revelação dos botões (em vez de seletor implícito) | robustez | ✅ `0feb50f` |
| 9 | `ngSrcset` com variantes reais (ou loader) para o LCP | performance | pendente |
| 10 | Base de testes de animação (`matchMedia` + listeners) | testes | ✅ `a2d7ce5` |

---

## 6. Plano de execução

Duas etapas, para revisão incremental:

### Etapa A — correções pontuais (sem mudar a estrutura)

- [x] Restringir `magnetize()` a `(pointer: fine)`. (`095a88c`)
- [x] Trocar `gsap.to` por `quickTo` no magnetismo. (`bd89eda`)
- [x] Marcar alvos explícitos na revelação dos botões. (`0feb50f`)
- [x] Remedir `zone` em `scroll`/`resize`. (`293afe9`)
- [x] ~~Cachear dimensões da janela no parallax~~ — descartado: `window.innerWidth` não força reflow.
- [x] Centralizar `registerPlugin` e presets. (`473ced1`)
- [x] Corrigir `alt` e adicionar `sizes` (sem valores em `px`). (`4fefffd`)
- [ ] `ngSrcset` com variantes reais — `sizes` sozinho não gera `srcset` sem loader.
- [x] Remover IDs do CSS/HTML. (`e4fc75f`)
- [x] Não deixar `overwrite` matar o tween do `quickTo`. (`3a365b5`)

### Etapa B — extração em diretivas

- [ ] Criar `shared/animation/listen.ts`.
- [ ] Criar `hero/directives/split-text-reveal.ts`.
- [ ] Criar `hero/directives/magnetic.ts`.
- [ ] Criar `hero/directives/parallax.ts`.
- [ ] Migrar a timeline e o wiggle para o setup de animação compartilhado.
- [ ] Reduzir `hero.ts` a composição + links.
- [ ] Ampliar `hero.spec.ts` conforme seção 4.6 (a base dos casos 1–5 já existe).

### Critérios de aceite

- `pnpm check-types` sem erros.
- `pnpm test` verde, incluindo os novos casos.
- Nenhum `addEventListener` manual sem cleanup em `hero.ts`.
- `hero.ts` abaixo de ~60 linhas.
- Comportamento idêntico em desktop com `prefers-reduced-motion: no-preference`.
- Conteúdo visível e estático com `prefers-reduced-motion: reduce`.
- Sem deslocamento residual do botão após tap em dispositivo touch.
