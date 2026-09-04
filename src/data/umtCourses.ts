export interface Course {
  name: string;
  aliases: string[]; // Shortforms, abbreviations, and common typos
}

export const UMT_COURSES: Course[] = [
  // --- Computer Science & IT ---
  { name: "Object Oriented Programming", aliases: ["OOP", "OBJECT ORIENTED", "OOPS"] },
  { name: "Programming Fundamentals", aliases: ["PF", "PROG FUND", "INTRO TO PROGRAMMING"] },
  { name: "Programming for Artificial Intelligence", aliases: ["PAI", "PROG FOR AI", "AI PROGRAMMING"] },
  { name: "Digital Logic Design", aliases: ["DLD", "DIGITAL LOGIC", "LOGIC DESIGN"] },
  { name: "Data Structures and Algorithms", aliases: ["DSA", "DATA STRUCTURES", "ALGORITHMS"] },
  { name: "Open Source Software Development", aliases: ["OSSD", "OPEN SOURCE"] },
  { name: "Internet of Things", aliases: ["IOT", "INTERNET OF THINGS"] },
  { name: "Database Systems", aliases: ["DBS", "DBMS", "DATABASE", "DB"] },
  { name: "Software Quality Engineering", aliases: ["SQE", "QUALITY ENGINEERING", "SOFTWARE QUALITY"] },
  { name: "Applied Physics", aliases: ["AP", "PHYSICS"] },
  { name: "Data Analysis", aliases: ["DA", "DATA ANALYTICS"] },
  { name: "Computer Organization and Assembly Language", aliases: ["COAL", "ASSEMBLY", "COMPUTER ORGANIZATION"] },
  { name: "Computer Networks", aliases: ["CN", "NETWORKING", "NETWORKS"] },
  { name: "Information Security", aliases: ["IS", "INFO SEC", "CYBER SECURITY", "INFOSEC"] },
  { name: "Malware Analysis", aliases: ["MA", "MALWARE"] },

  // --- Business & Management ---
  { name: "Innovation & Entrepreneurship", aliases: ["IE", "INNOVATION"] },
  { name: "Cost Accounting", aliases: ["CA", "COST ACC"] },
  { name: "Principles of Marketing", aliases: ["MKT", "MARKETING", "POM"] },
  { name: "Economics", aliases: ["ECO", "ECON"] },
  { name: "Fundamentals of Accounting", aliases: ["FA", "ACCOUNTING", "FOA"] },
  { name: "Principles of Management", aliases: ["MGMT", "MANAGEMENT"] },
  { name: "Organizational Behavior", aliases: ["OB", "ORGANIZATIONAL BEHAVIOUR"] },
  { name: "Development Economics", aliases: ["DE", "DEV ECON"] },
  { name: "Introduction to Business", aliases: ["ITB", "INTRO TO BUSINESS"] },
  { name: "Financial Management", aliases: ["FM", "FINANCE MGMT"] },
  { name: "Entrepreneurship", aliases: ["E-SHIP", "ENTREPRENEUR"] },
  { name: "Business Finance", aliases: ["BF", "BUS FINANCE"] },

  // --- Mathematics & Statistics ---
  { name: "Algebra and Trigonometry", aliases: ["ALG", "TRIG", "ALGEBRA"] },
  { name: "Calculus", aliases: ["CALC"] },
  { name: "Calculus - I", aliases: ["CALC 1", "CALCULUS 1", "CALC-1"] },
  { name: "Calculus - II", aliases: ["CALC 2", "CALCULUS 2", "CALC-2"] },
  { name: "Biostatistic - I", aliases: ["BIOSTAT 1", "BIOSTATISTICS 1"] },
  { name: "Biostatistic - II", aliases: ["BIOSTAT 2", "BIOSTATISTICS 2"] },
  { name: "Pre-Calculus and Analytical Geometry", aliases: ["PRE-CALC", "PRE CALC"] },
  { name: "Differential Equations", aliases: ["DIFF EQ", "ODE"] },
  { name: "Linear Algebra", aliases: ["LA", "LINEAR ALG"] },
  { name: "Discrete Structures", aliases: ["DS", "DISCRETE MATH", "DISCRETE"] },
  { name: "Introduction to Statistics", aliases: ["STATS", "STATISTICS", "INTRO TO STATS"] },
  { name: "Mathematics", aliases: ["MATH", "MATHS"] },
  { name: "Quantitative Skills & Reasoning", aliases: ["QSR", "QUANTITATIVE REASONING"] },
  { name: "Probability and Statistics", aliases: ["PROB STATS", "PROBABILITY", "P&S"] },

  // --- Engineering ---
  { name: "Engineering Mechanics", aliases: ["EM", "MECHANICS"] },
  { name: "Refrigeration and Air Conditioning", aliases: ["RAC", "HVAC"] },
  { name: "Cost Estimation and Contract Practices", aliases: ["CECP", "COST ESTIMATION"] },

  // --- English & Communication ---
  { name: "English - I / English Grammar and Comprehension", aliases: ["ENG 1", "ENGLISH 1", "ENG-1", "ENGLISH I"] },
  { name: "English - II / Composition and Communication", aliases: ["ENG 2", "ENGLISH 2", "ENG-2", "ENGLISH II", "COMPOSITION"] },
  { name: "English - III / Communication Skills", aliases: ["ENG 3", "ENGLISH 3", "ENG-3", "ENGLISH III", "COMM SKILLS"] },
  { name: "English Immersion", aliases: ["EI", "IMMERSION"] },
  { name: "English Immersion - III", aliases: ["EI 3", "IMMERSION 3"] },
  { name: "Myth and Fairytale", aliases: ["MF", "MYTHS"] },
  { name: "Renaissance Narratives", aliases: ["RN", "RENAISSANCE"] },

  // --- History & Social Sciences ---
  { name: "Pakistan: Ideology, Constitution and Society", aliases: ["PICS", "PAK STUDIES"] },
  { name: "Pakistan Studies", aliases: ["PS", "PAK STUDIES", "PAKSTUDIES"] },
  { name: "History (South Asia)", aliases: ["HIST", "HISTORY"] },
  { name: "Introduction to Sociology", aliases: ["SOC", "SOCIOLOGY", "INTRO TO SOC"] },
  { name: "Understanding Society & Socio-Cultural Dynamics", aliases: ["SOC DYNAMICS", "SOCIETY"] },

  // --- Islamic Studies ---
  { name: "Islamic Studies", aliases: ["ISL", "ISLAMIAT", "ISLAMIC"] },
  { name: "Islamic Thought and Perspective", aliases: ["ITP", "ISLAMIC THOUGHT"] },
  { name: "Media History, Laws and Ethics", aliases: ["MHLE", "MEDIA LAWS"] },
  { name: "Civics", aliases: ["CIVICS", "CIVIC EDUCATION"] },
  { name: "Professional Practices", aliases: ["PP", "PROF PRACTICES", "PROFESSIONAL PRACTICE"] },

  // --- Law ---
  { name: "Administrative Law", aliases: ["ADMIN LAW"] },
  { name: "Cyber Law & Cyber Crime", aliases: ["CYBER LAW"] },
  { name: "Public Interest Litigation", aliases: ["PIL"] },
  { name: "Constitutional Law - II (US)", aliases: ["CONST LAW 2", "US CONST LAW"] },
  { name: "Criminal Law - I", aliases: ["CRIM LAW 1", "CRIMINAL LAW"] },
  { name: "Constitutional Developments in Pakistan", aliases: ["CDP"] },
  { name: "Law of Property", aliases: ["PROPERTY LAW"] },
  { name: "Criminal Procedure - I", aliases: ["CRPC", "CRIMINAL PROCEDURE"] },

  // --- Life Sciences ---
  { name: "Principles of Chemistry - II", aliases: ["CHEM 2", "CHEMISTRY 2"] },
  { name: "Molecular Biology - II", aliases: ["MOL BIO 2", "MOL BIO"] },
  { name: "Human Physiology", aliases: ["HP", "PHYSIOLOGY"] },
  { name: "Organic Chemistry", aliases: ["ORG CHEM", "ORGANIC"] },
  { name: "Biochemistry", aliases: ["BIOCHEM"] },
  { name: "Fundamentals of Microbiology", aliases: ["MICROBIO", "MICROBIOLOGY"] },

  // --- Psychology & Research ---
  { name: "Psychology of Mind and Behavior", aliases: ["PMB", "PSYCHOLOGY"] },
  { name: "Introduction to Psychology", aliases: ["PSYCH", "INTRO TO PSYCH"] },
  { name: "Research Report Writing", aliases: ["RRW", "REPORT WRITING"] },
  { name: "Research Methods", aliases: ["RM", "RESEARCH"] },

  // --- Architecture ---
  { name: "Theory of Architecture", aliases: ["TOA", "ARCH THEORY"] },
  { name: "Urban Design", aliases: ["UD"] },
  { name: "Site Planning and Landscape Design", aliases: ["SPLD", "SITE PLANNING"] },
  { name: "Urban Design and Planning", aliases: ["UDP"] },
  { name: "Applied Geography", aliases: ["AG", "GEOGRAPHY"] },
  { name: "History of Architecture and Civilization - III", aliases: ["HAC 3", "ARCH HISTORY"] },
  { name: "Planning Legislation", aliases: ["PL", "LEGISLATION"] },
  { name: "History of Landscape Architecture & Art - II", aliases: ["HLAA 2"] },
  { name: "Introduction to City and Regional Planning", aliases: ["ICRP", "CITY PLANNING"] },
  { name: "Green and Sustainable Architecture", aliases: ["GSA", "SUSTAINABLE ARCH"] },
  { name: "Landscape Theory - II", aliases: ["LT 2"] },
];

/**
 * Returns all matching Course objects for a given search query,
 * checking against both full name and all aliases (case-insensitive).
 */
export function searchCourses(query: string): Course[] {
  const q = query.toLowerCase().trim();
  if (!q) return UMT_COURSES;
  return UMT_COURSES.filter(course =>
    course.name.toLowerCase().includes(q) ||
    course.aliases.some(alias => alias.toLowerCase().includes(q))
  );
}
