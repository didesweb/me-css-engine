/*
    Workflow moderno: Sass + BrowserSync + Terser + PurgeCSS
    Versión de Node recomendada: 24.23.0
    Roque Arnás Izquierdo
    https://didesweb.com/
*/

import "./me-engine/silenciar-dep0060.js";
import gulp from "gulp";
import browserSync from "browser-sync";
import plumber from "gulp-plumber";
import cleanCSS from "gulp-clean-css";
import terser from "gulp-terser";
import fs from "node:fs";
import fg from "fast-glob";
import { PurgeCSS, ExtractorResultSets, defaultOptions, standardizeSafelist } from "purgecss";
import { finished } from "node:stream/promises";
import * as sass from "sass";
import through from "through2";
import Vinyl from "vinyl";
import { generateMe } from "./me-engine/index.js";

const server = browserSync.create();

/* ----------------------------------------------------- */
/* CONFIG */
/* ----------------------------------------------------- */
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const projectName = path.basename(path.resolve(__dirname, '../../..'));
/* Certificado SSL local (Laragon). Si no existe, BrowserSync sirve por http */
const SSL = {
    key:  "C:/laragon/etc/ssl/laragon.key",
    cert: "C:/laragon/etc/ssl/laragon.crt"
};
const proxyPath = `${fs.existsSync(SSL.key) ? "https" : "http"}://localhost/${projectName}`;
/* const proxyPath = "localhost/nombre_del_proyecto"; */

const paths = { 
    styles: { 
        src: ["assets/styles/**/*.scss", "!assets/styles/**/_*.scss"], 
        dest: "app/styles" 
    },
    scripts: { 
        src: "assets/scripts/**/*.js", 
        dest: "app/scripts"
    }
};

/* ----------------------------------------------------- */
/* HELPERS */
/* ----------------------------------------------------- */

/*
 * CSS bajo demanda: cada CSS sale solo con las reglas que usa el tema, en desarrollo y en producción
 * (lo que se compila en local es lo que se sube; ya no hay paso de purge aparte).
 * - me-css lo genera me-engine (solo lo usado); el resto de common (animate, iconos, header…) y el CSS
 *   de cada página se filtra por uso al compilar, con PurgeCSS.
 * - content: PHP del tema + JS propio (clases que se añaden por JS: is-open, modales, HTML generado…).
 *   Si se añade una librería de terceros a assets/scripts, excluirla en skippedContentGlobs
 *   (los "!" dentro de content no funcionan): sus palabras salvarían clases sin motivo
 * - keyframes / fontFace: elimina también @keyframes y @font-face que nadie usa
 * - admin / login / editor-styles no se filtran: dan estilo a pantallas de WordPress, no al HTML del tema
 */
const CONTENT = ["**/*.php", "assets/scripts/**/*.js"];
const SIN_FILTRO = ["admin.scss", "login.scss", "editor-styles.scss"];
const OPCIONES_FILTRO = { skippedContentGlobs: ["node_modules/**"], keyframes: true, fontFace: true };

/* Palabras del contenido (mismo extractor que PurgeCSS): se leen una vez por compilación, no una por CSS */
async function selectoresUsados() {
    const sets = new ExtractorResultSets([]);
    for (const file of await fg(CONTENT, { ignore: OPCIONES_FILTRO.skippedContentGlobs })) {
        sets.merge(defaultOptions.defaultExtractor(fs.readFileSync(file, "utf8")));
    }
    return sets;
}

async function filtrarPorUso(css, selectores) {
    const purger = new PurgeCSS();
    purger.options = { ...defaultOptions, ...OPCIONES_FILTRO, safelist: standardizeSafelist() };
    return (await purger.getPurgedCSS([{ raw: css }], selectores))[0].css;
}

function compileSassModern(src, dest) {
    const selectores = selectoresUsados();
    return gulp.src(src)
        .pipe(plumber())
        .pipe(
            through.obj((file, enc, cb) => {
                (async () => {
                    const result = sass.compile(file.path, {
                        style: "expanded"
                    });

                    let css = result.css;
                    if (!SIN_FILTRO.includes(path.basename(file.path))) {
                        css = await filtrarPorUso(css, await selectores);
                    }

                    return new Vinyl({
                        cwd: file.cwd,
                        base: file.base,
                        path: file.path.replace(/\.scss$/, ".css"),
                        contents: Buffer.from(css)
                    });
                })().then(
                    (cssFile) => cb(null, cssFile),
                    (err) => { console.error(err); cb(err); }
                );
            })
        )
        .pipe(cleanCSS())
        .pipe(gulp.dest(dest))
        .pipe(server.stream());
}

/* ----------------------------------------------------- */
/* TASKS */
/* ----------------------------------------------------- */

/* BrowserSync */
export function serve() {
    server.init({
        proxy: proxyPath,
        /* Certificado de Laragon si existe (ya es de confianza en Windows: evita el aviso "no es seguro") */
        https: fs.existsSync(SSL.key) ? SSL : undefined,
        startPath: `/${projectName}/`,
        notify: false
    });

    gulp.watch("**/*.php").on("change", server.reload);
}

/* Sass global */
export function styles() {
    return compileSassModern(paths.styles.src, paths.styles.dest);
}

/*
 * me-css bajo demanda (me-engine/): escanea PHP + JS del tema y genera solo las utilidades usadas
 * en assets/styles/common/_me-engine.css y _me-colors.css, que main.scss carga donde iba la librería.
 * Solo reescribe si hay cambios.
 */
let firmaContenido = "";
export async function me() {
    const { changed, classes, signature } = await generateMe(__dirname);
    firmaContenido = signature;
    if (changed) console.log(`me-engine: ${classes} clases`);
}

/*
 * Watch de PHP/JS: el CSS depende del contenido (clases usadas), así que se regenera me-engine y,
 * si cambian las palabras del contenido o los .css generados, se recompilan los estilos.
 */
async function meWatch() {
    const { changed, classes, signature } = await generateMe(__dirname);
    if (!changed && signature === firmaContenido) return;
    firmaContenido = signature;
    if (changed) console.log(`me-engine: ${classes} clases`);
    await finished(styles().resume());
}

/* JS global */
export function scripts() {
    return gulp.src(paths.scripts.src)
        .pipe(plumber())
        .pipe(terser())
        .pipe(gulp.dest(paths.scripts.dest))
        .pipe(server.stream());
}

/* ----------------------------------------------------- */
/* WATCHERS */
/* ----------------------------------------------------- */
export function watchFiles() {
    gulp.watch("assets/styles/**/*.scss", styles);
    gulp.watch(paths.scripts.src, scripts);
    /* Clases nuevas en PHP/JS o cambios de tokens → regenerar me-engine y, si hace falta, los estilos */
    gulp.watch(["**/*.php", "assets/scripts/**/*.js", "assets/styles/common/_variables.scss", "!node_modules/**"], meWatch);
}

/* ----------------------------------------------------- */
/* MODERN TASKS */
/* ----------------------------------------------------- */

/* Desarrollo */
export const dev = gulp.series(
    me,
    gulp.parallel(styles, scripts),
    gulp.parallel(serve, watchFiles)
);

/* Build (me build): compila una vez sin watch ni servidor (el CSS ya sale filtrado por uso, igual que en desarrollo) */
export const build = gulp.series(
    me,
    gulp.parallel(styles, scripts)
);

/* Default */
export default dev;
