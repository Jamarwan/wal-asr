// Faux module « fourre-tout » : n'importe quelle propriété est une fonction / un objet inoffensif.
function make() {
  const f = function () { return make(); };
  return new Proxy(f, {
    get: (_t, p) => {
      if (p === '__esModule') return false;
      if (p === 'then') return undefined;
      if (p === Symbol.toPrimitive) return () => '';
      return make();
    },
    apply: () => make(),
    construct: () => make(),
  });
}
module.exports = make();
