/**
 * Reset Course Associations & Clean Test Reviews
 *
 * Usage:
 *   node scripts/reset-courses.mjs
 *
 * Cleans out test reviews and resets static professor-course tags.
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach((line) => {
    const [key, ...rest] = line.split('=');
    if (key && rest.length) process.env[key.trim()] = rest.join('=').trim();
  });
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Use service role key if available for administrative cleanup, fallback to anon key
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Missing Supabase URL or Key in environment.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function main() {
  console.log('🧹 Starting cleanup of test reviews and static course tags...\n');

  // 1. Delete test reviews
  const testSubjects = ['Civics', 'Artificial Intelligence', 'Digital Logic Design'];
  for (const subj of testSubjects) {
    const { data: deleted, error: delErr } = await supabase
      .from('reviews')
      .delete()
      .or(`subject.ilike.%${subj}%,course_code.ilike.%${subj}%`)
      .select('id');

    if (delErr) {
      console.warn(`⚠️ Note on deleting "${subj}" reviews: ${delErr.message}`);
      console.log('   (If RLS blocked this deletion, run section 6 of supabase-subject-refactor.sql in Supabase SQL Editor)');
    } else {
      console.log(`✅ Deleted ${deleted?.length ?? 0} review(s) for "${subj}"`);
    }
  }

  // 2. Clear static subjects from professors
  const { data: updated, error: updErr } = await supabase
    .from('professors')
    .update({ subjects: null })
    .not('subjects', 'is', null)
    .select('id, name');

  if (updErr) {
    console.warn(`⚠️ Note on resetting professor subjects: ${updErr.message}`);
    console.log('   (Run section 6 of supabase-subject-refactor.sql in Supabase SQL Editor)');
  } else {
    console.log(`✅ Reset course tags on ${updated?.length ?? 0} professor record(s).`);
  }

  console.log('\n✨ Dynamic course tag derivation is now active in the UI:');
  console.log('   Professor cards dynamically derive tags ONLY from actual published reviews.');
}

main();
