/* Beauty Bar — Supabase connection.
   Fill in the Project URL and the public "anon" (publishable) key from
   Supabase → Project Settings → API. Both values are public and safe to ship.

   NEVER put the service_role / secret key in this file: it bypasses Row Level
   Security and anyone could read or delete every booking.

   Leave both empty and nothing breaks: the booking form falls back to the
   call/text handoff and /admin/ shows its setup screen. */
window.BEAUTY_BAR = {
  SUPABASE_URL: 'https://ylhstoinatbjctmpujbb.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_ZXesQ3swMiCMombAI6vgpg_imQqBpCJ'
};
