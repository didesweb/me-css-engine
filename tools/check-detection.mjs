/*
 * Uso: node tools/check-detection.mjs <carpeta-del-tema>
 *
 * Comprueba que me-engine detecta todas las clases de me-css que aparecen en el contenido del tema.
 * Referencia: cualquier palabra del contenido (mismo extractor que PurgeCSS) que sea una clase de
 * me-css original. Si el motor no la genera, se perdería en el CSS.
 */
import { themeFromArgs, referenceCss, themeGenerator, themeContent } from './lib.mjs';

const theme = themeFromArgs();
const content = await themeContent( theme );
const words = new Set( content.match( /[A-Za-z0-9_-]+/g ) || [] );

const meClasses = new Set( [ ...referenceCss( theme ).replace( /\/\*[\s\S]*?\*\//g, '' ).matchAll( /\.([a-z][a-z0-9_-]*)(?=[\s{:,.>[])/g ) ].map( m => m[ 1 ] ) );
const usadas = [ ...meClasses ].filter( c => words.has( c ) && c !== 'box' );

const uno = await themeGenerator( theme );
const { matched } = await uno.generate( content, { preflights: false } );

const perdidas = usadas.filter( c => ! matched.has( c ) );
const deMas = [ ...matched ].filter( c => ! words.has( c ) );

console.log( `Clases de me-css en el contenido: ${ usadas.length } · generadas por el motor: ${ matched.size }` );
console.log( `Perdidas (en el contenido, no generadas): ${ perdidas.join( ' ' ) || '(ninguna)' }` );
console.log( `De más (generadas, no en el contenido): ${ deMas.join( ' ' ) || '(ninguna)' }` );
process.exit( perdidas.length ? 1 : 0 );
