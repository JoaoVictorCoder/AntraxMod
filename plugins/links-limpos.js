// @name Links limpos
// @description Remove rastreadores (utm_, fbclid, gclid, si, igsh...) dos links antes de abrir.
// @author AntraxMod
const RASTREIO = /^(utm_\w+|fbclid|gclid|dclid|gbraid|wbraid|msclkid|mc_cid|mc_eid|igsh|igshid|si|ref_src|ref_url|_hsenc|_hsmi|yclid|twclid|ttclid|spm|share_id)$/i;

function limpar(href) {
    let url;
    try { url = new URL(href, location.href); } catch { return href; }
    if (!/^https?:$/.test(url.protocol) || url.origin === location.origin) return href;
    let mudou = false;
    for (const k of [...url.searchParams.keys()]) {
        // "si" só é rastreio no YouTube/Spotify; nos outros sites pode ser parâmetro legítimo
        if (k === 'si' && !/(youtube\.com|youtu\.be|spotify\.com)$/i.test(url.hostname)) continue;
        if (RASTREIO.test(k)) { url.searchParams.delete(k); mudou = true; }
    }
    return mudou ? url.toString() : href;
}

if (!window.__amodLinksLimpos) {
    window.__amodLinksLimpos = true;
    // Captura antes do site: troca o href do link na hora do clique (inclusive clique do meio).
    const tratar = (e) => {
        const a = e.target.closest?.('a[href]');
        if (!a) return;
        const novo = limpar(a.href);
        if (novo !== a.href) a.href = novo;
    };
    document.addEventListener('mousedown', tratar, true);
    document.addEventListener('click', tratar, true);
    document.addEventListener('auxclick', tratar, true);
}
