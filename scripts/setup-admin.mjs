import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  const env = {};
  const raw = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim();
  }
  return env;
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local"
  );
  process.exit(1);
}

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@personalos.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "123mudar";

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: list } = await supabase.auth.admin.listUsers();
let user = (list?.users ?? []).find((u) => u.email === ADMIN_EMAIL);

if (user) {
  console.log(`User ${ADMIN_EMAIL} already exists.`);
} else {
  const { data, error } = await supabase.auth.admin.createUser({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    email_confirm: true,
  });
  if (error) {
    console.error("Failed to create user:", error.message);
    process.exit(1);
  }
  user = data.user;
  console.log(`Created user ${ADMIN_EMAIL}.`);
}

const { error: pErr } = await supabase.from("profiles").upsert(
  {
    id: user.id,
    full_name: "Admin",
    first_name: "Admin",
    timezone: "Europe/Madrid",
    currency: "EUR",
  },
  { onConflict: "id" }
);
if (pErr) console.warn("profiles upsert:", pErr.message);

const { error: prefErr } = await supabase.from("user_preferences").upsert(
  {
    user_id: user.id,
    enabled_modules: ["shopping", "trips", "studies"],
  },
  { onConflict: "user_id" }
);
if (prefErr) console.warn("user_preferences upsert:", prefErr.message);

const { error: aErr } = await supabase.from("admin_users").upsert(
  { id: user.id },
  { onConflict: "id" }
);
if (aErr) console.warn("admin_users upsert:", aErr.message);

console.log(
  `Admin ready — email: ${ADMIN_EMAIL} | senha: ${ADMIN_PASSWORD} | Troque a senha após o primeiro acesso.`
);
