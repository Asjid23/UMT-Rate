/**
 * Cleanup script: removes "Civics" and "Professional Practices" from all
 * professor subjects fields and deletes associated reviews.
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

const SUBJECTS_TO_REMOVE = ['civics', 'professional practices'];

function removeSubjects(subjectsStr) {
  if (!subjectsStr) return subjectsStr;
  const parts = subjectsStr
    .split(',')
    .map(s => s.trim())
    .filter(s => !SUBJECTS_TO_REMOVE.includes(s.toLowerCase()));
  return parts.join(', ');
}

async function main() {
  console.log('🔍 Fetching all professors...');
  const { data: professors, error: fetchErr } = await supabase
    .from('professors')
    .select('id, name, subjects');

  if (fetchErr) { console.error('❌ Fetch error:', fetchErr.message); process.exit(1); }
  console.log(`   Found ${professors.length} professors.\n`);

  let updated = 0;
  for (const prof of professors) {
    const cleaned = removeSubjects(prof.subjects);
    if (cleaned === prof.subjects) continue; // no change needed

    console.log(`✏️  [${prof.name}]`);
    console.log(`   Before: "${prof.subjects}"`);
    console.log(`   After:  "${cleaned}"`);

    const { error: updateErr } = await supabase
      .from('professors')
      .update({ subjects: cleaned || null })
      .eq('id', prof.id);

    if (updateErr) {
      console.error(`   ❌ Update failed: ${updateErr.message}`);
    } else {
      console.log(`   ✅ Updated\n`);
      updated++;
    }
  }

  console.log(`\n📋 Updated ${updated} professor record(s).`);

  // Remove reviews whose subject/course_code matches the removed subjects
  console.log('\n🗑️  Removing reviews with these subjects...');
  for (const subj of ['Civics', 'Professional Practices']) {
    const { data: deleted, error: delErr } = await supabase
      .from('reviews')
      .delete()
      .or(`subject.ilike.${subj},course_code.ilike.${subj}`)
      .select('id');

    if (delErr) {
      console.error(`   ❌ Error deleting reviews for "${subj}": ${delErr.message}`);
    } else {
      console.log(`   ✅ Deleted ${deleted?.length ?? 0} review(s) for "${subj}"`);
    }
  }

  console.log('\n✅ Cleanup complete.');
}

main();
