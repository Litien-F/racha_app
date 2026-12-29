# Aba: Jogadores

**O que é:** cadastro e elenco. À esquerda o formulário de novo jogador; à direita os cards de todos os jogadores.

**Quem acessa:** membros veem; administrador cadastra, edita e exclui.

**Cadastro:**
- Nome (único no racha), posição (Goleiro, Defensor, Meia, Atacante).
- 5 valências com nota inicial inteira 1, 2 ou 3. O overall é a média.
- No computador e no celular, a posição abre uma lista própria da tela. Cada nota tem − à esquerda e + à direita, dentro da caixa; cada clique soma ou tira 1. Menos não desce abaixo de 1. Mais não sobe acima de 3. Não há campo para digitar a nota.
- Foto opcional, por câmera ou arquivo (JPEG, PNG, WebP, até 5 MB). A prévia do card aparece antes de salvar. Sem foto, o card mostra o desenho padrão e a foto pode ser adicionada depois, ao virar o card e usar Foto.
- No celular, a câmera abre na traseira e dá para trocar entre câmera frontal e traseira. A frontal é corrigida se vier invertida, e a foto salva acompanha o que aparece na prévia.
- A tela pede foto com o rosto centralizado. O enquadramento padrão fica centralizado; dá para arrastar a prévia e salvar o ajuste.
- Não é permitido cadastrar de novo um jogador com o mesmo nome neste racha.

**Elenco:**
- Busca por nome ou posição.
- Ausentar todos, com confirmação. No fim do racha, isso zera a presença para a próxima lista não herdar confirmações antigas.
- Edição do nome e da posição, ao virar o card e usar Editar.
- Exclusão do jogador dentro de Editar, com confirmação antes de apagar. A foto e os votos daquele jogador também saem.

**Card:**
- Carta premium 5:7: overall e posição no canto superior esquerdo, foto grande no centro, nome sobre a foto e atributos em duas colunas (ATA, DEF, FOR | VEL, TEC).
- Sem votos, o overall e cada campo mostram as notas informadas no cadastro.
- Com votos, o overall e cada campo (força, técnica e os demais) mostram a média das votações.
- Os números do card são só leitura: não parecem campo e não abrem edição.
- Especial: destaque, pela regra atual de overall alto (>= 3.4). Ouro: demais jogadores.
- Na frente, Confirmado/Ausente fica fora da carta e alterna a presença do dia. O botão Ausentar todos marca o elenco inteiro como ausente.
- Ao clicar no card, ele gira e mostra o gráfico de habilidades no estilo PES. Abaixo do gráfico ficam Votar em jogador, Foto e Editar.
- Foto abre o ajuste da imagem e do enquadramento. Editar altera nome e posição e permite excluir o jogador, com confirmação antes de apagar.

**Votação:**
- Notas inteiras de 1 a 5 nas cinco valências. Só os botões − e +, de 1 em 1.
- A média de cada campo e o overall aceitam decimais, como 1.5, 2.5, 3.2 ou 3.8, e aparecem no card da listagem. Voto 1 e voto 3 dão média 2.
- O votante seleciona o próprio nome na lista de jogadores já cadastrados. Não há voto anônimo nem nome digitado.
- Cada pessoa pode votar em vários jogadores diferentes, mas não vota de novo no mesmo jogador e não vota em si mesma.
- Cada voto vai para a collection `playerVotes`.
- A média já calculada fica em `playerVoteAverages`. A tela lê essa média; quando chega um voto novo, o servidor recalcula só aquele jogador e atualiza o registro.
- Depois que o voto é aceito, a tela de votação fecha sozinha e o card da lista mostra a média nova. Se o voto falhar, a tela continua aberta e o botão Fechar segue no topo, visível e clicável, inclusive no celular.

**Regras de segurança (versão real):** o servidor valida tipo real do arquivo, tamanho e remove metadados; a imagem sanitizada fica na collection `playerPhotos` e o cadastro do jogador guarda só a URL.
