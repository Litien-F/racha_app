# Aba: Vídeos

**O que é:** lista de vídeos do racha (melhores momentos, lances) e atalho para o To The Box.

**Quem acessa:** membros veem; administrador adiciona.

**Regras:**
- O botão "Abrir To The Box" no Android, no Chrome e no Edge, tenta abrir o app pelo pacote `br.com.softbuilder.tothebox`. Se o navegador continuar na página, abre a Play Store, onde o app instalado aparece como Abrir. Se a loja também não abrir, abre o login web. Navegador Android que não trata `intent:` vai direto à Play Store em https.
- No iPhone, Safari, Chrome e Edge não entendem `intent:`. Não há esquema de URL público confiável nem universal link. O botão abre a App Store (`id6467260678`), onde o app instalado aparece como Abrir. Se a App Store não abrir, cai no login web.
- No computador, Safari, Chrome e Edge abrem o login web do To The Box em nova aba.
- Cada vídeo é um título e um link; não há upload de vídeo.
- Só links que começam com https:// são aceitos.
- Links abrem em nova aba com `rel="noopener noreferrer"`.
