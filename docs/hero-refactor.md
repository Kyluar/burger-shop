# Refatoração do `Hero`

Documento de levantamento dos pontos de melhoria de `src/app/components/hero/hero.ts`
(Angular 22 + GSAP 3.15), com base nas diretrizes do `AGENTS.md` do projeto.

> Atualizado no commit `e046e21` (branch `refactor/hero`). As referências de
> linha das seções 2–4 descrevem o estado **anterior** à Etapa B
> (`hero.ts` com ~277 linhas, commit `f308aa0`); o levantamento original tinha
> ainda outro número. Confira antes de executar — o `hero.ts` atual tem 38
> linhas, porque o código migrou para `hero/directives/`.

---

## 1. Diagnóstico

O componente funciona, mas acumula cinco responsabilidades distintas:

1. Resolução de dados para o template (`whatsappUrl`, `menuUrl`).
2. Template queries — oito `viewChild.required`, incluindo leitura de `ElementRef`
   do host do `matButton`.
3. Regência de entradas GSAP (`SplitText`, wiggle, delays).
4. Interação de pointer: magnetismo do botão.
5. Interação de pointer: parallax das camadas.

No levantamento, o arquivo tinha ~277 linhas e o componente conhecia a
estrutura do DOM, o ciclo de vida e a coreografia das animações ao mesmo tempo.
Isso dificultava teste, reuso e manutenção, além de introduzir bugs de
comportamento em dispositivos touch. Depois da Etapa B, `hero.ts` ficou só com
os links e a composição.

| Métrica | Antes | Alvo | Depois |
| --- | --- | --- | --- |
| Linhas em `hero.ts` | ~277 | ~40–60 | 38 |
| `viewChild` no componente | 8 | 0–2 | 0 |
| `addEventListener` manuais | 7 | 0 | 0 |
| Pontos de cleanup independentes | 3 | 1 (`gsap.context`) | 1 por diretiva (`animateInContext`) |
| Presets de animação no componente | 4 constantes | 0 | 0 |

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

**Resolução:** magnet e parallax passaram a dividir um único `mm.add` com a
query de ponteiro fino. Na Etapa B eles voltaram a ser diretivas separadas, mas
ambas usam `POINTER_MOTION_QUERY` (`(pointer: fine) and (prefers-reduced-motion:
no-preference)`), então a proteção continua.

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
`setupGsap()`, idempotente e chamado pelo `animateInContext()` antes de cada
setup — o que remove o efeito colateral de import e garante que nenhum plugin
seja registrado antes do primeiro render. O `provideAppInitializer` fica
reservado para quando (e se) entrar SSR, junto de uma guarda de plataforma.

> Nota de bundle: como o `Hero` é importado de forma eager em `app.ts`, o gsap
> continua no bundle inicial hoje. O ganho de code-splitting só aparece quando
> o hero virar lazy — o que a centralização já deixa pronto.

---

## 3. Arquitetura Angular

### 3.1 Extrair diretivas e reduzir o componente a composição ✅ *feito em `d43311d`*

Ponto central da refatoração. O `AGENTS.md` pede componentes pequenos e com uma
única responsabilidade; o hero orquestrava DOM, ciclo de vida e animação.

Estrutura final:

```text
src/app/components/hero/
  hero.ts                      # apenas links + composição (38 linhas)
  hero.html                    # o template declara a intenção
  hero.scss
  choreography.ts              # início de cada estágio da entrada (ENTRANCE)
  directives/
    split-text-reveal.ts       # entrada de título e copy
    reveal-items.ts            # entrada dos botões + aviso de "terminou"
    wiggle.ts                  # loop do botão, iniciado pela entrada
    magnetic.ts                # pull do botão + label
    parallax.ts                # camadas com profundidade (Parallax + ParallaxLayer)
src/app/shared/animation/
  gsap.ts                      # setupGsap() + presets + media queries + ease
  listen.ts                    # helper de listener com cleanup
  context.ts                   # animateInContext(): render + gsap.context + revert
```

Com isso:

- `orderButton`, `orderLabel`, `figure`, `article` e `scene` deixam de existir
  como queries no componente;
- cada efeito fica testável isoladamente;
- o cleanup fica no `DestroyRef` da própria diretiva (via `animateInContext`);
- o template passa a declarar intenção:

```html
<section appParallax>
  <article appParallaxLayer [depth]="{ x: -12, y: -10 }">
    <h1 class="hero-title" appSplitTextReveal="words" [at]="entrance.title">...</h1>
    <p class="hero-copy" appSplitTextReveal="lines" [at]="entrance.copy">...</p>
    <div class="hero-actions" appRevealItems [at]="entrance.actions"
         (revealed)="wiggle.play()">
      <a #wiggle="appWiggle" appWiggle appMagnetic data-reveal-item
         [magnetLabel]="orderLabel" ...>...</a>
```

Decisões que o levantamento não previa:

- **`reveal-items` e `wiggle` viraram diretivas próprias.** Sem isso, a
  revelação dos botões e o loop do botão continuariam no componente, e a
  ligação entre eles (só começar o wiggle quando a entrada terminar) voltaria
  a ser um `eventCallback` no `hero.ts`. Agora o template faz a ligação com o
  `output` `revealed` e a referência `#wiggle="appWiggle"`.
- **`Parallax` coordena as camadas por DI.** `ParallaxLayer` chama
  `inject(Parallax).register(this)` no construtor; a ordem de construção das
  diretivas preenche a lista antes do `afterNextRender`, sem content query nem
  `templateRef` compartilhada.
- **`ParallaxLayer` sem `appParallax` acima falha com `NullInjectorError`.** É
  intencional: uma camada sem cena não teria quem a movesse.

### 3.2 Listeners manuais espalhados ✅ *feito em `96954c0`*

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

**Resolução:** ficou o helper (`shared/animation/listen.ts`), com o `options`
incluído na remoção — sem isso o `scroll` em fase de captura ficaria pendurado.
O motivo principal para não usar `host`: os listeners do magnetismo só podem
existir quando a query de ponteiro fino casa. Um `host` estático registraria
`mousemove`/`mouseleave` em qualquer dispositivo e quebraria justamente a
proteção do 2.1. Com o helper, registro e remoção continuam dentro do
`mm.add(...)` e o `{ passive: true }` do `pointermove` é preservado.

### 3.3 Cleanup disperso em vez de `gsap.context()` ✅ *feito em `7388e27`*

Hoje existem três mecanismos independentes: `mm.revert()` no `DestroyRef`,
o retorno do `mm.add` (splits + `stopMagnet`) e o retorno de `parallax()`.

Um `gsap.context()` por diretiva, com
`destroyRef.onDestroy(() => ctx.revert())`, reverte tweens e estilos inline de
uma só vez. Apenas os listeners precisam de remoção explícita.

**Resolução:** `shared/animation/context.ts` concentra o padrão em
`animateInContext(setup)`: adia o setup para o `afterNextRender`, chama
`setupGsap()` e roda o setup dentro de `gsap.context()`, revertendo no destroy.
O `matchMedia()` criado dentro do contexto é registrado nele (GSAP empurra a
instância para `context.data`), então `ctx.revert()` reverte também os blocos
de media query, seus tweens e as funções de cleanup devolvidas pelo `mm.add`.

Consequências:

- o `SplitText` criado no setup registra-se no contexto ativo, então o revert
  restaura o markup original sem um `return () => split.revert()` manual;
- os listeners continuam saindo pelo `listen` (não são objetos GSAP);
- `Wiggle` só mantém o campo `tween` para o `play()`; o cleanup do `mm.add`
  apenas zera a referência.

> Verificação: o teste `should revert the tweens and the split markup when
> destroyed` falha se o `onDestroy` do contexto sair, e o teste de listeners
> também — os dois juntos provam que o revert alcança os tweens, o markup e os
> cleanups do `matchMedia`.

### 3.4 Tipagem redundante e não verificada do `orderButton` ✅ *resolvido em `d43311d`*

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

**Resolução:** a query não existe mais; `Magnetic` recebe o host pelo
`inject(ElementRef)` e o label pelo `input.required<HTMLElement>()`.

### 3.5 `animate()` faz demais ✅ *resolvido em `d43311d`*

O método cria o `matchMedia`, o reveal, o wiggle, o magnetismo e o parallax.
Dividir em `setupReveal()` / `setupWiggle()` / `setupMagnet()` / `setupParallax()`
— ou eliminar o método com as diretivas — e renomear para algo com intenção
(`initHeroAnimations`).

**Resolução:** o método deixou de existir. Cada diretiva tem um `animate()`
privado com uma responsabilidade só.

### 3.6 `viewChild.required` é frágil a `@if` / `@defer` ✅ *resolvido em `d43311d`*

Se o hero for colocado dentro de um `@if` (ex.: transição de rota) ou se a
`article` virar condicional, `.required()` lança em vez de degradar. Com
diretivas o problema deixa de existir; mantendo os queries, usar opcionais e
guardar no `afterNextRender`.

**Resolução:** não há mais `viewChild` no componente. As diretivas existem
apenas quando o elemento existe, e o `afterNextRender` já garante que o DOM
está pronto antes de medir ou animar.

---

## 4. Qualidade e legibilidade

### 4.1 `delay` mágicos e `eventCallback("onComplete")` ✅ *feito em `4dd3129`*

`hero.ts:105`, `hero.ts:111`, `hero.ts:120` e `hero.ts:133` espalhavam números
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

**Resolução (alternativa B):** os três inícios viraram um mapa em
`hero/choreography.ts`:

```ts
export const ENTRANCE = { title: 0.1, copy: 0.5, actions: 1 } as const
```

O `Hero` expõe `entrance` e o template declara a posição de cada estágio com
`[at]`, substituindo o `[delay]` (que carregava o número solto). Os valores são
os mesmos de antes, então o comportamento visual não mudou — o que mudou é que
a ordem agora está em um arquivo só, e o `actions` está documentado como o
estágio final (o `onComplete` dele é o sinal para o wiggle).

**Por que não a timeline do snippet acima:** os alvos de
`SplitText(autoSplit: true)` são recriados a cada reflow. Uma timeline que
guardasse `titleWords`/`copyLines` animaria elementos que saíram do DOM, e
reconstruí-la inteira faria a entrada tocar de novo no resize. Além disso, uma
timeline única exigiria um coordenador — as etapas estão em diretivas
independentes — e o `afterNextRender` do pai roda **antes** do dos filhos, o que
criaria uma ordem de inicialização implícita.

**Limite que ficou:** os inícios são absolutos. Se a duração/stagger de um
estágio crescer, ele pode invadir o próximo, e a tabela precisa de ajuste
manual. A solução completa (position parameter relativo) exige o coordenador
acima; está condicionada a decidir se a entrada deve repetir no reflow.

> Verificação: o teste `should schedule the reveals from the choreography`
> compara o `delay` dos tweens com os valores da tabela (mutar o `at` de volta
> para um número solto faz o teste falhar), e
> `should keep the entrance stages in order` protege a invariante de que
> `actions` vem por último. No browser, alternando `prefers-reduced-motion`,
> a entrada toca de novo e a ordem observada é título → copy → ações.

### 4.2 Ease de wiggle parseado em runtime ✅ *feito em `2c6619b`*

`hero.ts:130` usava `ease: "wiggle({wiggles: 8, type: easeOut})"`. Preferir
`CustomWiggle.create("heroWiggle", { wiggles: 8, type: "easeOut" })` no setup
central e `ease: "heroWiggle"` — mais legível e sem parse por criação.

**Resolução:** `setupGsap()` registra
`CustomWiggle.create(WIGGLE_EASE, { wiggles: 8, type: "easeOut" })` depois do
`registerPlugin` (o plugin precisa estar registrado antes de `create`) e exporta
o nome `WIGGLE_EASE`. A diretiva usa `ease: WIGGLE_EASE` e o guard de `setupGsap`
garante um único registro. O teste `should run the wiggle with the registered
ease` confere o `ease` do tween e que `gsap.parseEase()` resolve o nome.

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
`shared/animation/gsap.ts`, junto de `setupGsap()`. Na Etapa B, `MAGNET_*`
foi para `directives/magnetic.ts` e `PARALLAX_TWEEN` para
`directives/parallax.ts`; as queries de mídia também ficaram em `gsap.ts`
(`MOTION_QUERY`, `POINTER_MOTION_QUERY`), para nenhuma diretiva repetir a
string.

### 4.6 Cobertura de testes ✅ *base em `a2d7ce5`, ímã em `e046e21`*

`hero.spec.ts` validava apenas os links. A base agora cobre:

1. ✅ texto estático, sem split, com `prefers-reduced-motion: reduce`;
2. ✅ revelação ativa quando a animação é permitida (título dividido em
   palavras) — cobre de passagem o registro de plugin centralizado (2.6);
3. ✅ nenhum listener pendurado após `fixture.destroy()`: cada
   `addEventListener` é conferido contra o `removeEventListener` correspondente;
4. ✅ magnet não registrado em `(pointer: coarse)` — cobre o bug 2.1;
5. ✅ apenas os dois links marcados como alvo da revelação;
6. ✅ tweens revertidos e markup do `SplitText` restaurado após
   `fixture.destroy()` — cobre o `gsap.context()` do 3.3;
7. ✅ estágios da entrada começam nos tempos de `ENTRANCE`, e `actions` é o
   último — cobre o 4.1;
8. ✅ o wiggle usa o ease registrado no setup — cobre o 4.2;
9. ✅ ciclo pull → release → pull em jsdom, com `getBoundingClientRect`
   stubado — cobre a regressão `3a365b5`.

Para isso, `src/test-setup.ts` deixou de devolver sempre `matches: false`: o mock
de `matchMedia` passou a interpretar as queries (`pointer`,
`prefers-reduced-motion`) com estado controlável por `setMediaState()` e
`resetMediaState()`. O padrão continua `reducedMotion: true` (página estática),
então nenhum outro spec mudou de comportamento.

> Armadilha encontrada: no jsdom, `window.addEventListener` é propriedade própria
> do `window` e **não** é o mesmo método de `EventTarget.prototype` — espiar só o
> protótipo perde os listeners de `scroll`/`resize`/`blur`.

> Os testes foram validados por mutação: removendo o gate `(pointer: fine)` e o
> cleanup do `blur`, os casos 3 e 4 falham e nenhum outro quebra. Removendo o
> `onDestroy` do `animateInContext`, os casos 3 e 6 falham — o teste novo cobre
> justamente o revert do contexto. Trocar o `at` por um número solto quebra o
> caso 7, e voltar ao ease em string quebra o caso 8.

> **Caso 9 (ímã).** jsdom não calcula layout, mas o `measure()` do ímã só lê
> `left/top/width/height`, então um stub de `getBoundingClientRect` basta para
> o centro ficar definido. O que o jsdom não faz sozinho é passar o tempo: o
> tween do release só executa o `overwrite` quando renderiza. `progress(1)` não
> serve — o `overwrite` usa `globalTime()` como janela de "ativo", e no fim do
> release os tweens do `quickTo` já terminaram. Um avanço de 10 ms
> (`release.time(0.01)`) reproduz o que um frame faria. Depois disso o teste
> dispara o segundo `mousemove` e exige que os **mesmos** dois tweens do
> `quickTo` estejam ativos: `toContain` sozinho não pega o bug, porque o
> `resetTo` readiciona o tween morto ao timeline — ele volta, mas sem `_pt` e
> inativo.
>
> Mutação: devolver `overwrite: "auto"` ao release quebra o caso 9 e nenhum
> outro. Devolvê-lo só ao `MAGNET_PULL` não quebra: o `overwrite` ali roda na
> primeira inicialização do tween, quando ainda não há release para matar — o
> que mata o ímã é o release reivindicar `x`/`y` na inicialização.
>
> No browser o sintoma só aparece se o ponteiro sair **enquanto o pull ainda
> está correndo** (a janela do `overwrite` é `globalTime()` na inicialização do
> release; um tween já concluído fica fora dela). Sair depois de 0,4 s não
> reproduz — por isso o teste dispara `mouseleave` imediatamente após o
> `mousemove`.

> A verificação manual no browser continua valendo para a suavidade, que nenhum
> teste unitário julga. Ao verificar: o rAF do Chrome headless fica limitado a
> ~1,5 fps, o que faz qualquer leitura de tween parecer errada. Iniciar um
> screencast pelo DevTools mantém o rAF em ~60 fps; aí dá para disparar
> `mouseenter`/`mousemove`/`mouseleave` sintéticos e comparar o `transform`.

---

## 5. Prioridades

| # | Ação | Tipo | Status |
| --- | --- | --- | --- |
| 1 | Gate do `magnetize` em `(pointer: fine)` | bug | ✅ `095a88c` |
| 2 | `quickTo` no magnetismo | performance | ✅ `bd89eda` |
| 2.1 | Não deixar `overwrite` matar o tween do `quickTo` | bug | ✅ `3a365b5` |
| 3 | Extrair as diretivas do hero (parallax, magnetic, reveals, wiggle) | arquitetura | ✅ `d43311d` |
| 4 | `listen()` + `gsap.context()` | arquitetura | ✅ `96954c0` `7388e27` |
| 5 | `registerPlugin` central + presets compartilhados | legibilidade | ✅ `473ced1` |
| 5.1 | Ordem da entrada em `choreography.ts` (timeline completa descartada) | legibilidade | ✅ `4dd3129` |
| 5.2 | `CustomWiggle.create` no setup | legibilidade | ✅ `2c6619b` |
| 6 | `alt`, `sizes`, remover IDs do CSS | a11y/LCP | ✅ `e4fc75f` `4fefffd` |
| 7 | Invalidar `zone` em `scroll`/`resize` | robustez | ✅ `293afe9` |
| 8 | Alvos explícitos na revelação dos botões (em vez de seletor implícito) | robustez | ✅ `0feb50f` |
| 9 | `ngSrcset` com variantes reais (ou loader) para o LCP | performance | pendente |
| 10 | Base de testes de animação (`matchMedia` + listeners) | testes | ✅ `a2d7ce5` |

---

## 6. Plano de execução

Três etapas, para revisão incremental:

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

### Etapa B — extração em diretivas ✅ *concluída*

- [x] Criar `shared/animation/listen.ts`. (`96954c0`)
- [x] Criar `hero/directives/split-text-reveal.ts`. (`d43311d`)
- [x] Criar `hero/directives/magnetic.ts`. (`d43311d`)
- [x] Criar `hero/directives/parallax.ts`. (`d43311d`)
- [x] Criar `hero/directives/reveal-items.ts` e `hero/directives/wiggle.ts`
      para tirar a revelação dos botões e o loop do componente. (`d43311d`)
- [x] Trocar os cleanups independentes por `animateInContext()`
      (`gsap.context` por diretiva). (`7388e27`)
- [x] Reduzir `hero.ts` a composição + links. (34 linhas em `d43311d`; hoje 38)
- [x] Ampliar `hero.spec.ts` conforme seção 4.6 (14 casos, incluindo o ciclo do
      magnet em jsdom).

### Etapa C — pendências

- [ ] `ngSrcset` com variante real (item 9) — depende de gerar o asset.

### Critérios de aceite

- `pnpm check-types` sem erros.
- `pnpm test` verde, incluindo os novos casos.
- Nenhum `addEventListener` manual sem cleanup em `hero/directives/` (tudo via
  `listen`).
- `hero.ts` abaixo de ~60 linhas.
- Comportamento idêntico em desktop com `prefers-reduced-motion: no-preference`.
- Conteúdo visível e estático com `prefers-reduced-motion: reduce`.
- Sem deslocamento residual do botão após tap em dispositivo touch.
