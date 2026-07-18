require('dotenv').config();

const bcrypt = require('bcryptjs');
const { supabase, throwIfError } = require('./config/db');

async function seed() {
  const email = (process.env.ADMIN_EMAIL || 'placement@campus.edu').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
  const passwordHash = await bcrypt.hash(password, 12);

  const { data: existing, error: existingError } = await supabase
    .from('users')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  throwIfError(existingError);

  if (existing) {
    const { error } = await supabase
      .from('users')
      .update({
        name: 'Placement Officer',
        password_hash: passwordHash,
        role: 'ADMIN',
        status: 'APPROVED',
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id);
    throwIfError(error);
  } else {
    const { error } = await supabase.from('users').insert({
      name: 'Placement Officer',
      email,
      password_hash: passwordHash,
      role: 'ADMIN',
      status: 'APPROVED',
      skills: [],
    });
    throwIfError(error);
  }

  console.log(`Supabase ready. Placement Officer: ${email}`);
}

seed().catch((error) => {
  const msg = error.message || String(error);
  console.error(msg.startsWith('<!') ? 'Supabase request failed (check SUPABASE_URL in backend/.env).' : msg);
  process.exitCode = 1;
});
