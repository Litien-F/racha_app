# Aba: Times

**O que é:** mostra os times sorteados automaticamente entre os jogadores confirmados.

**Quem acessa:** membros do racha.

**Ordem da tela:**
- Primeiro a área Times sorteados.
- Abaixo, Confirmados com a quantidade, o texto sobre retirar quem não vai jogar e os cards dos jogadores.
- Por último, o Resumo com botão para copiar o texto do WhatsApp.

**Regras:**
- O goleiro fica de fora da linha e não entra na conta do formato.
- 7x7 significa 7 jogadores na linha; 5x5 significa 5 na linha.
- Só sorteia com jogadores de linha suficientes para 2 times; abaixo disso a tela diz quantos faltam.
- O formato do racha define quantos jogadores de linha há por time. Sobras ficam em "Aguardando".
- Cada time precisa ter pelo menos um jogador com média 5, um com média 4 e um com média 3. A média 5 vai de overall 4,5 a 5; a média 4, de 3,5 a 4,4; a média 3, de 2,5 a 3,4. Vale a média das votações quando existir.
- O sorteio varia mesmo quando as notas ficam iguais por várias semanas.
- Os times confirmados ficam na collection `teamDraws`. O próximo sorteio consulta o último registro antes de gravar.
- No máximo 2 jogadores do mesmo time anterior podem cair no mesmo time novo. Se 3 colegas do time anterior coincidirem, o sorteio é refeito.
- Quem jogou no Time 1, no Time 2 ou em outro número no sorteio anterior precisa cair em outro número de time.
- Os jogadores de linha também são equilibrados pela soma do overall, com trocas que não quebram as regras acima.
- Os goleiros confirmados aparecem à parte, fora dos times.
- "Sortear novamente" gera outra variação, valida as regras e só então confirma.
- Retirar um jogador exige um novo sorteio para confirmar os times sem ele.
- Se o elenco não permitir cumprir as regras, a tela mostra um aviso claro e não grava um time irregular.
- "Copiar texto" copia o resumo pronto para colar no WhatsApp.
