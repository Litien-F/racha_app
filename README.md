# Racha App

Reestruturação em Next.js, React e TypeScript, com dados no MongoDB e hospedagem no Vercel.

O protótipo de estudo permanece em [`docs/prototypes`](docs/prototypes/index.html). A implementação segue esse fluxo, sem tela de login.

## Como rodar

```bash
npm install
copy .env.example .env.local
npm run dev
```

Preencha `MONGODB_URI` no `.env.local`. Esse arquivo não entra no Git. Sem o banco, a API responde erro explícito e não inventa dados.

## Pastas

- `src/app`: rotas e páginas
- `src/components`: interface
- `src/domain`: tipos e regras
- `src/server`: banco, segurança e imagens
- `public/themes`: fundos visuais
- `docs/prototypes`: referência clicável
- `legacy`: versão Flask anterior

## Imagens

O upload aceita só JPEG, PNG e WebP. O servidor confere o tipo real, recusa arquivo malicioso, limita 5 MB, remove metadados e grava só a URL no MongoDB. No ambiente local, o arquivo sanitizado fica em `.data/uploads`, fora do Git. No Vercel, esse disco é efêmero: a publicação precisa de armazenamento persistente de arquivos, mantendo apenas a URL no banco.
