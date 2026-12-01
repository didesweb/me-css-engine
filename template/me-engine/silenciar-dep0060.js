/*
    Silencia solo el aviso DEP0060 (util._extend obsoleto).
    Lo provoca http-proxy@1.18.1, dependencia de browser-sync sin mantener.
    Debe importarse lo primero en gulpfile.js. El resto de avisos se siguen mostrando.
*/

const emitir = process.emitWarning;

process.emitWarning = function (aviso, ...args) {
    const codigo = typeof args[0] === "object" ? args[0]?.code : args[1];
    if (codigo === "DEP0060") return;
    return emitir.call(process, aviso, ...args);
};
