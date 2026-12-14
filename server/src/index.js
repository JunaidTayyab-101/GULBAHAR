'use strict';

// Local development listener. On Vercel, api/index.js is used instead.
const app = require('./app');
const { isConfigured } = require('./supabase');

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`GULBAHAR server listening on http://localhost:${PORT}`);
  console.log(
    isConfigured()
      ? 'Supabase: configured'
      : 'Supabase: NOT configured — set SUPABASE_URL + SUPABASE_ANON_KEY in server/.env (API returns 503 until then)',
  );
});
