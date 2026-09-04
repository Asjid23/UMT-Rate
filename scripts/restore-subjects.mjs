/**
 * Restore script: puts back the original subjects for professors
 * that were mistakenly cleared.
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach(line => {
    const [key, ...rest] = line.split('=');
    if (key && rest.length) process.env[key.trim()] = rest.join('=').trim();
  });
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const RESTORE = [
  { name: 'Abdul Basit',  subjects: 'Civics' },
  { name: 'Ammar Haider', subjects: 'Civics, Professional Practices' },
];

async function main() {
  for (const { name, subjects } of RESTORE) {
    const { data, error: fetchErr } = await supabase
      .from('professors')
      .select('id, name, subjects')
      .ilike('name', name)
      .limit(1)
      .single();

    if (fetchErr || !data) {
      console.error(`❌ Could not find professor "${name}":`, fetchErr?.message);
      continue;
    }

    const { error: updateErr } = await supabase
      .from('professors')
      .update({ subjects })
      .eq('id', data.id);

    if (updateErr) {
      console.error(`❌ Failed to restore "${name}":`, updateErr.message);
    } else {
      console.log(`✅ Restored "${name}" → subjects: "${subjects}"`);
    }
  }

  console.log('\nDone.');
}

main();
