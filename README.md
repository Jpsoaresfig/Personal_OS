# Personal OS — Seu assistente pessoal

Uma aplicação web all-in-one para organizar sua vida: tarefas, calendário, finanças, estudos, compras e viagens, com assistente de IA embutido.

## Funcionalidades

- **Onboarding personalizado** — escolha os módulos que quer usar (mestrado/estudos, compras, viagens) e sua moeda e fuso horário.
- **Dashboard** — visão geral do dia: tarefas, finanças, estudos e notificações.
- **Calendário** — agenda de eventos e tarefas com datas.
- **Tarefas** — quadro Kanban com arrastar e soltar (drag & drop) e tarefas recorrentes (diária, semanal, mensal).
- **Estudos** — disciplinas, trabalhos, provas, sessões de estudo e uma grade semanal de aulas por disciplina.
- **Finanças** — contas, categorias, orçamento e controle de gastos, com moeda configurável.
- **Compras** — listas de compras.
- **Viagens** — planejamento de viagens.
- **Notas** — bloco de notas rápido.
- **Assistente de IA** — chat com contexto do seu perfil para sugestões proativas.
- **i18n** — interface em português e inglês.

## Stack

- [Next.js](https://nextjs.org) (App Router)
- [React](https://react.dev) + React Compiler
- [TypeScript](https://www.typescriptlang.org)
- [Tailwind CSS](https://tailwindcss.com) + shadcn/ui
- [Supabase](https://supabase.com) (PostgreSQL, Auth)
- [React Hook Form](https://react-hook-form.com) + Zod
- [Framer Motion](https://motion.dev)

## Como rodar

Pré-requisitos: Node.js 20+ e um projeto no Supabase.

```bash
npm install
cp .env.example .env.local   # preencha as chaves do Supabase
npm run dev
```

Acesse `http://localhost:3000`.

### Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do seu projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave anônima (anon) do Supabase |

### Banco de dados

O schema fica em `supabase/`. Aplique as migrations em ordem no SQL editor do Supabase:

1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_ai_features.sql`
3. `supabase/migrations/0003_user_preferences_modules.sql`

## Scripts

```bash
npm run dev      # servidor de desenvolvimento
npm run build    # build de produção
npm run lint     # eslint
npm run typecheck # verificação de tipos (tsc --noEmit)
```

## Estrutura

```
src/
├── app/          # páginas (App Router)
├── components/   # componentes de UI (shadcn/ui)
├── features/     # features por domínio (tarefas, finanças, estudos...)
├── hooks/        # hooks reutilizáveis
├── lib/          # utilitários, i18n, clientes (supabase)
└── types/        # tipos globais
```
