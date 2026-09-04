import { searchCourses, UMT_COURSES } from '../src/data/umtCourses.ts';

console.log('🧪 Testing UMT Course Catalog with Alias Search...\n');

// 1. Total count
console.log(`Total courses: ${UMT_COURSES.length}`);
if (UMT_COURSES.length < 88) { console.error('❌ Expected 88 courses'); process.exit(1); }
console.log('✅ [PASS] Full course catalog present');

// 2. Search by full name
const dbResult = searchCourses('Database Systems');
if (!dbResult.some(c => c.name === 'Database Systems')) { console.error('❌ Database Systems not found by name'); process.exit(1); }
console.log('✅ [PASS] Search "Database Systems" by name');

// 3. Search by alias: DLD → Digital Logic Design
const dldResult = searchCourses('DLD');
if (!dldResult.some(c => c.name === 'Digital Logic Design')) { console.error('❌ DLD alias not resolving to Digital Logic Design'); process.exit(1); }
console.log('✅ [PASS] Alias "DLD" → Digital Logic Design');

// 4. Search by alias: OOP → Object Oriented Programming
const oopResult = searchCourses('OOP');
if (!oopResult.some(c => c.name === 'Object Oriented Programming')) { console.error('❌ OOP alias not resolving'); process.exit(1); }
console.log('✅ [PASS] Alias "OOP" → Object Oriented Programming');

// 5. Search by alias: DSA → Data Structures and Algorithms
const dsaResult = searchCourses('DSA');
if (!dsaResult.some(c => c.name === 'Data Structures and Algorithms')) { console.error('❌ DSA alias not resolving'); process.exit(1); }
console.log('✅ [PASS] Alias "DSA" → Data Structures and Algorithms');

// 6. Search by alias: DBMS → Database Systems
const dbmsResult = searchCourses('DBMS');
if (!dbmsResult.some(c => c.name === 'Database Systems')) { console.error('❌ DBMS alias not resolving'); process.exit(1); }
console.log('✅ [PASS] Alias "DBMS" → Database Systems');

// 7. Search partial alias: CALC → Calculus, Calculus - I, Calculus - II
const calcResult = searchCourses('CALC');
const calcNames = calcResult.map(c => c.name);
console.log('CALC matches:', calcNames);
if (!calcNames.includes('Calculus') || !calcNames.includes('Calculus - I') || !calcNames.includes('Calculus - II')) {
  console.error('❌ CALC alias not matching all Calculus variants'); process.exit(1);
}
console.log('✅ [PASS] Alias "CALC" matches Calculus variants');

// 8. Search partial name: "prog" → Programming courses
const progResult = searchCourses('PROG FUND');
if (!progResult.some(c => c.name === 'Programming Fundamentals')) { console.error('❌ PROG FUND alias not resolving'); process.exit(1); }
console.log('✅ [PASS] Alias "PROG FUND" → Programming Fundamentals');

// 9. Empty search → all courses
const allResult = searchCourses('');
if (allResult.length !== UMT_COURSES.length) { console.error('❌ Empty search should return all courses'); process.exit(1); }
console.log('✅ [PASS] Empty search returns all courses');

// 10. Every course has at least one alias
const noAliases = UMT_COURSES.filter(c => !c.aliases || c.aliases.length === 0);
if (noAliases.length > 0) { console.error('❌ Courses missing aliases:', noAliases.map(c => c.name)); process.exit(1); }
console.log('✅ [PASS] All courses have at least one alias');

console.log('\n========================================');
console.log(`✅ All tests passed! (${UMT_COURSES.length} courses verified)`);
console.log('========================================');
