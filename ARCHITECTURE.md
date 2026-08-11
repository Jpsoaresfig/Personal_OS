# 🏗 Arquitetura — Personal OS

## 1. Visão Geral

```
┌──────────────────────────────────────────────────────┐
│                   Client (Next.js)                    │
│  ┌──────────┐  ┌──────────┐  ┌─────────────────────┐ │
│  │  App     │  │ Features │  │  Shell (Nav, etc.)  │ │
│  └──────────┘  └──────────┘  └─────────────────────┘ │
└──────────────────────┬───────────────────────────────┘
                       │ Server Actions / API Routes
┌──────────────────────┴───────────────────────────────┐
│                   Application Layer                   │
│  ┌──────────┐  ┌──────────┐  ┌─────────────────────┐ │
│  │  Auth    │  │ Business │  │      Services       │ │
│  └──────────┘  │  Logic   │  │  (AI, Notifications)│ │
│                └──────────┘  └─────────────────────┘ │
└──────────────────────┬───────────────────────────────┘
                       │
┌──────────────────────┴───────────────────────────────┐
│                Infrastructure Layer                   │
│  ┌──────────┐  ┌──────────┐  ┌─────────────────────┐ │
│  │ Supabase │  │ OpenRouter│  │      Vercel        │ │
│  └──────────┘  └──────────┘  └─────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

## 2. Separação de Camadas

### UI Layer
- **Server Components**: Páginas, layouts, data fetching.
- **Client Components**: Interatividade (forms, dialogs, chat, estilos).
- **Feature Modules**: Agrupados por domínio (`features/`).

### Application Layer
- **Server Actions**: Mutations com `"use server"`.
- **API Routes**: Streaming de IA, notificações.

### Domain Layer
- **Types**: Entidades de domínio em `types/database.ts`.
- **Schemas**: Validação Zod.
- **Business Logic**: Validações, regras de negócio.

### Infrastructure Layer
- **Supabase**: PostgreSQL, Auth, RLS, Storage.
- **OpenRouter**: Provider de IA abstraído.
- **Vercel**: Hosting serverless.

## 3. Arquitetura da IA

```
Usuário
  ↓
Chat UI (features/ai/chat.tsx)
  ↓
API Route (api/ai/chat/route.ts)
  ↓
RunAgent (services/ai/agent.ts)
  ↓
ContextBuilder (services/ai/context.ts)
  ↓
LLM (OpenRouter)
  ↓
Tool Call
  ↓
Executor (services/ai/executor.ts)
  ↓
Zod Validation
  ↓
RLS Authorization (Supabase)
  ↓
Business Logic (services/ai/tools/*)
  ↓
Supabase
  ↓
Resposta (Streaming SSE)
```

### Componentes

| Componente | Responsabilidade |
|---|---|
| `AIProvider` | Interface abstrata para LLM (OpenRouter, Claude, GPT, Gemini) |
| `PromptManager` | Sistema de prompt com contexto |
| `ContextBuilder` | Monta contexto: perfil, memória, agenda de hoje |
| `MemoryService` | Gerencia memória persistente (preferências, fatos, objetivos) |
| `ToolExecutor` | Valida Zod + autorização + execução |
| `ToolRegistry` | Registro central de todas as ferramentas |

### Ferramentas de IA

```
Eventos:   create_event, update_event, delete_event, search_events, create_reminder
Tarefas:   create_task, update_task, complete_task, delete_task, search_tasks
Finanças:  create_expense, create_income, create_bill, pay_bill, search_expenses, search_bills
Estudos:   create_subject, create_assignment, update_assignment, create_exam,
           create_study_session, get_academic_summary, search_assignments
Casa:      create_home_task, complete_home_task, create_trip, add_trip_item,
           search_trips, add_shopping_item, search_shopping, create_note, search_notes
Consultas: get_daily_schedule, get_week_schedule, detect_conflicts, suggest_schedule
Segurança: confirm_action, cancel_action
```

### Confirmações

Ações destrutivas (`delete_*`) e financeiras sensíveis (`pay_bill`) não executam diretamente. Elas criam um registro em `pending_actions` e retornam `needs_confirmation` ao agente. O usuário confirma via UI ou chat antes da execução.

## 4. Banco de Dados

Ver [DATABASE.md](DATABASE.md) para o schema completo.

### RLS
Todas as tabelas possuem Row Level Security com políticas owner-scoped. O frontend nunca acessa dados de outros usuários.

## 5. Streaming

O chat usa **Server-Sent Events (SSE)**:

```
POST /api/ai/chat
→ res.body: ReadableStream
→ data: {"type":"start"}
→ data: {"type":"tool_start","name":"create_event"}
→ data: {"type":"tool_result","name":"create_event","result":{"status":"ok"}}
→ data: {"type":"text_delta","text":"Pronto! Criei sua reunião..."}
→ data: {"type":"done","conversationId":"..."}
```

## 6. Autenticação

- Supabase Auth com email/senha.
- Sessão gerenciada via cookies (server-side).
- Middleware/server guard para rotas protegidas.
- Trigger `on_auth_user_created` cria `profiles` e `user_preferences` automaticamente.

## 7. Performance

- **Server Components**: Data fetching no servidor.
- **Route Handlers**: Streaming para IA.
- **Pagination**: Limits nas queries (100-300 itens).
- **Indexes**: Indexes em colunas filtradas frequentemente.
- **Optimistic UI**: Transições para ações (useAction hook).

## 8. Observabilidade

- Logs de erros em API routes.
- Tratamento de erros com toasts e messages amigáveis.
- `Error Boundary` nas páginas.