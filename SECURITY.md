# 🔒 Segurança — Personal OS

## Princípios

1. **RLS obrigatório**: Todas as tabelas possuem policies owner-scoped.
2. **Nunca confiar no frontend**: Autorização sempre no servidor.
3. **Ferramentas de IA restritas**: Zero acesso SQL direto pelo LLM.
4. **Secrets só no servidor**: Chaves de API nunca no client.

## Autenticação

- Supabase Auth com email/senha.
- Hash de senha gerenciado pelo Supabase (bcrypt).
- Sessões via cookies HTTP-only.
- Recuperação de senha via email.

## Row Level Security

Toda operação é filtrada por `user_id = auth.uid()`:

```sql
-- SELECT
create policy "owner_select" on public.tasks
  for select using (user_id = auth.uid());

-- INSERT
create policy "owner_insert" on public.tasks
  for insert with check (user_id = auth.uid());

-- UPDATE
create policy "owner_update" on public.tasks
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- DELETE
create policy "owner_delete" on public.tasks
  for delete using (user_id = auth.uid());
```

## IA Segura

### O que é proibido
- ❌ Executar SQL arbitrário.
- ❌ Acessar arquivos do sistema.
- ❌ Enviar/secrets ao LLM.
- ❌ Ações destrutivas sem confirmação.
- ❌ Expor dados de outros usuários.

### O que é permitido
- ✅ Ferramentas com schema Zod e validação.
- ✅ Ferramentas com `requiresConfirmation` para ações sensíveis.
- ✅ RLS como camada final de segurança.
- ✅ Rate limiting por usuário.

### Confirmação de ações

Ações que requerem confirmação criam `pending_actions` e retornam ao LLM:

```typescript
{
  status: "needs_confirmation",
  actionId: "uuid",
  label: "Excluir evento",
  preview: { id: "uuid" }
}
```

O usuário confirma/cancela via UI ou chat. A ação expira em 24h.

## Variáveis de Ambiente

| Variável | Onde | Uso |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client + Server | URL do Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + Server | Chave pública (safe) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Chave administradora |
| `OPENROUTER_API_KEY` | Server only | API de IA |

**NUNCA** exponha `SUPABASE_SERVICE_ROLE_KEY` ou `OPENROUTER_API_KEY` ao client.

## Privacidade

- Dados financeiros e pessoais protegidos por RLS.
- O LLM recebe apenas contexto relevante (agenda de hoje, memória).
- Logs limitados a erros, sem dados sensíveis.

## Rate Limiting

O serviço de IA aplica rate limiting:

```typescript
interface ProviderLimits {
  requestsPerMinute: number;
  requestsPerDay: number;
  headroom: number; // margem de segurança
}
```

## Boas Práticas

- Ative 2FA na conta Supabase.
- Altere a senha do banco regularmente.
- Monitore logs no Supabase Dashboard.
- Não use a service role key localmente em produção sem acesso restrito.