/*
 * Utilidades compartidas por las herramientas de validación.
 * Trabajan sobre el tema que se les pasa: usan SU me-engine y SU _variables.scss, y comparan con la
 * librería me-css original (reference/me-css) compilada con esos mismos tokens.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as sass from 'sass';
import fg from 'fast-glob';
import { createGenerator } from '@unocss/core';

const REFERENCE = path.join( path.dirname( fileURLToPath( import.meta.url ) ), '../reference/me-css' );
export const CONTENT = [ '**/*.php', 'assets/scripts/**/*.js' ];

export function themeFromArgs() {
    const theme = process.argv[ 2 ];
    if ( ! theme || ! fs.existsSync( path.join( theme, 'me-engine/preset-me.js' ) ) ) {
        console.log( `Uso: node ${ path.basename( process.argv[ 1 ] ) } <carpeta-del-tema>  (la que tiene me-engine/)` );
        process.exit( 1 );
    }
    return path.resolve( theme );
}

export const commonDir = theme => path.join( theme, 'assets/styles/common' );

/* me-css original (todas las familias + colores) con los tokens del tema */
export function referenceCss( theme ) {
    return sass.compileString( '@use "me";\n@use "colors";', { loadPaths: [ REFERENCE, commonDir( theme ) ] } ).css;
}

/* Generador UnoCSS con el preset del propio tema */
export async function themeGenerator( theme ) {
    const { readTokens } = await import( pathToFileURL( path.join( theme, 'me-engine/tokens.js' ) ) );
    const { presetMe } = await import( pathToFileURL( path.join( theme, 'me-engine/preset-me.js' ) ) );
    return createGenerator( { presets: [ presetMe( readTokens( commonDir( theme ) ) ) ] } );
}

export async function themeContent( theme ) {
    const files = await fg( CONTENT, { cwd: theme, ignore: [ 'node_modules/**' ], absolute: true } );
    return files.map( f => fs.readFileSync( f, 'utf8' ) ).join( '\n' );
}
