// AntraxMod: API interna para plugins (roda na página do Antrax, antes dos plugins).
// Uso nos plugins: window.AntraxMod (veja API.md na pasta do mod).
(() => {
    if (window.AntraxMod) return;

    const BRIDGE = '__ANTRAXMOD__';
    const send = (msg) => console.log(BRIDGE + JSON.stringify(msg));

    // ---------- React ----------
    function fiberOf(el) {
        if (!el) return null;
        const k = Object.keys(el).find((k) => k.startsWith('__reactFiber'));
        return k ? el[k] : null;
    }
    /** Sobe pela árvore React a partir de um elemento até achar props que passem no teste. */
    function findProps(el, test, maxDepth = 40) {
        let f = fiberOf(el);
        const ok = typeof test === 'string' ? (p) => test in p : test;
        for (let i = 0; f && i < maxDepth; i++, f = f.return) {
            const p = f.memoizedProps;
            if (p && typeof p === 'object' && ok(p)) return p;
        }
        return null;
    }

    // ---------- Eventos ----------
    const listeners = new Map();
    function on(evt, fn) {
        if (!listeners.has(evt)) listeners.set(evt, new Set());
        listeners.get(evt).add(fn);
        return () => listeners.get(evt)?.delete(fn);
    }
    function emit(evt, payload) {
        for (const fn of listeners.get(evt) ?? []) {
            try {
                fn(payload);
            } catch (e) {
                console.error('[AntraxMod] listener', evt, e);
            }
        }
    }

    // ---------- Mensagens ----------
    const SEL_ARTICLE = 'article[id^="message-"]';
    const SEL_CONTENT = '.whitespace-pre-wrap';
    const SEL_TOOLBAR = ':scope > div.absolute';

    function articleOf(x) {
        if (!x) return null;
        if (typeof x === 'string') return document.getElementById('message-' + x);
        return x.closest?.(SEL_ARTICLE) ?? null;
    }
    function messageOf(x) {
        const art = articleOf(x);
        return art ? findProps(art, (p) => p.message && p.target, 6)?.message ?? null : null;
    }
    function listProps() {
        const art = document.querySelector(SEL_ARTICLE);
        return art ? findProps(art, (p) => Array.isArray(p.messages) && p.target) : null;
    }

    const buttons = new Map(); // id -> definição
    function decorate(art) {
        const toolbar = art.querySelector(SEL_TOOLBAR);
        if (!toolbar) return;
        for (const [id, def] of buttons) {
            if (toolbar.querySelector(`[data-amod-btn="${id}"]`)) continue;
            const msg = messageOf(art);
            if (!msg || (def.filter && !def.filter(msg))) continue;
            const b = document.createElement('button');
            b.type = 'button';
            b.dataset.amodBtn = id;
            b.title = def.label;
            b.setAttribute('aria-label', def.label);
            b.className =
                'inline-flex items-center justify-center rounded-md size-8 hover:bg-accent hover:text-accent-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';
            b.innerHTML = def.icon || '';
            if (!def.icon) b.textContent = def.label;
            b.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const m = messageOf(art);
                if (m) Promise.resolve(def.onClick(m, art)).catch((err) => console.error('[AntraxMod]', id, err));
            });
            toolbar.prepend(b);
        }
    }

    const seen = new WeakSet();
    function scan(root = document) {
        const arts = root.matches?.(SEL_ARTICLE) ? [root] : root.querySelectorAll?.(SEL_ARTICLE) ?? [];
        for (const art of arts) {
            decorate(art);
            if (!seen.has(art)) {
                seen.add(art);
                const message = messageOf(art);
                if (message) emit('message', { element: art, message });
            }
        }
    }

    let pending = false;
    const observer = new MutationObserver((muts) => {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            scan();
            if (location.href !== lastUrl) {
                lastUrl = location.href;
                emit('navigate', { url: lastUrl });
            }
        });
    });
    let lastUrl = location.href;
    observer.observe(document.body, { childList: true, subtree: true });

    // ---------- Rede (via processo principal, só hosts permitidos) ----------
    let seq = 0;
    const waiting = new Map();
    function netFetch(url, options = {}) {
        return new Promise((resolve, reject) => {
            const id = ++seq;
            const timer = setTimeout(() => {
                waiting.delete(id);
                reject(new Error('tempo esgotado'));
            }, 20000);
            waiting.set(id, { resolve, reject, timer });
            send({ type: 'fetch', id, url: String(url), method: options.method || 'GET', headers: options.headers || {}, body: options.body ?? null });
        });
    }

    // ---------- Configurações dos plugins ----------
    const settingsRegistry = new Map();
    function store(id) {
        const key = 'antraxmod:settings:' + id;
        const read = () => {
            try {
                return JSON.parse(localStorage.getItem(key)) || {};
            } catch {
                return {};
            }
        };
        return {
            get(k, def) {
                const v = read()[k];
                return v === undefined ? def : v;
            },
            set(k, v) {
                const all = read();
                all[k] = v;
                try {
                    localStorage.setItem(key, JSON.stringify(all));
                } catch {}
                emit('settings', { id, key: k, value: v });
            },
        };
    }

    // ---------- Toast ----------
    function toast(text, ms = 2500) {
        const t = document.createElement('div');
        t.textContent = text;
        Object.assign(t.style, {
            position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 2147482500,
            padding: '8px 14px', borderRadius: '8px', font: '600 13px system-ui, sans-serif',
            background: 'var(--popover, #111)', color: 'var(--popover-foreground, #fff)',
            border: '1px solid var(--border, #333)', boxShadow: '0 6px 20px rgba(0,0,0,.45)', transition: 'opacity .3s',
        });
        document.body.append(t);
        setTimeout(() => (t.style.opacity = '0'), ms);
        setTimeout(() => t.remove(), ms + 350);
    }

    window.AntraxMod = Object.freeze({
        version: '0.3.0',
        react: { fiberOf, findProps },
        on,
        toast,
        fetch: netFetch,
        messages: {
            /** Mensagem (objeto do Antrax) de um elemento, de um <article> ou de um ulid. */
            get: messageOf,
            element: articleOf,
            /** Mensagens carregadas na conversa aberta. */
            list: () => listProps()?.messages ?? [],
            /** Adiciona um botão na barra que aparece ao passar o mouse na mensagem. */
            addButton(def) {
                buttons.set(def.id, def);
                scan();
                return () => {
                    buttons.delete(def.id);
                    document.querySelectorAll(`[data-amod-btn="${def.id}"]`).forEach((b) => b.remove());
                };
            },
            contentElement: (x) => articleOf(x)?.querySelector(SEL_CONTENT) ?? null,
        },
        /** Conversa aberta: { key, kind, label, title, ... } ou null. */
        channel: () => listProps()?.target ?? null,
        currentUser: () => {
            const p = listProps();
            if (!p) return null;
            const own = p.messages.find((m) => m.author?.ulid === p.currentUserUlid);
            return { ulid: p.currentUserUlid, name: own?.author?.name ?? null, avatar: own?.author?.avatar ?? null };
        },
        settings: {
            /** Registra opções que aparecem no painel (Ctrl+Shift+P). */
            register(id, title, fields) {
                settingsRegistry.set(id, { id, title, fields });
                emit('settingsRegistered', { id });
                return store(id);
            },
            list: () => [...settingsRegistry.values()],
            store,
        },
        // interno: respostas do processo principal
        _reply(id, res) {
            const w = waiting.get(id);
            if (!w) return;
            waiting.delete(id);
            clearTimeout(w.timer);
            res.error ? w.reject(new Error(res.error)) : w.resolve(res);
        },
    });

    scan();
    console.log('[AntraxMod] API pronta');
})();
