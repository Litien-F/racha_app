# Protótipo clicável

`index.html` simula o Racha App completo com dados fictícios. Serve para apresentação e como referência visual do React.

## Como abrir
Dê duplo clique em `index.html`. Mantenha `stadium.png`, `ceara.jpg`, `fortaleza.jpg`, `jesus.jpg` e `aura.jpg` na mesma pasta. Não precisa de instalação, internet ou servidor. O fundo é o estádio, com as luzes dos refletores animadas.

## Roteiro de apresentação
1. Fundo de estádio com refletores animados. Ainda não há tela de login.
2. Selecionar racha ou criar um novo (formato 5x5, 6x6, 7x7 ou 10x10).
3. Boas-vindas ao racha escolhido.
4. Aba Ranking: artilheiros semanal, mensal e anual.
5. Aba Jogadores: cadastro com foto por câmera ou arquivo, prévia do card, presença.
6. Aba Times: times sorteados só com a linha (goleiro de fora), confirmados em cards, sortear de novo, copiar resumo.
7. Aba Amistosos: pergunta se o jogo é entre o próprio racha, nomes dos times, máquina pelos aptos ou escolha manual, copiar resumo.
8. Aba Vídeos: botão para abrir o To The Box, lista e adição de links.
9. Troca de tema (Stadium, Ceará, Fortaleza, JESUS, AURA) no topo. Os fundos preenchem a tela inteira.

## Segurança
- Nenhum dado é enviado, salvo ou lido de fora. Tudo vive na memória da página.
- A câmera só é usada após permissão do navegador e é desligada ao fechar.
- Política de conteúdo (CSP) bloqueia chamadas de rede e scripts externos.

## Limites
É apenas visual. Login, banco de dados, upload real e regras de permissão existem só na versão final (Issues 2 e 3). Nesta fase o protótipo abre direto na seleção de racha.
