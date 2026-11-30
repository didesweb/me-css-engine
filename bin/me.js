#!/usr/bin/env node
/*
 * Comando "me": lanza el gulp del proyecto en el que estés (carpeta del tema).
 *   me run    → desarrollo: compila, watch y BrowserSync (tarea por defecto del gulpfile)
 *   me build  → compila una vez y termina (tarea "build")
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const TAREAS = { run: 'default', build: 'build' };
const orden = process.argv[ 2 ];

if ( ! TAREAS[ orden ] ) {
    console.log( 'Uso: me run | me build' );
    process.exit( 1 );
}

const gulp = path.join( process.cwd(), 'node_modules', '.bin', process.platform === 'win32' ? 'gulp.cmd' : 'gulp' );
if ( ! fs.existsSync( gulp ) ) {
    console.log( `No hay gulp en ${ process.cwd() }: lánzalo desde la carpeta del tema (la que tiene gulpfile.js y node_modules).` );
    process.exit( 1 );
}

/*
 * DEP0060 (util._extend) lo provoca http-proxy, dependencia de BrowserSync abandonada desde 2020:
 * no tiene arreglo actualizando y no afecta. Se silencia solo ese aviso; el resto se sigue mostrando.
 */
const env = { ...process.env, NODE_OPTIONS: `${ process.env.NODE_OPTIONS || '' } --disable-warning=DEP0060`.trim() };

const hijo = spawn( `"${ gulp }" ${ TAREAS[ orden ] }`, { stdio: 'inherit', shell: true, env } );
hijo.on( 'exit', code => process.exit( code ?? 0 ) );
