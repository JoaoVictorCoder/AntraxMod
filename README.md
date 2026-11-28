# AntraxMod

Temas, plugins e um painel de configurações para o app de desktop do [Antrax](https://antrax.app.br), no estilo do BetterDiscord.

> Projeto não oficial, sem ligação com o Antrax. Modificar o app pode ir contra os termos de uso dele: use por sua conta.

## Recursos
- **Painel** dentro do app (engrenagem na barra de título ou `Ctrl+Shift+P`): cor de destaque, temas, plugins e opções de cada plugin.
- **Temas**: AMOLED e Meia-noite.
- **Plugins**: Tradutor, Modo Streamer, Links limpos, Olá (exemplo).
- **API para plugins** (`window.AntraxMod`): mensagens, conversa atual, eventos, botões nas mensagens, configurações e rede com lista de hosts permitidos. Veja [API.md](API.md).

## Instalação (Windows)
Requer o Antrax instalado em `C:\Program Files\Antrax` e o [Node.js](https://nodejs.org).

1. Clone ou baixe este repositório para `%USERPROFILE%\AntraxMod`.
2. Em um PowerShell **como administrador**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\AntraxMod\install.ps1"
   ```
3. Abra o Antrax.

Quando o Antrax atualizar, rode o `install.ps1` de novo. Para remover: `uninstall.ps1`.

## Como funciona
O app do Antrax é Electron. O instalador renomeia `resources\app.asar` para `_app.asar` e coloca no lugar um carregador pequeno (`injector/stub.js`) que carrega `injector/main.js` desta pasta e depois o app original. Se o mod falhar, o Antrax abre normalmente.

Mais detalhes de uso em [LEIA-ME.md](LEIA-ME.md).

## Segurança
Plugins rodam com acesso à sua conta do Antrax. Só instale código que você leu ou de quem confia.
