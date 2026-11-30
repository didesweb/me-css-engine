/*
 * Uso: node tools/compare.mjs <carpeta-del-tema>
 *
 * Compara lo que genera me-engine para ese tema con me-css original (reference/me-css + sus tokens):
 * 1. Reglas: cada clase generada tiene el mismo selector, media query y declaraciones.
 * 2. Media queries: dentro de cada familia, de menor a mayor (móvil primero).
 * 3. Cascada: cada par de clases que compiten por una propiedad (o una y su abreviada:
 *    margin/margin-top, border/border-color, flex/flex-grow…) con la misma especificidad
 *    gana en el mismo orden que en me-css.
 */
import postcss from 'postcss';
import { themeFromArgs, referenceCss, themeGenerator, themeContent } from './lib.mjs';

const theme = themeFromArgs();
const uno = await themeGenerator( theme );
const { css } = await uno.generate( await themeContent( theme ), { preflights: false } );
const ref = referenceCss( theme );

/* media|selector → { propiedad: valor } y su posición en la hoja */
function index( source ) {
    const rules = new Map();
    const pos = new Map();
    let i = 0;
    postcss.parse( source ).walkRules( rule => {
        i++;
        const media = rule.parent.type === 'atrule' ? rule.parent.params.replace( /\s+/g, '' ) : '';
        const decls = {};
        rule.walkDecls( d => { decls[ d.prop ] = d.value.trim(); } );
        for ( const sel of rule.selectors ) {
            const key = `${ media }|${ sel.trim() }`;
            rules.set( key, { ...( rules.get( key ) || {} ), ...decls } );
            pos.set( key, i );
        }
    } );
    return { rules, pos };
}

const gen = index( css );
const me = index( ref );

let ok = 0;
const distintas = [];
const inexistentes = [];
for ( const [ key, decls ] of gen.rules ) {
    const expected = me.rules.get( key );
    if ( ! expected ) { inexistentes.push( key ); continue; }
    const iguales = Object.keys( decls ).every( p => decls[ p ] === expected[ p ] ) && Object.keys( decls ).length === Object.keys( expected ).length;
    if ( iguales ) ok++;
    else distintas.push( `${ key }\n    motor:  ${ JSON.stringify( decls ) }\n    me-css: ${ JSON.stringify( expected ) }` );
}

const desordenadas = css.split( '/* layer:' ).slice( 1 ).filter( block => {
    const w = [ ...block.matchAll( /@media\s+\(min-width: (\d+)px\)/g ) ].map( m => Number( m[ 1 ] ) );
    return ! w.every( ( x, i ) => i === 0 || x >= w[ i - 1 ] );
} ).map( block => block.slice( 0, block.indexOf( '*/' ) ).trim() );

const overlaps = ( a, b ) => a === b || a.startsWith( b + '-' ) || b.startsWith( a + '-' );
const keys = [ ...gen.rules.keys() ].filter( k => me.pos.has( k ) );
const cascada = [];
let pares = 0;
for ( let i = 0; i < keys.length; i++ ) {
    for ( let j = i + 1; j < keys.length; j++ ) {
        const [ a, b ] = [ keys[ i ], keys[ j ] ];
        if ( a.includes( ':hover' ) !== b.includes( ':hover' ) ) continue;
        const pa = Object.keys( gen.rules.get( a ) );
        const pb = Object.keys( gen.rules.get( b ) );
        if ( ! pa.some( x => pb.some( y => overlaps( x, y ) ) ) ) continue;
        pares++;
        if ( Math.sign( gen.pos.get( a ) - gen.pos.get( b ) ) !== Math.sign( me.pos.get( a ) - me.pos.get( b ) ) ) cascada.push( `${ a }  ↔  ${ b }` );
    }
}

console.log( `Clases generadas: ${ gen.rules.size }` );
console.log( `Idénticas a me-css: ${ ok } · distintas: ${ distintas.length }` );
console.log( `No existen en me-css (el motor admite más que la librería): ${ inexistentes.length }` );
console.log( `Media queries móvil primero en cada familia: ${ desordenadas.length ? 'NO en ' + desordenadas.join( ', ' ) : 'sí' }` );
console.log( `Pares que compiten por una propiedad: ${ pares } · en distinto orden que me-css: ${ cascada.length }` );
for ( const list of [ distintas, inexistentes, cascada ] ) if ( list.length ) console.log( '\n' + list.join( '\n' ) );
process.exit( distintas.length || cascada.length || desordenadas.length ? 1 : 0 );
