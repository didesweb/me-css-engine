/*
 * me-engine: genera solo las clases de me-css que se usan en el tema (UnoCSS + preset propio).
 * Documentación y herramientas de validación: README.md del repositorio me-css-engine
 *
 * Escanea los PHP y JS del tema (lo mismo que lee el purge) y escribe dos CSS que main.scss carga
 * en el sitio donde antes iba la librería, para mantener la misma cascada:
 * - assets/styles/common/_me-engine.css  → en lugar de @use "common/me" (utilidades)
 * - assets/styles/common/_me-colors.css  → en lugar de los bucles de $colors de _globals.scss
 * Solo reescribe un archivo si su contenido cambia (así el watch de Sass no recompila sin motivo).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import fg from 'fast-glob';
import { createGenerator } from '@unocss/core';
import { readTokens } from './tokens.js';
import { presetMe } from './preset-me.js';

const CONTENT = [ '**/*.php', 'assets/scripts/**/*.js' ];
const COLORS = 'me-colors';

function write( file, css ) {
    const content = `/* Generado por me-engine: no editar a mano */\n${ css }\n`;
    if ( fs.existsSync( file ) && fs.readFileSync( file, 'utf8' ) === content ) return false;
    fs.writeFileSync( file, content );
    return true;
}

export async function generateMe( themeDir ) {
    const common = path.join( themeDir, 'assets/styles/common' );
    const uno = await createGenerator( { presets: [ presetMe( readTokens( common ) ) ] } );

    const files = await fg( CONTENT, { cwd: themeDir, ignore: [ 'node_modules/**' ], absolute: true } );
    const code = files.map( f => fs.readFileSync( f, 'utf8' ) ).join( '\n' );
    const result = await uno.generate( code, { preflights: false } );

    const a = write( path.join( common, '_me-engine.css' ), result.getLayers( undefined, [ COLORS ] ) );
    const b = write( path.join( common, '_me-colors.css' ), result.getLayer( COLORS ) ?? '' );

    /* Firma de las palabras del contenido (mismo criterio que PurgeCSS): si cambia, hay que refiltrar el CSS */
    const words = [ ...new Set( code.match( /[A-Za-z0-9_-]+/g ) || [] ) ].sort().join( ' ' );
    const signature = crypto.createHash( 'md5' ).update( words ).digest( 'hex' );

    return { changed: a || b, classes: result.matched.size, signature };
}
