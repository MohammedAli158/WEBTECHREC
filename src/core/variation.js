const choices = [
  [/\bTo develop\b/gi, ['to build', 'to construct', 'to create']],
  [/\bTo create\b/gi, ['to build', 'to develop', 'to put together']],
  [/\bTo demonstrate\b/gi, ['to illustrate', 'to show', 'to explore']],
  [/\bDevelop\b/g, ['build', 'create', 'construct']],
  [/\bWrite a\b/gi, ['create a', 'develop a', 'prepare a']],
  [/\bCreate a\b/gi, ['build a', 'develop a', 'construct a']],
  [/\bThis program\b/gi, ['this exercise', 'this implementation', 'the solution']],
  [/\bThe program\b/gi, ['the exercise', 'the implementation', 'this solution']],
  [/\bIn this program\b/gi, ['in this exercise', 'within this implementation', 'here']],
  [/\bMust include\b/gi, ['include', 'make sure to include', 'ensure that it contains']],
  [/\buses\b/gi, ['employs', 'makes use of', 'uses']],
  [/\buse\b/gi, ['apply', 'include', 'use']],
  [/\busing\b/gi, ['with', 'through', 'by applying']],
  [/\bprovides\b/gi, ['supplies', 'makes available', 'provides']],
  [/\bdisplays\b/gi, ['shows', 'presents', 'displays']],
  [/\bretrieves\b/gi, ['fetches', 'obtains', 'retrieves']],
  [/\bcollects\b/gi, ['gathers', 'captures', 'collects']],
  [/\ballows\b/gi, ['enables', 'lets', 'allows']],
  [/\bcontains\b/gi, ['includes', 'holds', 'contains']],
  [/\bThe following\b/gi, ['this', 'the next section', 'the following']],
  [/\bcurrent\b/gi, ['present', 'current', 'active']],
  [/\bweb page\b/gi, ['webpage', 'page', 'web page']],
  [/\bweb pages\b/gi, ['webpages', 'pages', 'web pages']],
  [/\buser input\b/gi, ['entered data', 'provided input', 'user input']],
  [/\bsuitable message\b/gi, ['appropriate message', 'clear response', 'suitable message']],
  [/\bwithout reloading the page\b/gi, ['without requiring a page refresh', 'while the page remains loaded', 'without reloading the page']],
  [/\bthrough the application\b/gi, ['from the interface', 'within the application', 'through the application']],
  [/\bOpen VS Code\b/gi, ['launch VS Code', 'start VS Code', 'open VS Code']],
  [/\bGoto file\b/gi, ['navigate to File', 'open the File menu', 'go to File']],
  [/\bClick new file\b/gi, ['select New File', 'create a new file', 'click New File']],
  [/\bName the file as\b/gi, ['save the file as', 'name the file', 'set the filename to']],
  [/\bType the code\b/gi, ['enter the code', 'add the code', 'type the code']],
  [/\bRun npm install\b/gi, ['execute npm install', 'run npm install', 'install the package with npm']],
];

export function createSeed() {
  const words = new Uint32Array(2);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(words);
  else { words[0] = Math.floor(Math.random() * 0xffffffff); words[1] = Date.now() >>> 0; }
  return ((words[0] ^ (words[1] << 1)) >>> 0) || 1;
}

export function createRng(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(items, rng) {
  return items[Math.floor(rng() * items.length)];
}

function keepCase(original, replacement) {
  if (original.toUpperCase() === original && /[A-Z]/.test(original)) return replacement.toUpperCase();
  if (original[0] && original[0] === original[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
  return replacement[0].toLowerCase() + replacement.slice(1);
}

export function varyText(input, rng) {
  if (!input) return input;
  let text = input.replace(/\s+/g, ' ').trim();
  for (const [pattern, alternatives] of choices) {
    text = text.replace(pattern, (match) => keepCase(match, pick(alternatives, rng)));
  }
  if (rng() > 0.52) {
    text = text.replace(/^This exercise /i, pick(['this activity ', 'the exercise ', 'the task '], rng));
  }
  // Normalize sentence-internal capitalization after phrase substitutions.
  text = text.replace(/\b(in|within|through|with|by|and|of) (This|The)\b/g, (_, first, second) => `${first} ${second.toLowerCase()}`);
  return text;
}

function stripNumbering(text) {
  return String(text).replace(/^\s*(?:(?:\d+|[a-z]|[ivxlcdm]+)[.)]\s+)/i, '').trim();
}

export function varyList(list, rng) {
  return (list || []).map((item) => stripNumbering(varyText(item, rng))).filter(Boolean);
}

export function makeProgramVariation(program, rng, profile) {
  const labels = {
    statement: pick(['Program statement', 'Task statement', 'Exercise brief'], rng),
    aim: pick(['Aim', 'Objective', 'Purpose'], rng),
    description: pick(['Description', 'Overview', 'Concept summary'], rng),
    instructions: pick(['Implementation requirements', 'Instructions', 'Key requirements'], rng),
    tags: pick(['Tags and methods', 'Concepts used', 'Technologies / methods'], rng),
    steps: pick(['Procedure', 'Implementation steps', 'Steps followed'], rng),
    source: pick(['Source code', 'Program files', 'Implementation files'], rng),
    output: pick(['Output', 'Observed output', 'Execution snapshot'], rng),
    observation: pick(['Observation', 'Result noted', 'Execution note'], rng),
    conclusion: pick(['Conclusion', 'Learning outcome', 'Summary'], rng),
  };
  const statements = varyText(program.statement, rng);
  const aim = varyText(program.aim, rng);
  const description = varyText(program.description, rng);
  const instructions = varyList(program.instructions, rng);
  const tags = varyList(program.tags, rng);
  const steps = varyList(program.steps, rng);
  const observations = [
    'The implementation produced the expected behaviour for the supplied example data.',
    'The displayed result corresponded to the objective of the exercise.',
    'The main features were demonstrated successfully with the values included in this copy.',
    'The output provided a practical check of the concepts used in this exercise.'
  ];
  const conclusions = [
    `This exercise strengthened the practical understanding of ${profile.subject} concepts and their implementation.`,
    `The task provided hands-on practice with the tools and techniques involved in ${profile.subject}.`,
    `The completed work connected the theoretical ideas in ${profile.subject} with a working example.`
  ];
  return {
    ...program,
    variationLabels: labels,
    variedStatement: statements,
    variedAim: aim,
    variedDescription: description,
    variedInstructions: instructions,
    variedTags: tags,
    variedSteps: steps,
    observation: pick(observations, rng),
    conclusion: pick(conclusions, rng),
  };
}

export function randomGreeting(rng) {
  const morning = pick(['Good morning', 'Hello and good morning', 'Morning greetings', 'A bright morning to you'], rng);
  const afternoon = pick(['Good afternoon', 'Hello there', 'Greetings this afternoon', 'A pleasant afternoon to you'], rng);
  const evening = pick(['Good evening', 'Evening greetings', 'Hello for the evening', 'A pleasant evening to you'], rng);
  const generic = pick(['Hello', 'Hi there', 'Greetings', 'Welcome'], rng);
  return { morning, afternoon, evening, generic };
}

export function randomOutputLabel(rng) {
  return pick(['Sample run value', 'Generated example value', 'Lucky number for this copy', 'Random value in this generation'], rng);
}

function numberBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// Content banks used both for the generated source files and the rendered
// output screenshots so both stay semantically consistent but fresh.
export const BANKS = {
  firstNames: ['Aarav', 'Ishita', 'Rahul', 'Sana', 'Vikram', 'Meera', 'Arjun', 'Fatima', 'Karan', 'Neha', 'Aditya', 'Priya', 'Rohan', 'Ananya', 'Imran', 'Divya', 'Kabir', 'Sneha', 'Farhan', 'Riya'],
  lastNames: ['Sharma', 'Verma', 'Nair', 'Khan', 'Reddy', 'Iyer', 'Patel', 'Sheikh', 'Gupta', 'Joshi', 'Rao', 'Mehta', 'Das', 'Pillai', 'Ansari', 'Chowdhury'],
  sampleNames: ['Aarav Sharma', 'Ishita Verma', 'Rahul Nair', 'Sana Khan', 'Vikram Reddy', 'Meera Iyer', 'Arjun Patel', 'Fatima Sheikh', 'Karan Gupta', 'Neha Joshi', 'Aditya Rao', 'Priya Menon'],
  courses: ['Computer Science', 'Information Technology', 'Electronics and Communication', 'Electrical Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Artificial Intelligence', 'Data Science'],
  technologies: ['HTML', 'CSS', 'JavaScript', 'Bootstrap', 'Node.js', 'Express', 'React', 'MongoDB', 'REST APIs', 'Responsive Design', 'Flexbox', 'Semantic Markup'],
  hobbies: ['Reading', 'Sports', 'Music', 'Photography', 'Travelling', 'Coding', 'Painting', 'Cycling', 'Chess', 'Gardening', 'Writing', 'Sketching'],
  departments: ['CSE', 'IT', 'ECE', 'EEE', 'Mechanical', 'Civil', 'AI & DS'],
  cities: [
  ["Hyderabad", "Telangana"],
  ["hyderabad", "telangana"],
  ["HYDERABAD", "TELANGANA"],
  ["Hyd", "Telangana"],
  ["hyd", "telangana"],
  ["HYD", "TELANGANA"],
  ["Hyd", "Telengana"],
  ["hyd", "telengana"],
  ["HYD", "TELENGANA"],
  ["Hyderabad", "Telengana"],
  ["hyderabad", "telengana"],
  ["HYDERABAD", "TELENGANA"],
  ["Hydrabad", "Telangana"],
  ["Hyderbad", "Telangana"],
  ["Hyderabed", "Telangana"],
  ["Hyderabaad", "Telangana"],
  ["Hydrabad", "Telengana"],
  ["Hyderbad", "Telengana"],
  ["Hyderabed", "Telengana"],
  ["Hyderabaad", "Telengana"],
  ["Hyd.", "Telangana"],
  ["Hyd.", "Telengana"],
  ["Hyderabad", "Telangana State"],
  ["hyderabad", "telangana state"],
  ["HYDERABAD", "TELANGANA STATE"],
  ["Hyderabad", "T.S."],
  ["Hyd", "T.S."],
  ["HYD", "TS"],
  ["Hyderabad", "TG"],
  ["hyderabad", "tg"],
  ["HYDERABAD", "TG"]
],
  campusParagraphs: [
    'The institute offers undergraduate and postgraduate programmes in engineering and technology. The campus includes modern laboratories, a central library, computing facilities and sports grounds for students.',
    'Students learn in well-equipped classrooms supported by digital resources, experienced faculty and active research groups across several departments.',
    'The campus provides a comfortable learning environment with spacious lecture halls, a digital library, innovation centres and dedicated spaces for co-curricular activities.',
    'Our academic environment combines classroom teaching with hands-on laboratory work, industry interaction and student-led technical clubs.',
    'Facilities on campus include advanced computing labs, a reference library, seminar halls and open areas used for project exhibitions and cultural events.',
    'The college encourages practical learning through workshops, internships and regular technical events organised by the various departments.',
  ],
  visionParagraphs: [
    'To prepare skilled, ethical and socially responsible professionals who can address real-world engineering challenges.',
    'To create an environment where curiosity, innovation and responsible engineering practice are valued equally.',
    'To develop graduates who think critically, communicate clearly and contribute meaningfully to society and industry.',
    'To encourage research, teamwork and continuous learning so that students are ready for a rapidly changing technological landscape.',
  ],
  welcomeParagraphs: [
    'Use the navigation links to move between the pages of this website and explore the information provided.',
    'The menu connects the different sections of the site so that visitors can reach any page quickly.',
    'Each page is connected through hyperlinks and presents a distinct part of the overall information.',
    'Follow the menu on the left to view the other pages and the material available for each section.',
  ],
  featureLabels: ['Structured layout', 'External stylesheet', 'Responsive design', 'Flexible grid system', 'Reusable styling', 'Clean typography', 'Consistent spacing', 'Accessible markup'],
  footerNotes: ['{org}'],
  suspiciousSources: ['Abdul', 'Sehkan', 'Alisha'],
};

function randomPersonName(rng, exclude = []) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const name = `${pick(BANKS.firstNames, rng)} ${pick(BANKS.lastNames, rng)}`;
    if (!exclude.includes(name)) return name;
  }
  return `${pick(BANKS.firstNames, rng)} ${pick(BANKS.lastNames, rng)}`;
}

function randomRollNumber(rng) {
  return `1604-${numberBetween(rng, 22, 26)}-${numberBetween(rng, 700, 799)}-${String(numberBetween(rng, 100, 999))}`;
}

function randomCity(rng) {
  const [city, state] = pick(BANKS.cities, rng);
  return { city, state };
}

// Fill the sample/demo values with fresh content whenever the user left the
// pre-filled defaults untouched. Real user input is always preserved.
export function randomizeProfile(profile, rng) {
  const used = [profile.fullName];
  if (profile.students[1].name === 'Participant Two') {
    profile.students[1].name = randomPersonName(rng, used);
    used.push(profile.students[1].name);
  }
  if (profile.students[1].roll === 'SAMPLE-ROLL-02') profile.students[1].roll = randomRollNumber(rng);
  if (profile.students[2].name === 'Participant Three') {
    profile.students[2].name = randomPersonName(rng, used);
    used.push(profile.students[2].name);
  }
  if (profile.students[2].roll === 'SAMPLE-ROLL-03') profile.students[2].roll = randomRollNumber(rng);

  if (profile.projectTitle === 'Web Technologies Demonstration') {
    profile.projectTitle = pick([
      'Web Technologies Demonstration',
      'Developer Weekly',
      'Campus Information Portal',
      'Interactive Web Lab',
      'Modern Web Showcase',
      'Student Web Project',
    ], rng);
  }
  const defaultDescription = 'A small academic project created to demonstrate web development concepts and interactive features.';
  if (!profile.websiteDescription || profile.websiteDescription === defaultDescription) {
    profile.websiteDescription = pick([
      'A small academic project created to demonstrate web development concepts and interactive features.',
      'A compact website built to practise layout, styling and interactive behaviour using standard web technologies.',
      'An educational project that applies core HTML, CSS and JavaScript ideas in a practical example.',
      'A demonstration site that brings together structure, presentation and interactivity in one place.',
      'A student project exploring modern web development techniques through a simple, usable interface.',
    ], rng);
  }
  const year = new Date().getFullYear();
  const footerIsAutomatic = !profile.footerText || /^\u00A9\s.*\u00B7/.test(profile.footerText);
  if (footerIsAutomatic) {
    profile.footerText = pick(BANKS.footerNotes, rng).replaceAll('{year}', String(year)).replaceAll('{org}', profile.college || profile.subject);
  }

  if (profile.item1 === 'HTML' && profile.item2 === 'CSS' && profile.item3 === 'JavaScript') {
    const tech = [...BANKS.technologies];
    for (let i = tech.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [tech[i], tech[j]] = [tech[j], tech[i]];
    }
    profile.item1 = tech[0];
    profile.item2 = tech[1];
    profile.item3 = tech[2];
  }
  if (profile.option1 === 'Computer Science' && profile.option2 === 'Information Technology') {
    const courses = [...BANKS.courses];
    for (let i = courses.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [courses[i], courses[j]] = [courses[j], courses[i]];
    }
    profile.option1 = courses[0];
    profile.option2 = courses[1];
  }
  if (profile.preference1 === 'Reading' && profile.preference2 === 'Sports') {
    const hobbies = [...BANKS.hobbies];
    for (let i = hobbies.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [hobbies[i], hobbies[j]] = [hobbies[j], hobbies[i]];
    }
    profile.preference1 = hobbies[0];
    profile.preference2 = hobbies[1];
  }
  if (profile.eventText === 'I am exploring interactive web technologies.') {
    profile.eventText = pick([
      'I am exploring interactive web technologies.',
      'This form demonstrates how JavaScript handles user events.',
      'Learning how the browser responds to user actions.',
      'Practising DOM manipulation with a simple example.',
      'Testing form submission and event listeners in the browser.',
    ], rng);
  }
  if (profile.fileText.initial === 'Initial content for the Web Technologies file exercise.') {
    profile.fileText.initial = pick([
      'Initial content for the Web Technologies file exercise.',
      'Sample text created before the file operations begin.',
      'This line was written when the demo file was created.',
      'Starting content used to demonstrate file handling.',
    ], rng);
  }
  if (profile.fileText.written === 'This text was written with the Node.js file system module.') {
    profile.fileText.written = pick([
      'This text was written with the Node.js file system module.',
      'Content added using the write operation of the fs module.',
      'The program stored this line in a new file.',
      'Data written to disk during the Node.js demonstration.',
    ], rng);
  }
  if (profile.fileText.appended === 'Additional content appended during the demonstration.') {
    profile.fileText.appended = pick([
      'Additional content appended during the demonstration.',
      'A second line was added using the append operation.',
      'This text extends the file without replacing earlier content.',
      'Further content appended while the module executed.',
    ], rng);
  }
  if (profile.collectionName === 'students' && profile.collection2 === 'courses') {
    const collections = ['students', 'courses', 'records', 'entries', 'documents', 'members', 'subjects', 'results'];
    const shuffled = [...collections].sort(() => rng() - 0.5);
    profile.collectionName = shuffled[0];
    profile.collection2 = shuffled[1];
  }
  const loc = randomCity(rng);
  profile.sampleCity = profile.sampleCity || loc.city;
  profile.sampleState = profile.sampleState || loc.state;
  return profile;
}
