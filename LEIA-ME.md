# AntraxMod

Temas, plugins e um painel de configurações para o Antrax (estilo BetterDiscord).

## Painel
Clique na engrenagem na barra de título (canto direito) ou aperte **Ctrl+Shift+P**.
- **Cor de destaque**: 8 cores prontas + seletor de cor livre. "Padrão" volta à cor da sua conta.
- **Temas**: ligam e desligam na hora.
- **Plugins**: ligar roda na hora; desligar precisa de "Recarregar".
- Tudo é salvo em `config.json`.

## Incluídos
- **AMOLED** (tema): preto puro, scrollbar discreta, barra de título preta.
- **Meia-noite** (tema): escuro azulado. (Se ligar os dois, o que vem depois em ordem alfabética ganha.)
- **Modo Streamer** (plugin): **Ctrl+Shift+S** desfoca imagens/avatares/vídeos; passe o mouse para ver.
- **Links limpos** (plugin): tira utm_, fbclid, gclid, si etc. dos links que você abre.
- **Tradutor** (plugin): passe o mouse numa mensagem → botão de traduzir. No painel: idioma de destino e tradução automática. O texto traduzido é enviado ao Google Tradutor.

Para escrever plugins que mexem nas mensagens, veja `API.md`.
- **Olá** (plugin de exemplo).

## Criando os seus
Coloque `.css` em `themes\` ou `.js` em `plugins\`. Cabeçalho opcional no topo:

    // @name Meu plugin
    // @description O que ele faz

Temas aceitam também `@titlebar #rrggbb` (cor da área dos botões de janela).
O site usa variáveis CSS como `--background`, `--card`, `--sidebar`, `--brand`, `--border` (veja o amoled.css).

## Atalhos
- **Ctrl+Shift+P** painel · **F12** DevTools · **Ctrl+Shift+T** recarregar temas · **Ctrl+Shift+M** abrir esta pasta · **Ctrl+R** recarregar

## Arquivos
- `injector\main.js` e `injector\ui.js`: o mod em si. Pode editar sem precisar de admin (reinicie o Antrax).
- `injector\stub.js`: copiado para `C:\Program Files\Antrax\resources\app.asar\index.js`.

## Quando o Antrax atualizar
O mod some. Rode como administrador:

    powershell -ExecutionPolicy Bypass -File "%USERPROFILE%\AntraxMod\install.ps1"

## Desinstalar
Como administrador: `uninstall.ps1`. Backup do original em `backup\app.asar`.

## Cuidado
Plugins têm acesso total à sua conta. Só use código que você entende ou de quem confia.
