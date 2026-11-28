# API do AntraxMod (v0.3.0)

Disponível nos plugins como `window.AntraxMod` (carrega antes de todos os plugins).

## Mensagens
```js
const A = window.AntraxMod;

A.messages.get(elementoOuUlid)   // objeto da mensagem (abaixo) ou null
A.messages.element(ulid)         // <article> da mensagem
A.messages.contentElement(x)     // <div> com o texto da mensagem
A.messages.list()                // mensagens carregadas na conversa aberta

// Botão na barra que aparece ao passar o mouse numa mensagem
const remover = A.messages.addButton({
  id: 'meu-botao',
  label: 'Copiar ID',
  icon: '<svg ...>',                       // opcional (SVG 24x24, use class="size-4")
  filter: (msg) => true,                   // opcional: em quais mensagens aparece
  onClick: (msg, article) => navigator.clipboard.writeText(msg.ulid),
});
```

Objeto de mensagem do Antrax:
```js
{ ulid, type, content, gif, mention_everyone, author: { ulid, name, avatar },
  attachments: [], reply_to, reactions: [], pinned, created_at, edited_at }
```

## Conversa e usuário
```js
A.channel()      // { key, kind: 'channel'|..., label, title, urls, ... }
A.currentUser()  // { ulid, name, avatar }
```

## Eventos
```js
A.on('message', ({ element, message }) => {})  // cada mensagem que aparece na tela
A.on('navigate', ({ url }) => {})               // trocou de página/conversa
A.on('settings', ({ id, key, value }) => {})    // mudou uma configuração de plugin
// on() devolve uma função para cancelar
```

## Configurações (aparecem no painel Ctrl+Shift+P)
```js
const cfg = A.settings.register('meu-plugin', 'Meu plugin', [
  { key: 'ativo', type: 'toggle', label: 'Ligado', description: '...', default: true },
  { key: 'modo', type: 'select', label: 'Modo', options: [['a', 'Opção A'], ['b', 'Opção B']], default: 'a' },
]);
cfg.get('modo', 'a'); cfg.set('modo', 'b');
```

## Rede
O site bloqueia requisições a outros domínios, então use:
```js
const r = await A.fetch('https://host.permitido/...', { method: 'GET' }); // { ok, status, text }
```
Só funciona para hosts listados em `config.json` → `"allowedHosts"` (padrão: `translate.googleapis.com`).
Sem cookies, só https, GET/POST.

## Outros
```js
A.toast('Mensagem rápida');
A.react.findProps(elemento, 'nomeDaProp')  // sobe na árvore React até achar props
```
