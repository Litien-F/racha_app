# Aba: Jogadores

**O que é:** cadastro e elenco. À esquerda o formulário de novo jogador; à direita os cards de todos os jogadores.

**Quem acessa:** membros veem; administrador cadastra e edita.

**Cadastro:**
- Nome (único no racha), posição (Goleiro, Defensor, Meia, Atacante).
- 5 valências de 1 a 5: Ataque, Velocidade, Defesa, Técnica, Força. O overall é a média.
- Foto obrigatória, por câmera ou arquivo (JPEG, PNG, WebP, até 5 MB). A prévia do card aparece antes de salvar.

**Card:**
- Carta premium 5:7: overall e posição no canto superior esquerdo, foto grande no centro, nome sobre a foto e atributos em duas colunas (ATA, DEF, FOR | VEL, TEC).
- Especial: destaque, pela regra atual de overall alto (>= 3.4). Ouro: demais jogadores.
- Confirmado/Ausente fica fora da carta e alterna a presença do dia.

**Regras de segurança (versão real):** o servidor valida tipo real do arquivo, tamanho e remove metadados; a imagem fica em armazenamento externo e o banco guarda só a URL.
