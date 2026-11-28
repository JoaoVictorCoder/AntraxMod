// @name Modo Streamer
// @description Ctrl+Shift+S desfoca imagens, avatares e vídeos (passe o mouse para ver). Bom para lives e compartilhar tela.
// @author AntraxMod
const ID = 'antraxmod-streamer';
const KEY = 'antraxmod:streamer';

const css = document.createElement('style');
css.id = ID;
css.textContent = `
  html.amod-streamer main img, html.amod-streamer main video,
  html.amod-streamer aside img, html.amod-streamer nav img,
  html.amod-streamer [role="dialog"] img {
    filter: blur(14px) saturate(.6) !important;
    transition: filter .2s;
  }
  html.amod-streamer img:hover, html.amod-streamer video:hover { filter: none !important; }
  #amod-streamer-badge {
    position: fixed; z-index: 2147482000; top: 40px; left: 50%; transform: translateX(-50%);
    padding: 4px 12px; border-radius: 99px; font: 600 12px system-ui, sans-serif;
    background: #7c3aed; color: #fff; pointer-events: none; box-shadow: 0 4px 14px rgba(0,0,0,.4);
  }`;
document.getElementById(ID)?.remove();
document.head.append(css);

function set(on) {
    document.documentElement.classList.toggle('amod-streamer', on);
    document.getElementById('amod-streamer-badge')?.remove();
    if (on) {
        const b = document.createElement('div');
        b.id = 'amod-streamer-badge';
        b.textContent = 'Modo Streamer ligado · Ctrl+Shift+S';
        document.body.append(b);
    }
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {}
}

let ligado = false;
try { ligado = localStorage.getItem(KEY) === '1'; } catch {}
set(ligado);

if (!window.__amodStreamerKeys) {
    window.__amodStreamerKeys = true;
    window.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 's') {
            e.preventDefault();
            set(!document.documentElement.classList.contains('amod-streamer'));
        }
    }, true);
}
