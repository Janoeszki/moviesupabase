// Settings for talking to Supabase.
// Find both values in the Supabase dashboard: Project Settings → API Keys.
//
// Is it safe to put this key in frontend code? YES.
// The "publishable" key only identifies your project. What a visitor may
// actually read or write is decided by the Row Level Security policies in
// the database (see supabase/migrations/001_favie_zone.sql).
// ⚠️ NEVER put the "secret" / "service_role" key in an Angular app.
export const environment = {
  supabaseUrl: 'https://xjtgdvxaojetttmiagni.supabase.co',
  supabaseKey: 'sb_publishable_CoTqzEpf6qabZHgbUkebew_T0g8o4aF',
};
