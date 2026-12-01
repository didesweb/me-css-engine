# me-css-engine

Entorno de desarrollo para temas de WordPress con **[me-css](https://didesweb.com/me-css/) bajo demanda**: gulp + Sass + BrowserSync, donde el CSS sale **solo con lo que el tema usa**, tanto en local como en producción.

- **Utilidades de me-css generadas al vuelo.** En vez de compilar la librería entera (40 familias × 9 breakpoints ≈ 760 KB) y purgarla después, `me-engine` lee los PHP y JS del tema y genera únicamente las clases que aparecen. Usa la misma sintaxis y respeta la misma cascada que me-css.
- **Todo el CSS filtrado por uso al compilar.** El resto de parciales (normalize, iconos, header…) y el CSS de cada página se filtran en cada compilación. Lo que ves en local es exactamente lo que subes: no hay paso de purge aparte.
- **Autocontenido:** cada tema lleva todo lo necesario. `npm run dev` para desarrollar y `npm run build` para compilar una vez; no hace falta tener este repositorio instalado.

```
Antes:  me-css completo ── gulp ──► 760 KB en local ── gulp production (purge) ──► 26 KB
Ahora:  me-engine + filtro por uso ── npm run dev ──► 26 KB en local = lo que se sube
```

## Requisitos

- **Node.js 24.23.0 (recomendada).** Funciona desde la 22.12, porque purgecss 9 y sass ya no admiten versiones anteriores. La recomendada está anotada en la cabecera del gulpfile y en `package.json`, solo como referencia.
- Un WordPress local servido en `http(s)://localhost/<proyecto>/`, con el tema en `wp-content/themes/<tema>/`. BrowserSync hace de proxy de esa URL.
- Opcional: [Laragon](https://laragon.org/). Si existe su certificado (`C:/laragon/etc/ssl/laragon.key`), BrowserSync sirve por https sin avisos de seguridad; si no, usa http.

## Empezar un tema

1. Copia el contenido de [`template/`](template/) en la raíz del tema, donde están `style.css` y `functions.php`.
2. Instala las dependencias del tema:
   ```bash
   npm install
   ```
3. Ajusta `assets/styles/common/_variables.scss`: breakpoints, escalas y paleta (`$colors`).
4. Arranca:
   ```bash
   npm run dev
   ```
5. Carga en WordPress los archivos compilados en `app/styles/` y `app/scripts/`.

Una vez copiada la plantilla, el tema no depende de este repositorio: lo puedes mover, borrar o actualizar sin que el tema deje de compilar.

## Comandos

Ejecútalos siempre desde la carpeta del tema, la que tiene `gulpfile.js` y `node_modules`.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Desarrollo: genera las utilidades, compila estilos y scripts, abre BrowserSync y queda vigilando cambios |
| `npm run build` | Compila una vez y termina, sin servidor ni watch |

Son atajos de `npx gulp` y `npx gulp build`, que hacen lo mismo. Usan el gulp de `node_modules` del tema, así que funcionan con cualquier versión de Node a partir de la 22.12 sin instalar nada global.

### Comando global `me` (opcional)

[`bin/me.js`](bin/me.js) ofrece `me run` y `me build` como atajo desde cualquier tema. Se instala desde una copia de este repositorio:

```bash
npm install -g .
```

Ese comando enlaza `me` a la carpeta del repositorio: si la mueves o la borras, `me` deja de funcionar. Si cambias de versión de Node (nvm, Laragon…), hay que volver a instalarlo, porque cada versión tiene sus propios paquetes globales. Por eso los comandos recomendados son los de npm.

## Qué contiene la plantilla

```
template/
├── gulpfile.js                  tareas: me, styles, scripts, serve, build
├── package.json / package-lock.json
├── me-engine/
│   ├── index.js                 escanea PHP + JS y escribe los CSS generados
│   ├── tokens.js                lee breakpoints, escalas y colores de _variables.scss
│   ├── preset-me.js             todas las familias de me-css (reglas de UnoCSS)
│   └── silenciar-dep0060.js     oculta el aviso DEP0060 de BrowserSync (ver Notas)
└── assets/                      código fuente (se compila a app/)
    ├── .htaccess                bloquea el acceso web a assets/
    ├── scripts/main.js
    └── styles/
        ├── main.scss
        └── common/
            ├── _variables.scss  tokens del proyecto
            ├── _box.scss        contenedor .box
            ├── _globals.scss    estilos base + colores generados
            ├── _normalize.scss
            ├── _utilities.scss  placeholders (%cover, %img-cover, %ml-box…)
            └── _tools.scss      ayudantes: m-ng-*, transition-*, max-line-*, center-*…
```

Al arrancar, `me-engine` crea dos archivos en `assets/styles/common/`. **No se editan a mano**, pero deben acompañar al resto de `assets/` (por ejemplo, si lo compartes con el equipo), porque `main.scss` los carga:

- `_me-engine.css`: las utilidades usadas.
- `_me-colors.css`: las clases de color usadas.

## Qué subir al servidor

La web solo carga lo compilado en `app/`. En el servidor hacen falta `app/`, los PHP del tema y `style.css`.

- **No se suben:** `gulpfile.js`, `package.json`, `package-lock.json`, `me-engine/` ni `node_modules/`. Son solo para desarrollo.
- **`assets/` es opcional:** puede estar en el servidor para compartir el código fuente con el equipo. Su `.htaccess` bloquea el acceso web (403), así que los SCSS y JS sin compilar no se pueden descargar desde el navegador. Funciona en Apache y en LiteSpeed.

## Cómo funciona

### 1. me-engine: utilidades de me-css bajo demanda

[UnoCSS](https://unocss.dev/) (solo su núcleo) con un preset propio que reproduce me-css:

- **Misma sintaxis:** `pt-20`, `pt-md-20`, `mx-a`, `d-lg-f`, `col-lg-6`, `fz-xl-48`, `bg-hv-brand-600`, `bd-md-hv-white`…
- **Mismos valores:** las escalas, los breakpoints y los colores se leen de `_variables.scss`, que es la única fuente de verdad. Si cambias un valor ahí, se regeneran las utilidades.
- **Misma cascada.** Las validaciones comprueban que cada par de clases que compiten por una propiedad gana en el mismo orden que con la librería original. Para conseguirlo:
  - me-css genera cada familia con todos sus breakpoints antes de pasar a la siguiente, así que en el motor cada familia es una capa propia. Por ejemplo, `mx-a` gana a `offset-lg-2` incluso en `lg`, igual que en me-css.
  - Dentro de una familia, las clases salen en el orden de los bucles de Sass.
  - Los colores van en `_me-colors.css`, que `_globals.scss` carga después del resto. Así `bd-brand-600` gana a `bd-md-1` (`border: 1px solid`).
  - Cada breakpoint tiene su propio bloque `@media`, aunque dos midan lo mismo, y las reglas con el mismo contenido no se fusionan.
- **Extractor por palabras:** detecta también las clases pegadas a etiquetas PHP, como `class="<?php echo $x; ?>pt-45"`.

`.box` no lo genera el motor, porque necesita un `max-width` distinto por breakpoint: está en `_box.scss`.

### 2. Filtro por uso al compilar

Cada CSS de `assets/styles/` (salvo los parciales `_*.scss`) se compila con Sass y después se filtra con PurgeCSS contra los PHP y JS del tema:

- Las palabras del contenido se leen **una sola vez por compilación**, no una vez por cada CSS.
- Se eliminan también las `@keyframes` y los `@font-face` que nadie usa.
- `admin.scss`, `login.scss` y `editor-styles.scss` **no se filtran**, porque dan estilo a pantallas de WordPress y no al HTML del tema. Están en `SIN_FILTRO`, en el gulpfile.

### 3. Watch

| Cambias… | Pasa… |
|---|---|
| un `.scss` | se recompilan los estilos |
| un `.js` de `assets/scripts/` | se minifica |
| un `.php`, un `.js` o `_variables.scss` | se regenera me-engine y, si cambian las clases usadas, se recompilan los estilos; BrowserSync recarga |

## Sintaxis de me-css

Todas las clases admiten breakpoint en medio: `{prefijo}-{bp}-{valor}`, por ejemplo `pt-md-20`. Breakpoints: `xs` `sm` `md` `lg` `xl` `xxl` `xxxl` `xxxxl`.

| Familia | Clases |
|---|---|
| Espaciado | `m-` `mt-` `mb-` `ml-` `mr-` `mx-` `my-` `p-` `pt-` `pb-` `pl-` `pr-` `px-` `py-` + número; márgenes con `-a` (auto) |
| Display | `d-n` `d-b` `d-f` `d-if` `d-ib` `d-i` `d-tb` `d-tbr` `d-tbc` |
| Flex | `fxd-r/c/rr/cr` · `fxw-w/n/wr` · `jc-c/sb/sa/fs/fe` · `ai-` `as-` `ac-` · `fxg-0…10` |
| Grid | `col-1…12` · `col-a` · `col-f` · `col-1_5…10_5` · `offset-n` · `order-n` |
| Tipografía | `fz-` `lh-` `fw-100…900` · `ta-l/c/r/j` · `tt-u/l/c/n` · `td-n/u` · `fs-i` · `whs-` `tw-` `wob-` `wow-` |
| Posición | `pos-r/a/f/s` · `t-` `r-` `b-` `l-` + número · `zi-` + número |
| Tamaño | `w-100` `w-a` `h-100` `h-a` `maw-100` `mah-100` |
| Bordes | `bd-` `bdt-` `bdb-` `bdl-` `bdr-` (grosor) · `bds-` (estilo) · `bdrs-` (radio) |
| Overflow | `ov-` `ovx-` `ovy-` + `v/h/s/a/u/c` |
| Fondo | `bgsz-cv/ct/a` · `bgr-n/x/y` · `bgc-t` |
| Otros | `cur-p/d…` · `v-v/h` · `fl-` · `cl-` · `va-` · `list-n…` · `ol-n` · `rsz-` · `bxz-` |
| Colores | `c-` `bg-` `bd-` + nombre de `$colors`; hover con `-hv-` (`bg-hv-brand-600`, `c-md-hv-white`) |

Los rangos numéricos (espaciado, `fz`, `lh`, `bdrs`, `zi`, insets, grosores) son los que definas en `_variables.scss`.

## Clases que no aparecen escritas en PHP o JS

El motor y el filtro solo ven las clases que aparecen **literalmente** en los PHP y JS del tema. Una clase que llega por otro camino desaparecería del CSS. Por ejemplo:

- clases que añade WordPress o un plugin,
- clases construidas por concatenación (`'col-lg-' . $n`),
- clases guardadas en la base de datos (contenido del editor).

Hay dos formas de solucionarlo:

- **Escribir la clase completa en algún PHP**, por ejemplo con un array de las variantes posibles en vez de concatenar.
- **Proteger esas reglas en el SCSS**, solo las necesarias y explicando por qué:
  ```scss
  /*! purgecss start ignore */
  /* Contenido del editor: las clases vienen de la base de datos */
  .contenidos h2 { … }
  /*! purgecss end ignore */
  ```

Si se añade una librería de terceros en `assets/scripts/`, exclúyela en `skippedContentGlobs` dentro del gulpfile: sus palabras conservarían CSS sin motivo.

## Añadir o cambiar utilidades

Las utilidades se definen en [`template/me-engine/preset-me.js`](template/me-engine/preset-me.js), en la función `families()`. Cada familia es una lista `[clase, { propiedad: valor }]`:

```js
[ 'cursors', statics( 'cur', 'cursor', { a: 'auto', p: 'pointer', … } ) ],
```

- **El orden importa:** las familias van en el orden de me-css, y una familia posterior gana a una anterior.
- Los valores numéricos salen de las escalas de `_variables.scss` mediante `loop()`.
- Después de cambiar algo, pasa las validaciones.

## Validar

Las herramientas de [`tools/`](tools/) comparan lo que genera el motor de un tema con me-css original ([`reference/me-css/`](reference/me-css/)), compilado con los tokens de ese mismo tema. Se ejecutan desde una copia de este repositorio:

```bash
npm install
npm run compare -- <carpeta-del-tema>
npm run check-detection -- <carpeta-del-tema>
```

| Herramienta | Comprueba |
|---|---|
| `compare` | que cada clase generada sea idéntica a la de me-css (selector, media y declaraciones), que los media vayan de menor a mayor y que el orden de la cascada coincida en todos los pares que compiten por una propiedad |
| `check-detection` | que toda clase de me-css presente en el contenido del tema se genere, y que no se genere ninguna de más |

Las dos terminan con código de error si encuentran diferencias.

## Migrar un tema que usa me-css completo

1. Copia `gulpfile.js`, `package.json`, `package-lock.json` y `me-engine/` de la plantilla, y ejecuta `npm install`.
2. En `main.scss`, sustituye `@use "common/me";` por:
   ```scss
   @use "common/box";
   @use "common/me-engine";
   ```
   Copia también `_box.scss`.
3. En `_globals.scss`, sustituye los bucles `@each $name, $color in $colors { … }` por `@include meta.load-css("me-colors");`, en el mismo sitio, y añade `@use "sass:meta";` al principio.
4. Ejecuta `npm run dev` y pasa las validaciones contra el tema.
5. `gulp production` pasa a ser `npm run build`, y ya no hace falta para subir.

`_me.scss` y `_mixins.scss` dejan de compilarse y se pueden borrar.

## Notas

- **Aviso `DEP0060` (`util._extend`).** Lo provoca `http-proxy`, una dependencia de BrowserSync abandonada desde 2020. Es inofensivo y `me-engine/silenciar-dep0060.js`, importado lo primero en el gulpfile, lo silencia (solo ese aviso; el resto se siguen mostrando).
- **Comentarios en JS.** Usa siempre `/* */`, nunca `//`: si el HTML o el JS se minifican en una sola línea, un `//` comenta todo lo que viene detrás.

## Licencia

[ISC](LICENSE) © Roque Arnás Izquierdo · me-css: [didesweb.com/me-css](https://didesweb.com/me-css/)
