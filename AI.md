# 🤖 Inteligência Artificial — Personal OS

## Visão Geral

A IA atua como uma **secretária pessoal digital**. O usuário fala em linguagem natural e a IA executa ações reais usando ferramentas (tool calling).

## Arquitetura

```
┌────────────────────────────────────────────┐
│              Chat UI                       │
│  (features/ai/chat.tsx)                   │
└──────────────────┬─────────────────────────┘
                   │ SSE Streaming
┌──────────────────▼─────────────────────────┐
│          API Route /api/ai/chat            │
└──────────────────┬─────────────────────────┘
                   │
┌──────────────────▼─────────────────────────┐
│           RunAgent (agent.ts)              │
│  ┌──────────────────────────────────────┐  │
│  │ ContextBuilder → Prompt → LLM       │  │
│  │        ↓                             │  │
│  │    Tool Calls                        │  │
│  │        ↓                             │  │
│  │    ToolExecutor (Zod + Auth)        │  │
│  │        ↓                             │  │
│  │    Supabase (RLS)                   │  │
│  └──────────────────────────────────────┘  │
└────────────────────────────────────────────┘
```

## Interface AIProvider

```typescript
interface AIProvider {
  readonly name: string;
  readonly model: string;
  isConfigured(): boolean;
  readonly limits: ProviderLimits;
  chat(
    messages: ChatMessage[],
    options: ProviderChatOptions
  ): Promise<ProviderChatResult>;
}
```

### Providers
- **OpenRouter**: Provider padrão.
- **Futuro**: Claude (Anthropic), GPT (OpenAI), Gemini (Google).

## Componentes

### 1. ContextBuilder
Monta o contexto enviado ao LLM:
- Perfil do usuário (nome, cidade, universidade, curso).
- Preferências (timezone, moeda, alertas).
- Memória pessoal.
- Agenda de hoje (eventos, tarefas, contas).

### 2. PromptManager
Sistema de prompt com:
- **Personalidade**: Secretária inteligente, objetiva, proativa.
- **Regras**: Nunca inventar dados, confirmar ambiguidades, resumir ações.
- **Contexto**: Dados reais do usuário.

### 3. MemoryService
Persistência de memória:

```typescript
type MemoryType = "preference" | "fact" | "context" | "goal" | "habit";
```

A memória é armazenada em `ai_memory` com chave-valor e importância.

### 4. ToolExecutor
1. Busca ferramenta no registry.
2. Valida argumentos com Zod.
3. Se `requiresConfirmation` → cria `pending_action` e retorna `needs_confirmation`.
4. Executa a ferramenta.

### 5. ToolRegistry
Registro central de ferramentas:

```
Eventos:   create_event, update_event, delete_event, search_events, create_reminder
Tarefas:   create_task, update_task, complete_task, delete_task, search_tasks
Finanças:  create_expense, create_income, create_bill, pay_bill,
           search_expenses, search_bills
Estudos:   create_subject, create_assignment, update_assignment, create_exam,
           create_study_session, get_academic_summary, search_assignments
Casa:      create_home_task, complete_home_task
Compras:   add_shopping_item, search_shopping
Viagens:   create_trip, add_trip_item, search_trips
Notas:     create_note, search_notes
Consultas: get_daily_schedule, get_week_schedule, detect_conflicts, suggest_schedule
Segurança: confirm_action, cancel_action
```

## Segurança

- **NUNCA** executar SQL arbitrário.
- Cada ferramenta tem schema, autorização e executor.
- RLS no banco garante isolamento por usuário.
- Ações destrutivas/financeiras → confirmação.
- Rate limiting por usuário.

## Response Streaming

```
data: {"type":"start"}
data: {"type":"tool_start","name":"create_event","label":"create event"}
data: {"type":"tool_result","name":"create_event","result":{"status":"ok","summary":"Evento criado."}}
data: {"type":"text_delta","text":"Pronto! Criei sua reunião..."}
data: {"type":"done","conversationId":"..."}
```

## Memory in Prompt

```text
MEMÓRIA PESSOAL:
• [Fato] name: João
• [Pref] language: Português (pt-BR)
• [Objetivo] master_degree: Concluir mestrado com sucesso
```

## Proatividade Controlada

Via `user_preferences`:

| Preferência | Descrição |
|---|---|
| `ai_proactive` | IA sugere ações sem solicitação |
| `ai_suggestions` | Mostrar sugestões no chat |
| `financial_alerts` | Alertas de gastos/contas |
| `academic_alerts` | Alertas de provas/trabalhos |

## Configuração

```env
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_MODEL=openrouter/free
```

Sem chave, o sistema funciona normalmente — o chat mostra "AI provider not configured."