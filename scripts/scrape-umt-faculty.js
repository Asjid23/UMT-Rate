const axios = require('axios');
const cheerio = require('cheerio');
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const https = require('https');

const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach(line => {
    const [key, ...rest] = line.split('=');
    if (key && rest.length) process.env[key.trim()] = rest.join('=').trim();
  });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const httpsAgent = new https.Agent({ keepAlive: true });
const axiosClient = axios.create({ httpsAgent, timeout: 5000 });

function cleanNameStr(name) {
  let cleanName = name.trim().replace(/\s+/g, ' ');
  const prefixes = ['Dr.', 'Dr', 'Prof.', 'Prof', 'Adv.', 'Adv', 'Ar.', 'Ar', 'Engr.', 'Engr', 'Mr.', 'Mrs.', 'Ms.'];
  const matchedPrefix = prefixes.find(p => cleanName.toLowerCase().startsWith(p.toLowerCase() + ' '));
  if (matchedPrefix) {
    cleanName = cleanName.substring(matchedPrefix.length + 1).trim();
  }
  return cleanName;
}

const slugToDept = {
  'se': 'Software Engineering',
  'cs': 'Computer Science',
  'informatics': 'Informatics',
  'ai': 'Artificial Intelligence',
  'cyber': 'Cyber Security',
  'architecture': 'Architecture',
  'sap': 'Architecture',
  'law': 'Law',
  'math': 'Mathematics',
  'physics': 'Physics',
  'chemistry': 'Chemistry',
  'ee': 'Electrical Engineering',
  'me': 'Mechanical Engineering',
  'civil': 'Civil Engineering',
  'bba': 'Business Administration',
  'mba': 'Business Administration',
  'english': 'English',
  'psychology': 'Psychology',
  'sociology': 'Sociology',
  'economics': 'Economics',
  'finance': 'Finance',
  'marketing': 'Marketing',
  'management': 'Management',
  'iss1': 'Management',
  'qec': 'Quality Enhancement',
  'oric': 'Research & Innovation',
  'sbe': 'Business & Economics'
};

function capitalizeFirstLetter(string) {
  if (!string) return '';
  return string.charAt(0).toUpperCase() + string.slice(1);
}

const targetUrls = [
  'https://www.umt.edu.pk/faculty.aspx',
  'https://sst.umt.edu.pk/faculty.aspx',
  'https://hsm.umt.edu.pk/faculty.aspx'
];

const commonCourses = [
  "Computer Organization and Assembly Language",
  "Computer Networks",
  "Computer Architecture",
  "Database Systems",
  "Data Structures",
  "Object Oriented Programming",
  "Machine Learning",
  "Artificial Intelligence",
  "Software Engineering",
  "Operating Systems",
  "Web Development",
  "Calculus",
  "Linear Algebra",
  "Physics",
  "Human Computer Interaction"
];

async function extractCoursesFromProfile(profileUrl) {
  if (!profileUrl) return null;
  try {
    const res = await axiosClient.get(profileUrl);
    const $ = cheerio.load(res.data);
    
    const bodyText = $('body').text().replace(/\s+/g, ' ');
    const foundCourses = [];
    
    // Attempt to extract specific courses if they appear on the page text
    for (const course of commonCourses) {
      if (bodyText.toLowerCase().includes(course.toLowerCase())) {
        foundCourses.push(course);
      }
    }
    
    if (foundCourses.length > 0) {
      return Array.from(new Set(foundCourses)).join(', ');
    }
  } catch (err) {}
  return null;
}

async function scrapeUMTFaculty() {
  console.log('🌐 Starting UMT Faculty Scraper (Course & Specialization Mapping)...');
  
  const facultyMap = new Map();

  for (const targetUrl of targetUrls) {
    try {
      console.log(`✅ Fetching ${targetUrl}...`);
      const res = await axiosClient.get(targetUrl);
      const $ = cheerio.load(res.data);
      
      const rows = $('tr').toArray();
      const cards = $('.faculty-card, .team-member, .staff-member').toArray();
      const elementsToParse = rows.length > 0 ? rows : cards;
      
      for (const el of elementsToParse) {
        const nameElem = $(el).find('.person-name, .member-name, h3, h4');
        const descElem = $(el).find('.job-description, .designation');

        if (nameElem.length > 0) {
          const aTag = nameElem.find('a').first();
          let rawName = nameElem.text().trim();
          let profileUrl = null;
          let extractedSlug = '';
          
          if (aTag.length > 0) {
            rawName = aTag.text().trim();
            const href = aTag.attr('href');
            if (href) {
              if (href.startsWith('http')) {
                profileUrl = href;
              } else if (href.startsWith('/')) {
                profileUrl = new URL(targetUrl).origin + href;
              } else {
                profileUrl = new URL(targetUrl).origin + '/' + href;
              }
              
              try {
                const pUrl = new URL(profileUrl);
                const pathParts = pUrl.pathname.split('/').filter(p => p);
                if (pathParts.length > 0) {
                  extractedSlug = pathParts[0].toLowerCase();
                }
              } catch (e) {}
            }
          }
          if (!rawName) continue;
          
          const cleanName = cleanNameStr(rawName);
          let designation = descElem.text().trim().replace(/\s+/g, ' ');
          if (designation.toLowerCase() === 'computing') designation = 'Faculty Member';
          
          let department = slugToDept[extractedSlug] || capitalizeFirstLetter(extractedSlug) || designation;
          if (department === designation && extractedSlug) {
             department = capitalizeFirstLetter(extractedSlug);
          }
          
          if (!department || department === 'Faculty Member') department = 'General Faculty';
          
          if (cleanName && !facultyMap.has(cleanName)) {
            facultyMap.set(cleanName, {
              rawName, cleanName, department, profileUrl, subjects: department
            });
          }
        }
      }
    } catch (error) {
      console.error(`❌ Error fetching ${targetUrl}:`, error.message);
    }
  }

  const professors = Array.from(facultyMap.values());
  console.log(`📊 Scraped ${professors.length} faculty members. Crawling individual profiles for detailed courses...`);

  let updateCount = 0;
  
  // Batch crawl individual profiles
  for (let i = 0; i < professors.length; i += 20) {
    process.stdout.write(`\rCrawling batch ${Math.floor(i/20) + 1} of ${Math.ceil(professors.length/20)}... `);
    const chunk = professors.slice(i, i + 20);
    await Promise.all(chunk.map(async (prof) => {
      if (prof.profileUrl) {
        const foundCourses = await extractCoursesFromProfile(prof.profileUrl);
        if (foundCourses) {
          prof.subjects = foundCourses;
          console.log(`\nUpdated ${prof.rawName}: Subjects -> "${prof.subjects}"`);
        }
      }
    }));
  }
  console.log('\n✅ Crawling complete!');

  console.log('Generating SQL Dump for Supabase...');
  
  const { data: existingProfs } = await supabase.from('professors').select('id, name');
  let sqlDump = '-- Run this in the Supabase SQL Editor to bypass RLS and update detailed courses!\n\n';

  for (const prof of professors) {
    const existing = existingProfs?.find(ep => cleanNameStr(ep.name) === prof.cleanName);
    if (existing) {
      const safeDept = prof.department.replace(/'/g, "''");
      const safeSubjects = prof.subjects.replace(/'/g, "''");
      sqlDump += `UPDATE professors SET department = '${safeDept}', subjects = '${safeSubjects}' WHERE id = '${existing.id}';\n`;
      updateCount++;
    }
  }

  const outPath = path.join(__dirname, '..', 'update-courses.sql');
  fs.writeFileSync(outPath, sqlDump);

  console.log(`🎉 Successfully generated update-courses.sql for ${updateCount} professors!`);
  console.log(`👉 Please run the contents of 'update-courses.sql' inside the Supabase SQL Editor.`);
}

scrapeUMTFaculty();
