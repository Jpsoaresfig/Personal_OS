# 🚀 Deploy — Personal OS

## Visão Geral

O Personal OS é deployado na **Vercel** com Supabase como backend. A arquitetura é serverless — sem processos persistentes.

## Pré-requisitos

- Conta na [Vercel](https://vercel.com)
- Projeto no [Supabase](https://supabase.com)
- Chave do [OpenRouter](https://openrouter.ai) (opcional)

## 1. Configure o Supabase

### Criar projeto

1. Acesse [supabase.com](https://supabase.com) e crie um projeto.
2. Execute as migrations no SQL Editor:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_ai_features.sql`

Ou via CLI:

```bash
supabase login
supabase link --project-ref <project-ref>
supabase db push
```

### Configurar Auth

1. Supabase Dashboard → Authentication → Providers → Email.
2. Configure o redirect URL: `https://seu-dominio.vercel.app/**`.

## 2. Deploy na Vercel

### Opção A: GitHub Integration

1. Faça push do repositório para o GitHub.
2. Vercel → New Project → Import Git Repository.
3. Framework Preset: **Next.js**.
4. Preencha as variáveis de ambiente (ver abaixo).

### Opção B: Vercel CLI

```bash
npm install -g vercel
vercel
```

## 3. Variáveis de Ambiente

Defina na Vercel (Settings → Environment Variables):

| Nome | Valor | Ambientes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://seu-projeto.supabase.co` | All |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sua anon key | All |
| `SUPABASE_SERVICE_ROLE_KEY` | Sua service role key | Production, Preview, Development |
| `OPENROUTER_API_KEY` | Sua OpenRouter key | All |
| `OPENROUTER_MODEL` | `openrouter/free` (padrão) | All |
| `NEXT_PUBLIC_APP_URL` | `https://seu-dominio.vercel.app` | Production |

## 4. Seed (Opcional)

Para popular dados de desenvolvimento:

1. Crie um usuário no app (signup).
2. Copie o UUID do usuário (Supabase → Authentication → Users).
3. Edite `supabase/seed.sql` e substitua `YOUR_USER_ID`.
4. Execute no SQL Editor do Supabase.

## 5. PWA

O manifest e ícones já estão incluídos. Para instalar:

- **Mobile**: Safari → Compartilhar → Adicionar à Tela de Início.
- **Desktop**: Chrome → Instalar.

## 6. Monitoramento

### Supabase
- **Dashboard**: Acompanhe requisições, erros e uso.
- **Logs**: Supabase → Logs → Postgres/Auth.

### Vercel
- **Dashboard**: Acompanhe deploys e funções.
- **Logs**: Vercel → Project → Logs.

## 7. Troubleshooting

| Problema | Solução |
|---|---|
| "AI provider not configured" | Verifique `OPENROUTER_API_KEY` |
| "database_unavailable" | Verifique `NEXT_PUBLIC_SUPABASE_URL` e `ANON_KEY` |
| Conexão recusada | Verifique se as migrations foram executadas |
| 401 Unauthorized | Limpe cookies / re-faça login |
| RLS não permitindo | Verifique se `user_id` é definido nas inserções |

## 8. Atualização

```bash
git push origin main
# Vercel auto-deploya
```

Para Supabase migrations:

```bash
supabase db push
```

## 9. Domínio Customizado

1. Vercel → Project → Settings → Domains.
2. Adicione seu domínio.
3. Configure DNS (A record para `76.76.21.21`).
4. Atualize `NEXT_PUBLIC_APP_URL`.

## 10. Environment Protection

Recomendado na Vercel:
- **Production Branch**: `main`
- **Protected Deployments**: Ative para produção.