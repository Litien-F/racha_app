# Tela: Login

**O que é:** porta de entrada do app. Um único botão, "Entrar com Google".

**Quem acessa:** qualquer visitante.

**Dados:** nenhum digitado. O Google confirma a identidade; o app recebe nome, e-mail e foto de perfil.

**Regras:**
- Não existe senha no app.
- O servidor valida o token do Google; o front nunca é a fonte de confiança.
- Após entrar, o usuário vai para Selecionar racha.
- Tentativas de login têm limite de frequência (rate limit).

**Protótipo:** a tela de login ainda não aparece. O fluxo começa em Selecionar racha, sobre o fundo do estádio.
