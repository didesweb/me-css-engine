/*
 * Preset me-css para UnoCSS: todas las familias de _me.scss + colores de _globals.scss.
 *
 * Sintaxis idéntica a me-css:
 *   pt-20 · pt-md-20 · mx-a · d-lg-f · col-lg-6 · fz-xl-48 · bg-hv-primary-600 · bd-md-hv-white
 *
 * Orden (la cascada tiene que ser la misma que con me-css):
 * - me-css genera cada familia con todos sus breakpoints antes de pasar a la siguiente
 *   (grid base, grid sm, grid md… y luego márgenes base, márgenes sm…). Por eso cada familia
 *   va en su propia capa de UnoCSS, en el orden de _me.scss: dentro de cada capa sale primero
 *   la base y luego los media queries de menor a mayor.
 * - Dentro de una familia, cada clase es una regla estática en el mismo orden que los bucles
 *   de Sass (UnoCSS ordena por índice de regla): d-n antes que d-f, m-0…m-105 antes que ml-0…
 * - Los colores van en la última capa: en me-css se generan en _globals.scss, después de la librería.
 */

const OVERFLOW = { v: 'visible', h: 'hidden', s: 'scroll', a: 'auto', u: 'unset', c: 'clip' };

const HALF_COLS = {
    '1_5': '12%', '2_5': '20%', '3_5': '29.1667%', '4_5': '37.5%', '5_5': '45.8333%',
    '6_5': '54.1667%', '7_5': '62.5%', '8_5': '70.8333%', '9_5': '80%', '10_5': '88%',
};

/* Mismo redondeo que Sass (10 decimales) para los % del grid */
const pct = n => `${ Number( n.toFixed( 10 ) ) }%`;

/* prefijo + { sufijo: valor } → [[clase, declaraciones], ...] */
const statics = ( prefix, prop, values ) => Object.entries( values ).map( ( [ k, v ] ) => [ `${ prefix }-${ k }`, { [ prop ]: v } ] );

/* Bucle de escala como los mixins *-loop de Sass: prefijo-N para N en la escala */
const loop = ( prefix, props, s, value ) => {
    const out = [];
    for ( let n = s.from; n <= s.to; n += s.step ) {
        out.push( [ `${ prefix }-${ n }`, Object.fromEntries( props.map( p => [ p, value( n ) ] ) ) ] );
    }
    return out;
};

/* Familias en el orden de _me.scss. Cada una devuelve sus clases en el orden del mixin. */
function families( { scales, columns } ) {
    const px = s => n => `${ n }${ s.unit }`;
    const cols = [];
    for ( let n = 1; n <= columns; n++ ) {
        const w = pct( ( 100 * n ) / columns );
        cols.push( [ `col-${ n }`, { flex: `0 0 ${ w }`, 'max-width': w } ] );
    }

    return [
        [ 'positions', statics( 'pos', 'position', { s: 'static', r: 'relative', a: 'absolute', f: 'fixed' } ) ],
        [ 'insets', [
            ...loop( 't', [ 'top' ], scales.inset, px( scales.inset ) ),
            ...loop( 'r', [ 'right' ], scales.inset, px( scales.inset ) ),
            ...loop( 'b', [ 'bottom' ], scales.inset, px( scales.inset ) ),
            ...loop( 'l', [ 'left' ], scales.inset, px( scales.inset ) ),
        ] ],
        [ 'floats', statics( 'fl', 'float', { l: 'left', r: 'right', n: 'none' } ) ],
        [ 'clears', statics( 'cl', 'clear', { n: 'none', l: 'left', r: 'right', b: 'both' } ) ],
        [ 'boxSizings', statics( 'bxz', 'box-sizing', { cb: 'content-box', bb: 'border-box', in: 'inherit' } ) ],
        [ 'overflows', [
            ...statics( 'ov', 'overflow', OVERFLOW ),
            ...statics( 'ovx', 'overflow-x', OVERFLOW ),
            ...statics( 'ovy', 'overflow-y', OVERFLOW ),
        ] ],
        [ 'resizes', statics( 'rsz', 'resize', { n: 'none', b: 'both', h: 'horizontal', v: 'vertical' } ) ],
        [ 'cursors', statics( 'cur', 'cursor', { a: 'auto', d: 'default', c: 'crosshair', ha: 'hand', he: 'help', m: 'move', p: 'pointer', t: 'text' } ) ],
        [ 'fontWeights', [
            ...statics( 'fw', 'font-weight', { n: 'normal', b: 'bold', lr: 'lighter', br: 'bolder' } ),
            ...[ 100, 200, 300, 400, 500, 600, 700, 800, 900 ].map( w => [ `fw-${ w }`, { 'font-weight': String( w ) } ] ),
        ] ],
        [ 'fontStyles', statics( 'fs', 'font-style', { n: 'normal', i: 'italic', o: 'oblique' } ) ],
        [ 'verticalAligns', statics( 'va', 'vertical-align', { bl: 'baseline', t: 'top', m: 'middle', b: 'bottom', tb: 'text-bottom', tt: 'text-top' } ) ],
        [ 'textAligns', statics( 'ta', 'text-align', { l: 'left', r: 'right', c: 'center', j: 'justify' } ) ],
        [ 'visibilitys', statics( 'v', 'visibility', { v: 'visible', h: 'hidden', c: 'collapse' } ) ],
        [ 'textTransforms', statics( 'tt', 'text-transform', { l: 'lowercase', u: 'uppercase', c: 'capitalize', n: 'none' } ) ],
        [ 'textDecorations', statics( 'td', 'text-decoration', { n: 'none', u: 'underline', o: 'overline', l: 'line-through' } ) ],
        [ 'whiteSpaces', statics( 'whs', 'white-space', { n: 'normal', p: 'pre', nw: 'nowrap', pw: 'pre-wrap', pl: 'pre-line' } ) ],
        [ 'whiteSpaceCollapses', statics( 'whsc', 'white-space-collapse', { n: 'normal', k: 'keep-all', l: 'loose', bs: 'break-strict', ba: 'break-all' } ) ],
        [ 'textWraps', statics( 'tw', 'text-wrap', { w: 'wrap', n: 'nowrap', b: 'balance', p: 'pretty', s: 'stable', a: 'auto' } ) ],
        [ 'wordBreaks', statics( 'wob', 'word-break', { n: 'normal', k: 'keep-all', ba: 'break-all' } ) ],
        /* wow-s y wow-b se generan otra vez al final de margins (ver más abajo): gana esa posición */
        [ 'wordWraps', statics( 'wow', 'word-wrap', { nm: 'normal', n: 'none', u: 'unrestricted' } ) ],
        [ 'backgrounds', [
            ...statics( 'bgsz', 'background-size', { a: 'auto', ct: 'contain', cv: 'cover' } ),
            ...statics( 'bgr', 'background-repeat', { n: 'no-repeat', x: 'repeat-x', y: 'repeat-y', sp: 'space', rd: 'round' } ),
            ...statics( 'bgc', 'background-color', { t: 'transparent' } ),
        ] ],
        [ 'listStyles', statics( 'list', 'list-style-type', { n: 'none', d: 'disc', c: 'circle', s: 'square', dc: 'decimal', dclz: 'decimal-leading-zero' } ) ],
        [ 'outlines', statics( 'ol', 'outline', { n: 'none' } ) ],
        [ 'displays', statics( 'd', 'display', { n: 'none', i: 'inline', ib: 'inline-block', b: 'block', tb: 'table', tbr: 'table-row', tbc: 'table-cell', f: 'flex', if: 'inline-flex' } ) ],
        [ 'flexDirections', [
            ...statics( 'fxd', 'flex-direction', { c: 'column', cr: 'column-reverse', r: 'row', rr: 'row-reverse' } ),
            ...statics( 'fxw', 'flex-wrap', { n: 'nowrap', w: 'wrap', wr: 'wrap-reverse' } ),
        ] ],
        [ 'justifyContents', statics( 'jc', 'justify-content', { c: 'center', fe: 'flex-end', fs: 'flex-start', sa: 'space-around', sb: 'space-between' } ) ],
        [ 'alignSelfs', statics( 'as', 'align-self', { a: 'auto', b: 'baseline', c: 'center', fe: 'flex-end', fs: 'flex-start', s: 'stretch' } ) ],
        [ 'alignContents', statics( 'ac', 'align-content', { c: 'center', fe: 'flex-end', fs: 'flex-start', s: 'stretch', sa: 'space-around', sb: 'space-between' } ) ],
        [ 'alignItems', statics( 'ai', 'align-items', { b: 'baseline', c: 'center', fe: 'flex-end', fs: 'flex-start', s: 'stretch' } ) ],
        [ 'flexGrows', loop( 'fxg', [ 'flex-grow' ], { from: 0, to: 10, step: 1 }, n => String( n ) ) ],
        [ 'borderStyles', statics( 'bds', 'border-style', { n: 'none', h: 'hidden', dt: 'dotted', ds: 'dashed', s: 'solid', db: 'double', dtds: 'dot-dash', dtdtds: 'dot-dot-dash', w: 'wave', g: 'groove', r: 'ridge', i: 'inset', o: 'outset' } ) ],
        [ 'sizes', [
            [ 'w-100', { width: '100%' } ], [ 'h-100', { height: '100%' } ],
            [ 'w-a', { width: 'auto' } ], [ 'h-a', { height: 'auto' } ],
            [ 'maw-100', { 'max-width': '100%' } ], [ 'mah-100', { 'max-height': '100%' } ],
        ] ],
        [ 'grids', [
            [ 'col-a', { flex: '0 0 auto', width: 'auto', 'max-width': '100%' } ],
            [ 'col-f', { flex: '1 0 0', 'max-width': '100%', 'min-width': '0' } ],
            ...cols,
            ...Object.entries( HALF_COLS ).map( ( [ k, w ] ) => [ `col-${ k }`, { flex: `0 0 ${ w }`, 'max-width': w } ] ),
            ...cols.map( ( [ , ], i ) => [ `offset-${ i + 1 }`, { 'margin-left': pct( ( 100 * ( i + 1 ) ) / columns ) } ] ),
            ...cols.map( ( [ , ], i ) => [ `order-${ i + 1 }`, { order: String( i + 1 ) } ] ),
        ] ],
        [ 'margins', [
            [ 'm-a', { margin: 'auto' } ],
            [ 'mx-a', { 'margin-right': 'auto', 'margin-left': 'auto' } ],
            [ 'my-a', { 'margin-top': 'auto', 'margin-bottom': 'auto' } ],
            [ 'ml-a', { 'margin-left': 'auto' } ],
            [ 'mr-a', { 'margin-right': 'auto' } ],
            [ 'mt-a', { 'margin-top': 'auto' } ],
            [ 'mb-a', { 'margin-bottom': 'auto' } ],
            ...loop( 'm', [ 'margin' ], scales.space, px( scales.space ) ),
            ...loop( 'ml', [ 'margin-left' ], scales.space, px( scales.space ) ),
            ...loop( 'mr', [ 'margin-right' ], scales.space, px( scales.space ) ),
            ...loop( 'mx', [ 'margin-left', 'margin-right' ], scales.space, px( scales.space ) ),
            ...loop( 'mt', [ 'margin-top' ], scales.space, px( scales.space ) ),
            ...loop( 'mb', [ 'margin-bottom' ], scales.space, px( scales.space ) ),
            ...loop( 'my', [ 'margin-top', 'margin-bottom' ], scales.space, px( scales.space ) ),
            [ 'wow-s', { 'word-wrap': 'suppress' } ],
            [ 'wow-b', { 'word-wrap': 'break-word' } ],
        ] ],
        [ 'paddings', [
            ...loop( 'p', [ 'padding' ], scales.space, px( scales.space ) ),
            ...loop( 'pl', [ 'padding-left' ], scales.space, px( scales.space ) ),
            ...loop( 'pr', [ 'padding-right' ], scales.space, px( scales.space ) ),
            ...loop( 'px', [ 'padding-left', 'padding-right' ], scales.space, px( scales.space ) ),
            ...loop( 'pt', [ 'padding-top' ], scales.space, px( scales.space ) ),
            ...loop( 'pb', [ 'padding-bottom' ], scales.space, px( scales.space ) ),
            ...loop( 'py', [ 'padding-top', 'padding-bottom' ], scales.space, px( scales.space ) ),
        ] ],
        [ 'fontSizes', loop( 'fz', [ 'font-size' ], scales.font, px( scales.font ) ) ],
        [ 'lineHeights', loop( 'lh', [ 'line-height' ], scales.line, px( scales.line ) ) ],
        [ 'borderRadius', loop( 'bdrs', [ 'border-radius' ], scales.radius, px( scales.radius ) ) ],
        [ 'borderSizes', [ [ 'bd', 'border' ], [ 'bdt', 'border-top' ], [ 'bdb', 'border-bottom' ], [ 'bdl', 'border-left' ], [ 'bdr', 'border-right' ] ]
            .flatMap( ( [ p, prop ] ) => loop( p, [ prop ], scales.borderSize, n => `${ n }${ scales.borderSize.unit } solid` ) ) ],
        [ 'zIndex', loop( 'zi', [ 'z-index' ], scales.zIndex, px( scales.zIndex ) ) ],
    ];
}

export function presetMe( tokens ) {
    const bpNames = tokens.breakpoints.map( ( [ name ] ) => name );

    const rules = [];
    const layers = {};
    families( tokens ).forEach( ( [ name, items ], i ) => {
        const layer = `me-${ String( i + 1 ).padStart( 2, '0' ) }-${ name }`;
        layers[ layer ] = i + 1;
        for ( const [ cls, decls ] of items ) rules.push( [ cls, decls, { layer, noMerge: true } ] );
    } );

    /*
     * Colores: última capa, en el orden del mapa $colors (c, bg, bd por color).
     * noMerge en todas las reglas: UnoCSS junta las que tienen el mismo contenido
     * (.c-white y .c-text-headings-light son #fff) y eso cambiaría su posición.
     */
    layers[ 'me-colors' ] = Object.keys( layers ).length + 1;
    /* Un objeto meta por regla: UnoCSS guarda en él el índice (meta.__index) que usa para ordenar */
    const color = () => ( { layer: 'me-colors', noMerge: true } );
    for ( const [ name, value ] of Object.entries( tokens.colors ) ) {
        rules.push( [ `c-${ name }`, { color: value }, color() ] );
        rules.push( [ `bg-${ name }`, { 'background-color': value }, color() ] );
        rules.push( [ `bd-${ name }`, { 'border-color': value }, color() ] );
    }

    /*
     * Un @media por breakpoint aunque midan lo mismo (xxl, xxxl y xxxxl = 1400px): me-css los
     * genera en bloques separados y en ese orden. Con el mismo texto UnoCSS los fundiría en uno
     * y mezclaría el orden; un espacio de más (inocuo) mantiene cada bloque aparte.
     */
    const seen = {};
    const mediaOf = Object.fromEntries( tokens.breakpoints.map( ( [ name, width ] ) => {
        seen[ width ] = ( seen[ width ] ?? -1 ) + 1;
        return [ name, `@media ${ ' '.repeat( seen[ width ] ) }(min-width: ${ width })` ];
    } ) );

    const variants = [
        /* Breakpoint en medio: pt-md-20 → pt-20 dentro de @media (min-width: 768px) */
        {
            name: 'me-breakpoint',
            match( matcher ) {
                const m = matcher.match( new RegExp( `^([a-z]+)-(${ bpNames.join( '|' ) })-(.+)$` ) );
                if ( ! m ) return;
                return {
                    matcher: `${ m[ 1 ] }-${ m[ 3 ] }`,
                    parent: [ mediaOf[ m[ 2 ] ], bpNames.indexOf( m[ 2 ] ) + 1 ],
                };
            },
        },
        /* Hover: bg-hv-white → bg-white con :hover */
        {
            name: 'me-hover',
            match( matcher ) {
                const m = matcher.match( /^(c|bg|bd)-hv-(.+)$/ );
                if ( ! m ) return;
                return { matcher: `${ m[ 1 ] }-${ m[ 2 ] }`, selector: s => `${ s }:hover` };
            },
        },
    ];

    /*
     * Extractor por palabras (como PurgeCSS): en PHP las clases van pegadas a etiquetas
     * (class="...?>pt-45", "py-xl-35<?php") y el extractor por defecto de UnoCSS no corta en < ni >.
     */
    const extractors = [ {
        name: 'me-words',
        order: 0,
        extract: ( { code } ) => code.match( /[a-z][a-z0-9_-]*[a-z0-9]/g ) || [],
    } ];

    return { name: 'preset-me', rules, variants, extractors, extractorDefault: false, layers };
}
