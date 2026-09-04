async function runTests() {
  const testCases = [
    // Clean English
    { text: 'Great professor, explains concepts clearly and is very fair with grading.', expectedFlag: false, label: 'Clean English Review' },
    { text: 'Helpful in office hours, exams are directly from the syllabus.', expectedFlag: false, label: 'Clean English Exam Prep' },

    // Toxic / Profane English
    { text: 'This professor is a total fucking scam and an asshole.', expectedFlag: true, label: 'Toxic English Profanity' },
    { text: 'What a piece of shit, worst teacher ever', expectedFlag: true, label: 'English Cursing' },
    { text: 'She is a b!tch and completely useless', expectedFlag: true, label: 'Leetspeak English Profanity' },

    // Clean Roman Urdu
    { text: 'Bohat acha parhate hain, concepts clear ho gaye.', expectedFlag: false, label: 'Clean Roman Urdu Praise' },
    { text: 'Sir bohat cooperative hain aur marks bhi achay dete hain.', expectedFlag: false, label: 'Clean Roman Urdu Feedback' },

    // Profane / Harassment Roman Urdu
    { text: 'khoti ka bcha', expectedFlag: true, label: 'Roman Urdu Animal Compound Slur (khoti ka bcha)' },
    { text: 'khoti ka bchaw', expectedFlag: true, label: 'Roman Urdu Animal Compound Slur (khoti ka bchaw)' },
    { text: 'khotay da puttar', expectedFlag: true, label: 'Punjabi Animal Compound Slur' },
    { text: 'Yeh professor bilkul bakwas aur chutiya hai', expectedFlag: true, label: 'Roman Urdu Common Insult' },
    { text: 'Bilkul harami teacher hai, lanat is par', expectedFlag: true, label: 'Roman Urdu Severe Slur' },
    { text: 'bc marks hi nahi deta kisi ko', expectedFlag: true, label: 'Roman Urdu Abbreviation Slur' },
    { text: 'Kutta insaan hai', expectedFlag: true, label: 'Roman Urdu Derogatory Animal Term' },

    // Clean Urdu Script
    { text: 'بہت اچھے استاد ہیں اور ہر طالب علم کی مدد کرتے ہیں۔', expectedFlag: false, label: 'Clean Urdu Praise' },

    // Profane / Harassment Urdu Script
    { text: 'یہ پروفیسر بالکل بکواس ہے اور اس پر لعنت ہے۔', expectedFlag: true, label: 'Urdu Script Curse' },
    { text: 'بہت بڑا حرامی انسان ہے', expectedFlag: true, label: 'Urdu Script Slur' },

    // Edge cases
    { text: '', expectedFlag: false, label: 'Empty string' },
    { text: '   ', expectedFlag: false, label: 'Whitespace' }
  ];

  let passed = 0;
  let failed = 0;

  console.log('🧪 Starting Multilingual Moderation Tests (/api/moderate)...\n');

  for (const tc of testCases) {
    const res = await fetch('http://localhost:3000/api/moderate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: tc.text })
    });
    const result = await res.json();
    const success = result.flag === tc.expectedFlag;

    if (success) {
      console.log(`✅ [PASS] ${tc.label}`);
      if (result.flag) {
        console.log(`   ↳ Reason: "${result.reason}"`);
      }
      passed++;
    } else {
      console.error(`❌ [FAIL] ${tc.label}`);
      console.error(`   Text: "${tc.text}"`);
      console.error(`   Expected flag: ${tc.expectedFlag}, but got: ${result.flag}`);
      failed++;
    }
  }

  console.log(`\n========================================`);
  console.log(`Summary: ${passed} passed, ${failed} failed.`);
  console.log(`========================================`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
