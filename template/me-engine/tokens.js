/*
 * Lee los tokens del _variables.scss del proyecto: breakpoints, escalas numéricas y colores.
 * Una sola fuente de verdad: lo que se cambie en Sass llega al motor sin duplicarlo.
 */
import * as sass from 'sass';

const BREAKPOINTS = [ 'xs', 'sm', 'md', 'lg', 'xl', 'xxl', 'xxxl', 'xxxxl' ];

/* Escalas: nombre en el motor → variables Sass [desde, hasta, paso, unidad] (desde fijo si no existe) */
const SCALES = {
    space:      [ 0, 'space-to', 'space-step', 'space-unit' ],
    inset:      [ 'inset-from', 'inset-to', 'inset-step', 'inset-unit' ],
    font:       [ 'font-from', 'font-to', 'font-step', 'font-unit' ],
    line:       [ 'line-from', 'line-to', 'line-step', 'line-unit' ],
    radius:     [ 'border-from', 'border-to', 'border-step', 'border-unit' ],
    borderSize: [ 'border-size-from', 'border-size-to', 'border-size-step', 'border-size-unit' ],
    zIndex:     [ 'zi-from', 'zi-to', 'zi-step', 'zi-unit' ],
};

export function readTokens( stylesCommonDir ) {
    const vars = new Set( Object.values( SCALES ).flat().filter( v => typeof v === 'string' ) );
    const scss = `
        @use "variables" as *;
        tokens {
            columns: #{$columns-number};
            ${ [ ...vars ].map( v => `${ v }: "#{$${ v }}";` ).join( '\n' ) }
            ${ BREAKPOINTS.map( bp => `bp-${ bp }: #{$${ bp }};` ).join( '\n' ) }
            @each $name, $color in $colors {
                color-#{$name}: #{$color};
            }
        }
    `;
    const css = sass.compileString( scss, { loadPaths: [ stylesCommonDir ], style: 'expanded' } ).css;

    const raw = {};
    const tokens = { columns: 12, breakpoints: [], colors: {}, scales: {} };
    for ( const [ , prop, value ] of css.matchAll( /^\s*([\w-]+):\s*(.+);$/gm ) ) {
        if ( prop === 'columns' ) tokens.columns = Number( value );
        else if ( prop.startsWith( 'bp-' ) ) tokens.breakpoints.push( [ prop.slice( 3 ), value ] );
        else if ( prop.startsWith( 'color-' ) ) tokens.colors[ prop.slice( 6 ) ] = value;
        else raw[ prop ] = value.replace( /^"|"$/g, '' );
    }
    for ( const [ name, [ from, to, step, unit ] ] of Object.entries( SCALES ) ) {
        tokens.scales[ name ] = {
            from: typeof from === 'number' ? from : Number( raw[ from ] ),
            to: Number( raw[ to ] ),
            step: Number( raw[ step ] ),
            unit: raw[ unit ],
        };
    }
    return tokens;
}
