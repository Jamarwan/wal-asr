/**
 * react-native-svg ne supporte pas l'héritage de dégradés via xlink:href.
 * Cette fonction recopie les <stop> et les attributs hérités dans chaque
 * dégradé qui référence un autre dégradé.
 */
export function inlineGradientHrefs(xml: string): string {
    const parents: Record<string, { attrs: string; stops: string }> = {};

    // 1. Dégradés "complets" (avec des <stop>)
    xml.replace(
        /<(linearGradient|radialGradient)\b([^>/]*)>([\s\S]*?)<\/\1>/g,
        (match, _tag, attrs, inner) => {
            const id = /\bid="([^"]+)"/.exec(attrs)?.[1];
            if (id) parents[id] = { attrs, stops: inner };
            return match;
        }
    );

    const INHERITED = ['gradientUnits', 'gradientTransform', 'spreadMethod'];

    // 2. Dégradés auto-fermants qui pointent vers un parent
    return xml.replace(
        /<(linearGradient|radialGradient)\b([^>/]*)\/>/g,
        (match, tag, attrs) => {
            const href = /xlink:href="#([^"]+)"/.exec(attrs)?.[1];
            const parent = href ? parents[href] : undefined;
            if (!parent) return match;

            let newAttrs = attrs.replace(/\s*xlink:href="#[^"]+"/, '');
            for (const name of INHERITED) {
                if (!new RegExp(`\\b${name}=`).test(newAttrs)) {
                    const value = new RegExp(`\\b${name}="([^"]*)"`).exec(parent.attrs)?.[1];
                    if (value !== undefined) newAttrs += ` ${name}="${value}"`;
                }
            }
            return `<${tag}${newAttrs}>${parent.stops}</${tag}>`;
        }
    );
}