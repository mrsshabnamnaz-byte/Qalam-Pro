// supabase-config.js – the ONLY file you edit to connect Qalam Pro to your own Supabase project.
// 1) Paste your Project URL and your "anon public" key (Supabase → Project Settings → API).
// 2) NEVER paste the "service_role" key here. It would give everyone full access to your database.
// The anon key is meant to be public; your data is protected by the Row Level Security rules in supabase-setup.sql.
window.QALAM_SUPABASE = {
  url: 'YOUR_SUPABASE_URL',          // looks like https://abcdefgh.supabase.co
  anonKey: 'YOUR_SUPABASE_ANON_KEY'
};
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['supabase-config.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
