// @name Tradutor
// @description Botão "Traduzir" em cada mensagem (passe o mouse) e tradução automática opcional. Usa o Google Tradutor.
// @author AntraxMod
const A = window.AntraxMod;
if (!A) throw new Error('AntraxMod API não carregada');

const IDIOMAS = [
    ['pt', 'Português'], ['en', 'Inglês'], ['es', 'Espanhol'], ['fr', 'Francês'], ['de', 'Alemão'],
    ['it', 'Italiano'], ['ja', 'Japonês'], ['ko', 'Coreano'], ['zh-CN', 'Chinês'], ['ru', 'Russo'],
];
const NOME = Object.fromEntries(IDIOMAS.map(([c, n]) => [c, n]));

const cfg = A.settings.register('tradutor', 'Tradutor', [
    { key: 'target', type: 'select', label: 'Traduzir para', options: IDIOMAS, default: 'pt' },
    { key: 'auto', type: 'toggle', label: 'Tradução automática', description: 'Traduz sozinho mensagens de outras pessoas que estejam em outro idioma.', default: false },
]);

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-4" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>';

if (!document.getElementById('amod-tradutor-css')) {
    const css = document.createElement('style');
    css.id = 'amod-tradutor-css';
    css.textContent = `
      .amod-tr { margin-top: 4px; padding: 6px 10px; border-left: 3px solid var(--primary); border-radius: 0 6px 6px 0;
                 background: color-mix(in oklch, var(--primary) 8%, transparent); }
      .amod-tr-text { font-size: .875rem; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
      .amod-tr-meta { margin-top: 2px; font-size: 11px; color: var(--muted-foreground); display: flex; gap: 8px; }
      .amod-tr-meta button { color: inherit; text-decoration: underline; cursor: pointer; background: none; border: 0; padding: 0; font: inherit; }
      .amod-tr-meta button:hover { color: var(--foreground); }
      .amod-tr.loading .amod-tr-text { opacity: .6; font-style: italic; }`;
    document.head.append(css);
}

// ---- tradução (com cache) ----
const cache = new Map(); // `${alvo}:${texto}` -> Promise<{text, source}>
function traduzir(texto, alvo) {
    const key = alvo + ':' + texto;
    if (!cache.has(key)) {
        const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=auto&tl=' +
            encodeURIComponent(alvo) + '&q=' + encodeURIComponent(texto);
        const p = A.fetch(url).then((r) => {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            const data = JSON.parse(r.text);
            return { text: (data[0] || []).map((s) => s[0]).join(''), source: data[2] || '?' };
        });
        p.catch(() => cache.delete(key));
        cache.set(key, p);
    }
    return cache.get(key);
}

function textoDe(msg) {
    return (msg.content || '').trim();
}
// Nada para traduzir: vazio, só links, só emojis/menções/números
function traduzivel(t) {
    const limpo = t.replace(/https?:\/\/\S+/g, '').replace(/<[@#:][^>]*>/g, '').replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\d\s\p{P}\p{S}]/gu, '');
    return limpo.length >= 2;
}
const mesmoIdioma = (a, b) => a.split('-')[0].toLowerCase() === b.split('-')[0].toLowerCase();

function bloco(art) {
    return art.querySelector(':scope .amod-tr');
}
function remover(art) {
    bloco(art)?.remove();
}

async function mostrar(msg, art, { auto = false } = {}) {
    const texto = textoDe(msg);
    if (!texto || !traduzivel(texto)) {
        if (!auto) A.toast('Nada para traduzir nesta mensagem');
        return;
    }
    const alvo = cfg.get('target', 'pt');
    const conteudo = A.messages.contentElement(art);
    if (!conteudo) return;

    remover(art);
    const box = document.createElement('div');
    box.className = 'amod-tr loading';
    box.dataset.ulid = msg.ulid;
    const t = document.createElement('div');
    t.className = 'amod-tr-text';
    t.textContent = 'Traduzindo…';
    const meta = document.createElement('div');
    meta.className = 'amod-tr-meta';
    box.append(t, meta);
    if (!auto) conteudo.after(box);

    try {
        const r = await traduzir(texto, alvo);
        if (mesmoIdioma(r.source, alvo) || r.text.trim() === texto) {
            box.remove();
            if (!auto) A.toast(`Essa mensagem já está em ${NOME[alvo] || alvo}`);
            return;
        }
        // a mensagem pode ter sido re-renderizada enquanto esperávamos
        const atual = A.messages.element(msg.ulid);
        const destino = atual && A.messages.contentElement(atual);
        if (!destino) return;
        remover(atual);
        box.classList.remove('loading');
        t.textContent = r.text;
        const de = document.createElement('span');
        de.textContent = `Traduzido de ${NOME[r.source] || r.source.toUpperCase()}${auto ? ' (automático)' : ''}`;
        const fechar = document.createElement('button');
        fechar.type = 'button';
        fechar.textContent = 'ocultar';
        fechar.addEventListener('click', () => box.remove());
        meta.replaceChildren(de, fechar);
        destino.after(box);
    } catch (e) {
        if (auto) return box.remove();
        box.classList.remove('loading');
        t.textContent = 'Não foi possível traduzir: ' + e.message;
    }
}

A.messages.addButton({
    id: 'tradutor',
    label: 'Traduzir',
    icon: ICON,
    filter: (m) => !!textoDe(m),
    onClick: (msg, art) => (bloco(art) ? remover(art) : mostrar(msg, art)),
});

// ---- tradução automática ----
const autoFeitas = new Set();
A.on('message', ({ element, message }) => {
    if (!cfg.get('auto', false)) return;
    const eu = A.currentUser()?.ulid;
    if (!message.content || message.author?.ulid === eu) return;
    const chave = message.ulid + ':' + cfg.get('target', 'pt');
    if (autoFeitas.has(chave) && bloco(element)) return;
    autoFeitas.add(chave);
    void mostrar(message, element, { auto: true });
});

// Ligou a automática no painel: traduz o que já está na tela
A.on('settings', ({ id, key, value }) => {
    if (id !== 'tradutor') return;
    if (key === 'auto' && value) {
        const eu = A.currentUser()?.ulid;
        document.querySelectorAll('article[id^="message-"]').forEach((art) => {
            const m = A.messages.get(art);
            if (m && m.content && m.author?.ulid !== eu) void mostrar(m, art, { auto: true });
        });
    }
    if (key === 'auto' && !value) document.querySelectorAll('.amod-tr').forEach((b) => b.remove());
});
