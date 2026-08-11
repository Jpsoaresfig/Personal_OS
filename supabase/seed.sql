-- =====================================================================
-- Personal OS — Development Seed Data
-- Run after migrations: supabase db reset or supabase db push
-- =====================================================================

-- This seed requires an authenticated user. Replace the UUID below
-- with your actual Supabase auth user ID.
-- You can find it in: Supabase Dashboard → Authentication → Users

-- Replace 'YOUR_USER_ID' with your actual user UUID
DO $$
DECLARE
  uid uuid := 'YOUR_USER_ID';
  cat_moradia uuid;
  cat_alimentacao uuid;
  cat_transporte uuid;
  cat_estudos uuid;
  cat_lazer uuid;
  cat_saude uuid;
  cat_viagem uuid;
  cat_compras uuid;
  cat_assinaturas uuid;
  cat_outros uuid;
  cat_salario uuid;
  sub_bpm uuid;
  sub_metodos uuid;
  sub_espanhol uuid;
  list_supermercado uuid;
  trip_madrid uuid;
BEGIN
  IF uid = 'YOUR_USER_ID' THEN
    RAISE NOTICE 'Replace YOUR_USER_ID with your actual Supabase user UUID to run seed.';
    RETURN;
  END IF;

  -- ── Profile ──────────────────────────────────────────────
  INSERT INTO public.profiles (id, full_name, first_name, city, university, course, timezone, currency)
  VALUES (uid, 'João Silva', 'João', 'Madrid', 'Universidad Complutense de Madrid', 'Mestrado em Administração de Empresas', 'Europe/Madrid', 'EUR')
  ON CONFLICT (id) DO NOTHING;

  -- ── Preferences ──────────────────────────────────────────
  INSERT INTO public.user_preferences (user_id, theme, language, first_day_of_week, date_format, ai_proactive, ai_suggestions, financial_alerts, academic_alerts, weekly_goal_minutes)
  VALUES (uid, 'system', 'pt-BR', 1, 'dd/MM/yyyy', true, true, true, true, 420)
  ON CONFLICT (user_id) DO NOTHING;

  -- ── Financial categories ─────────────────────────────────
  SELECT id INTO cat_moradia FROM public.financial_categories WHERE user_id = uid AND name = 'Moradia';
  SELECT id INTO cat_alimentacao FROM public.financial_categories WHERE user_id = uid AND name = 'Alimentação';
  SELECT id INTO cat_transporte FROM public.financial_categories WHERE user_id = uid AND name = 'Transporte';
  SELECT id INTO cat_estudos FROM public.financial_categories WHERE user_id = uid AND name = 'Estudos';
  SELECT id INTO cat_lazer FROM public.financial_categories WHERE user_id = uid AND name = 'Lazer';
  SELECT id INTO cat_saude FROM public.financial_categories WHERE user_id = uid AND name = 'Saúde';
  SELECT id INTO cat_viagem FROM public.financial_categories WHERE user_id = uid AND name = 'Viagem';
  SELECT id INTO cat_compras FROM public.financial_categories WHERE user_id = uid AND name = 'Compras';
  SELECT id INTO cat_assinaturas FROM public.financial_categories WHERE user_id = uid AND name = 'Assinaturas';
  SELECT id INTO cat_outros FROM public.financial_categories WHERE user_id = uid AND name = 'Outros';
  SELECT id INTO cat_salario FROM public.financial_categories WHERE user_id = uid AND name = 'Salário';

  -- ── Financial account ────────────────────────────────────
  INSERT INTO public.financial_accounts (user_id, name, type, balance, currency)
  VALUES (uid, 'Conta Santander', 'checking', 2450.00, 'EUR');

  -- ── Recurring bills ──────────────────────────────────────
  INSERT INTO public.recurring_bills (user_id, category_id, name, amount, currency, frequency, day_of_month, active, next_due_date)
  VALUES
    (uid, cat_moradia, 'Aluguel', 650.00, 'EUR', 'monthly', 5, true, '2026-09-05'),
    (uid, cat_assinaturas, 'Internet', 35.00, 'EUR', 'monthly', 10, true, '2026-09-10'),
    (uid, cat_assinaturas, 'Netflix', 12.99, 'EUR', 'monthly', 15, true, '2026-09-15'),
    (uid, cat_assinaturas, 'Spotify', 9.99, 'EUR', 'monthly', 20, true, '2026-09-20');

  -- ── Bills ────────────────────────────────────────────────
  INSERT INTO public.bills (user_id, recurring_bill_id, category_id, name, amount, currency, due_date, status)
  SELECT uid, id, category_id, name, amount, currency, next_due_date, 'pending'
  FROM public.recurring_bills WHERE user_id = uid;

  -- ── Expenses (current month) ─────────────────────────────
  INSERT INTO public.expenses (user_id, category_id, amount, currency, description, expense_date, payment_method)
  VALUES
    (uid, cat_alimentacao, 42.50, 'EUR', 'Supermercado Mercadona', '2026-08-01', 'card'),
    (uid, cat_transporte, 10.00, 'EUR', 'Metro', '2026-08-02', 'card'),
    (uid, cat_alimentacao, 18.75, 'EUR', 'Almoço', '2026-08-03', 'card'),
    (uid, cat_lazer, 25.00, 'EUR', 'Cinema', '2026-08-05', 'card'),
    (uid, cat_estudos, 35.00, 'EUR', 'Livros', '2026-08-07', 'card'),
    (uid, cat_alimentacao, 55.30, 'EUR', 'Supermercado Carrefour', '2026-08-10', 'card'),
    (uid, cat_transporte, 10.00, 'EUR', 'Metro', '2026-08-12', 'card'),
    (uid, cat_compras, 89.99, 'EUR', 'Cadeira de escritório', '2026-08-14', 'card'),
    (uid, cat_alimentacao, 23.40, 'EUR', 'Restaurante', '2026-08-15', 'card'),
    (uid, cat_saude, 15.00, 'EUR', 'Farmácia', '2026-08-18', 'card');

  -- ── Income ───────────────────────────────────────────────
  INSERT INTO public.income (user_id, category_id, amount, currency, description, income_date, source)
  VALUES
    (uid, cat_salario, 1200.00, 'EUR', 'Bolsa de estudos', '2026-08-01', 'Universidade'),
    (uid, cat_salario, 1200.00, 'EUR', 'Bolsa de estudos', '2026-09-01', 'Universidade');

  -- ── Subjects ─────────────────────────────────────────────
  INSERT INTO public.subjects (user_id, name, professor, room, credits, semester, color)
  VALUES
    (uid, 'Business Process Management', 'Prof. García', 'A-204', 6, '2026/2', '#6366f1'),
    (uid, 'Métodos de Pesquisa', 'Prof. Martínez', 'B-112', 4, '2026/2', '#22c55e'),
    (uid, 'Espanhol Avançado', 'Prof. López', 'C-301', 3, '2026/2', '#f59e0b')
  RETURNING id, name INTO sub_bpm, sub_metodos, sub_espanhol;

  -- ── Assignments ──────────────────────────────────────────
  INSERT INTO public.assignments (user_id, subject_id, title, description, due_at, status, priority)
  VALUES
    (uid, sub_bpm, 'Trabalho BPM — Análise de Processos', 'Analisar um processo de negócio real e propor melhorias.', '2026-08-21T23:59:00', 'in_progress', 'high'),
    (uid, sub_metodos, 'Paper — Revisão de Literatura', 'Revisão sistemática de literatura sobre metodologias ágeis.', '2026-08-28T23:59:00', 'pending', 'medium'),
    (uid, sub_espanhol, 'Redação — La ciudad ideal', 'Redação de 500 palavras sobre a cidade ideal.', '2026-08-25T23:59:00', 'pending', 'low');

  -- ── Exams ────────────────────────────────────────────────
  INSERT INTO public.exams (user_id, subject_id, title, exam_date, start_at, location, content)
  VALUES
    (uid, sub_bpm, 'Prova BPM — Módulo 1', '2026-09-10', '09:00', 'A-204', 'Process modeling, BPMN, workflow analysis'),
    (uid, sub_espanhol, 'Examen oral', '2026-09-15', '14:00', 'C-301', 'Conversación, vocabulario, gramática');

  -- ── Study sessions ───────────────────────────────────────
  INSERT INTO public.study_sessions (user_id, subject_id, topic, duration_minutes, studied_at, productivity, notes)
  VALUES
    (uid, sub_bpm, 'BPMN Notation', 120, '2026-08-10', 4, 'Revisar diagramas'),
    (uid, sub_espanhol, 'Vocabulario — Viajes', 60, '2026-08-11', 3, NULL),
    (uid, sub_metodos, 'Metodologia científica', 90, '2026-08-12', 4, NULL),
    (uid, sub_bpm, 'Process modeling', 120, '2026-08-14', 5, 'Praticar com exemplos');

  -- ── Events ───────────────────────────────────────────────
  INSERT INTO public.events (user_id, title, description, start_at, end_at, all_day, location, category, color)
  VALUES
    (uid, 'Aula de BPM', 'Aula presencial', '2026-08-17T09:00:00', '2026-08-17T11:00:00', false, 'A-204', 'aula', '#6366f1'),
    (uid, 'Reunião com Carlos', 'Alinhamento do trabalho', '2026-08-19T15:00:00', '2026-08-19T16:00:00', false, 'Cafeteria', 'reunião', '#22c55e'),
    (uid, 'Estudo Espanhol', 'Sessão de estudo', '2026-08-18T19:00:00', '2026-08-18T20:00:00', false, 'Casa', 'estudo', '#f59e0b'),
    (uid, 'Aula de Métodos', 'Aula presencial', '2026-08-20T11:00:00', '2026-08-20T13:00:00', false, 'B-112', 'aula', '#22c55e'),
    (uid, 'Entrega Trabalho BPM', 'Prazo final', '2026-08-21T23:59:00', NULL, false, NULL, 'prazo', '#ef4444');

  -- ── Tasks ────────────────────────────────────────────────
  INSERT INTO public.tasks (user_id, title, description, status, priority, due_at, estimated_minutes, color)
  VALUES
    (uid, 'Revisar capítulo 3 do trabalho BPM', NULL, 'in_progress', 'high', '2026-08-18T18:00:00', 90, '#6366f1'),
    (uid, 'Comprar presente para aniversário da Ana', NULL, 'todo', 'medium', '2026-08-22T12:00:00', 30, '#ec4899'),
    (uid, 'Renovar matrícula', 'Documentos necessários', 'todo', 'urgent', '2026-08-19T09:00:00', 60, '#ef4444'),
    (uid, 'Ler artigo sobre metodologias ágeis', NULL, 'backlog', 'low', NULL, 45, '#22c55e'),
    (uid, 'Agendar consulta médica', NULL, 'todo', 'medium', '2026-08-25T10:00:00', 15, '#06b6d4');

  -- ── Home tasks ───────────────────────────────────────────
  INSERT INTO public.home_tasks (user_id, title, area, frequency, due_at, done)
  VALUES
    (uid, 'Limpar cozinha', 'Cozinha', 'semanal', '2026-08-17T12:00:00', false),
    (uid, 'Trocar lâmpada do quarto', 'Quarto', NULL, '2026-08-18T20:00:00', false),
    (uid, 'Lavar roupa', 'Lavanderia', 'semanal', '2026-08-19T10:00:00', true);

  -- ── Maintenance ──────────────────────────────────────────
  INSERT INTO public.maintenance_items (user_id, title, category, last_done, next_due, notes)
  VALUES
    (uid, 'Trocar filtro de água', 'Cozinha', '2026-07-01', '2026-10-01', 'Filtro modelo XYZ'),
    (uid, 'Revisar aquecedor', 'Sistema', NULL, '2026-09-15', 'Chamar técnico');

  -- ── Shopping ─────────────────────────────────────────────
  INSERT INTO public.shopping_lists (user_id, name)
  VALUES (uid, 'Supermercado')
  RETURNING id INTO list_supermercado;

  INSERT INTO public.shopping_items (user_id, list_id, name, quantity, checked, category)
  VALUES
    (uid, list_supermercado, 'Leite', 2, false, 'Laticínios'),
    (uid, list_supermercado, 'Arroz', 1, false, 'Grãos'),
    (uid, list_supermercado, 'Ovos', 12, false, 'Proteínas'),
    (uid, list_supermercado, 'Detergente', 1, true, 'Limpeza'),
    (uid, list_supermercado, 'Pão', 1, false, 'Padaria');

  -- ── Trips ────────────────────────────────────────────────
  INSERT INTO public.trips (user_id, destination, start_date, end_date, status, budget, currency, notes)
  VALUES (uid, 'Madrid', '2026-09-20', '2026-09-24', 'planned', 400.00, 'EUR', 'Viagem de estudos')
  RETURNING id INTO trip_madrid;

  INSERT INTO public.trip_items (user_id, trip_id, type, title, details, cost, currency, at_time)
  VALUES
    (uid, trip_madrid, 'hotel', 'Hotel Centro', 'Quarto duplo, 4 noites', 280.00, 'EUR', '2026-09-20T14:00:00'),
    (uid, trip_madrid, 'activity', 'Museu do Prado', 'Entrada', 15.00, 'EUR', '2026-09-21T10:00:00'),
    (uid, trip_madrid, 'flight', 'Voo Madrid', 'Ida e volta', 120.00, 'EUR', '2026-09-20T08:00:00');

  -- ── Notes ────────────────────────────────────────────────
  INSERT INTO public.notes (user_id, title, content, category, pinned)
  VALUES
    (uid, 'Ideias para o trabalho BPM', 'Analisar o processo de compras da universidade como estudo de caso.\n\nFalar com o professor sobre escopo.', 'Estudos', true),
    (uid, 'Lista de contatos úteis', 'Carlos: +34 600 000 000\nProfessora Martínez: email@universidad.es', 'Pessoal', false),
    (uid, 'Compras futuras', 'Cortina para o quarto\nLuminária de mesa\nOrganizador de cabos', 'Casa', false);

  -- ── AI Memory ────────────────────────────────────────────
  INSERT INTO public.ai_memory (user_id, type, key, value, source, importance)
  VALUES
    (uid, 'fact', 'name', 'João', 'onboarding', 5),
    (uid, 'fact', 'city', 'Madrid', 'onboarding', 3),
    (uid, 'fact', 'university', 'Universidad Complutense de Madrid', 'onboarding', 3),
    (uid, 'fact', 'course', 'Mestrado em Administração de Empresas', 'onboarding', 3),
    (uid, 'preference', 'language', 'Português (pt-BR)', 'onboarding', 2),
    (uid, 'goal', 'master_degree', 'Concluir mestrado com sucesso', 'user', 4),
    (uid, 'habit', 'study_time', 'Costuma estudar às 19h', 'ai', 2);

  RAISE NOTICE 'Seed data inserted successfully for user %', uid;
END;
$$;