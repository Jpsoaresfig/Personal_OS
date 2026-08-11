# 🗄 Banco de Dados — Personal OS

## Visão Geral

Supabase/PostgreSQL com migrações versionadas e Row Level Security obrigatório em todas as tabelas.

## Migrations

| Arquivo | Conteúdo |
|---|---|
| `0001_initial_schema.sql` | Schema completo + RLS |
| `0002_ai_features.sql` | Extensões para IA (pending_actions, title em reminders) |
| `seed.sql` | Dados de desenvolvimento |

## Tabelas

### Core
| Tabela | Descrição |
|---|---|
| `profiles` | Perfil do usuário (nome, cidade, universidade, moeda, fuso) |
| `user_preferences` | Preferências (tema, idioma, IA proativa, metas) |

### IA
| Tabela | Descrição |
|---|---|
| `ai_conversations` | Conversas do chat |
| `ai_messages` | Mensagens (user, assistant, tool) |
| `ai_memory` | Memória persistente (preference, fact, context, goal, habit) |
| `pending_actions` | Ações aguardando confirmação |

### Agenda
| Tabela | Descrição |
|---|---|
| `events` | Eventos do calendário |
| `reminders` | Lembretes |
| `notifications` | Notificações internas |

### Tarefas
| Tabela | Descrição |
|---|---|
| `task_categories` | Categorias de tarefas |
| `tasks` | Tarefas |
| `task_subtasks` | Subtarefas |

### Finanças
| Tabela | Descrição |
|---|---|
| `financial_categories` | Categorias (despesa/receita) |
| `financial_accounts` | Contas bancárias |
| `expenses` | Despesas |
| `income` | Receitas |
| `recurring_bills` | Contas recorrentes |
| `bills` | Contas a pagar |
| `budgets` | Orçamentos |

### Estudos
| Tabela | Descrição |
|---|---|
| `subjects` | Disciplinas |
| `assignments` | Trabalhos acadêmicos |
| `exams` | Provas |
| `study_sessions` | Sessões de estudo |

### Casa
| Tabela | Descrição |
|---|---|
| `home_tasks` | Tarefas domésticas |
| `maintenance_items` | Manutenção |

### Compras
| Tabela | Descrição |
|---|---|
| `shopping_lists` | Listas de compras |
| `shopping_items` | Itens de compras |

### Viagens
| Tabela | Descrição |
|---|---|
| `trips` | Viagens |
| `trip_items` | Itens (voos, hotéis, atividades) |

### Notas
| Tabela | Descrição |
|---|---|
| `notes` | Notas |

## Padrão de Colunas

Toda entidade possui:

```sql
id uuid primary key default gen_random_uuid(),
user_id uuid not null references auth.users(id) on delete cascade,
created_at timestamptz not null default now(),
updated_at timestamptz not null default now()
```

`profiles` usa `id` como PK/FK (1:1 com auth.users).

## RLS

### Política padrão (todo usuário acessa apenas seus dados)

```sql
create policy "owner_select" on public.tables
  for select using (user_id = auth.uid());
create policy "owner_insert" on public.tables
  for insert with check (user_id = auth.uid());
create policy "owner_update" on public.tables
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner_delete" on public.tables
  for delete using (user_id = auth.uid());
```

### Profiles (usa `id`)

```sql
create policy "owner_select_profiles" on public.profiles
  for select using (id = auth.uid());
-- ... similar para update/insert
```

## Triggers

### Auto-criação de perfil
```sql
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```
Cria `profiles`, `user_preferences` e categorias financeiras padrão.

### updated_at
```sql
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute procedure public.set_updated_at();
```

## Indexes

| Tabela | Index | Colunas |
|---|---|---|
| events | `idx_events_user_start` | `user_id, start_at` |
| tasks | `idx_tasks_user_status` | `user_id, status` |
| tasks | `idx_tasks_user_due` | `user_id, due_at` |
| expenses | `idx_expenses_user_date` | `user_id, expense_date` |
| income | `idx_income_user_date` | `user_id, income_date` |
| bills | `idx_bills_user_due` | `user_id, due_date` |
| assignments | `idx_assignments_user_due` | `user_id, due_at` |
| study_sessions | `idx_study_sessions_user_date` | `user_id, studied_at` |
| trips | `idx_trips_user_dates` | `user_id, start_date` |
| ai_messages | `idx_ai_messages_conversation` | `conversation_id` |
| ai_memory | `idx_ai_memory_user` | `user_id` |
| notifications | `idx_notifications_user` | `user_id` |