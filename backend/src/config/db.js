const { createClient } = require('@supabase/supabase-js');

let client;

function getSupabase() {
  if (client) return client;

  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey || url.includes('your-project-ref') || serviceRoleKey === 'your-service-role-key') {
    throw new Error(
      'Missing Supabase credentials. Open backend/.env and set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from Project Settings → API.',
    );
  }

  let host;
  try {
    host = new URL(url).hostname;
  } catch {
    throw new Error(`Invalid SUPABASE_URL: "${url}". Expected https://YOUR_PROJECT_REF.supabase.co`);
  }

  // Dashboard links (supabase.com/dashboard/...) are not the API base URL.
  if (!/^[a-z0-9-]+\.supabase\.co$/i.test(host)) {
    throw new Error(
      `SUPABASE_URL must be the Project API URL (https://xxxx.supabase.co), not a dashboard link. You have host "${host}". Copy Project URL from Project Settings → API.`,
    );
  }

  if (!serviceRoleKey.startsWith('eyJ')) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY looks invalid. Copy the service_role secret (JWT starting with eyJ) from Project Settings → API.',
    );
  }

  client = createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return client;
}

function throwIfError(error) {
  if (!error) return;
  let message = error.message || String(error);
  if (typeof message === 'string' && message.includes('<!DOCTYPE html')) {
    message =
      'Supabase returned an HTML page instead of JSON. SUPABASE_URL is wrong — use https://YOUR_PROJECT_REF.supabase.co from Project Settings → API (not a dashboard URL).';
  }
  const err = new Error(message);
  err.code = error.code;
  err.details = error.details;
  err.hint = error.hint;
  throw err;
}

const supabase = new Proxy({}, {
  get(_target, property) {
    const value = getSupabase()[property];
    return typeof value === 'function' ? value.bind(getSupabase()) : value;
  },
});

module.exports = { supabase, throwIfError };
