// @name Olá
// @description Plugin de exemplo: mostra um aviso por 3 segundos quando o Antrax abre.
// @author AntraxMod
const aviso = document.createElement('div');
aviso.textContent = 'AntraxMod carregado ✓';
Object.assign(aviso.style, {
    position: 'fixed', bottom: '16px', right: '16px', zIndex: 999999,
    padding: '8px 14px', borderRadius: '8px', font: '600 13px system-ui, sans-serif',
    background: '#5b21b6', color: '#fff', boxShadow: '0 4px 16px rgba(0,0,0,.4)',
    transition: 'opacity .4s',
});
document.body.appendChild(aviso);
setTimeout(() => (aviso.style.opacity = '0'), 2600);
setTimeout(() => aviso.remove(), 3100);
