import { pick, varyText } from './variation.js';

function hasHumanText(value) {
  const text = String(value || '').trim();
  return text.length >= 8 && /[A-Za-z]/.test(text) && text.split(/\s+/).length >= 2 && !/PLACEHOLDER_/.test(text);
}

function varyQuotedStrings(content, rng) {
  return content.replace(/(["'`])((?:(?!\1)[^\\]|\\.){10,}?)\1/g, (match, quote, value) => {
    if (!hasHumanText(value)) return match;
    if (value.includes('\\') || value.includes(quote)) return match;
    if (quote === '`' && value.includes('${')) return match;
    if (/https?:|www\.|@|\/|\\|\{|\}|<|>|=|;|\(|\)|^\s*#/.test(value)) return match;
    return quote + varyText(value, rng) + quote;
  });
}

function varyMarkupText(content, rng) {
  if (typeof DOMParser === 'undefined') return content;
  try {
    const doc = new DOMParser().parseFromString(content, 'text/html');
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const parent = node.parentElement;
      if (!parent) continue;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA' || tag === 'OPTION') continue;
      const value = node.nodeValue;
      if (!hasHumanText(value)) continue;
      node.nodeValue = varyText(value, rng);
    }
    return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
  } catch {
    return content;
  }
}


function slug(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase()
    .slice(0, 48) || 'webtech_lab';
}

function safeInline(value) {
  return String(value ?? '').replace(/[\r\n\t]+/g, ' ').replace(/[<>]/g, '').trim();
}

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
function escapeJs(value) {
  return String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"').replaceAll('\n', '\\n').replaceAll('\r', '').replaceAll('\t', '\\t');
}
function escapeJson(value) {
  return String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"').replaceAll('\n', '\\n').replaceAll('\r', '\\r').replaceAll('\t', '\\t');
}

export function collectProfile(formData) {
  const get = (key, fallback = '') => safeInline(formData.get(key) || fallback);
  const fullName = get('fullName');
  const rollNumber = get('rollNumber');
  const year = new Date().getFullYear();
  const projectTitle = get('projectTitle', 'Web Technologies Demonstration');
  const subject = get('subject');

  // Only students whose name the user actually typed are included.
  // Rows with a blank name are dropped entirely.
  const students = [{
    name: fullName,
    roll: rollNumber,
    subject,
    internal: get('student1Internal'),
    external: get('student1External'),
  }];
  for (let index = 2; index <= 6; index += 1) {
    const name = get(`student${index}Name`);
    if (!name) continue;
    students.push({
      name,
      roll: get(`student${index}Roll`),
      subject: get(`student${index}Subject`),
      internal: get(`student${index}Internal`),
      external: get(`student${index}External`),
    });
  }

  const defaultFooter = subject ? `© ${year} ${fullName} · ${subject}` : `© ${year} ${fullName}`;
  const profile = {
    fullName,
    firstName: fullName.split(/\s+/)[0] || 'Student',
    rollNumber,
    branch: get('branch'),
    gender: get('gender'),
    semester: get('semester', 'Not specified'),
    academicYear: get('academicYear', `${year}–${year + 1}`),
    college: get('college'),
    subject,
    subjectCode: get('subjectCode', '—'),
    faculty: get('faculty', '—'),
    submissionDate: get('submissionDate') || new Date().toISOString().slice(0, 10),
    email: get('email', 'student@example.com'),
    phone: get('phone', '0000000000'),
    projectTitle,
    websiteDescription: get('websiteDescription', 'A small academic project demonstrating web technologies.'),
    footerText: get('footerText', defaultFooter),
    option1: get('option1', 'Computer Science'),
    option2: get('option2', 'Information Technology'),
    item1: get('item1', 'HTML'),
    item2: get('item2', 'CSS'),
    item3: get('item3', 'JavaScript'),
    preference1: get('preference1', 'Reading'),
    preference2: get('preference2', 'Sports'),
    eventText: get('eventText', 'I am exploring interactive web technologies.'),
    students,
    marks: {
      internal1: students[0].internal,
      external1: students[0].external,
      internal2: students[1]?.internal || '',
      external2: students[1]?.external || '',
    },
    fileText: {
      initial: get('initialContent', 'Initial content for the Web Technologies file exercise.'),
      written: get('writtenContent', 'This text was written with the Node.js file system module.'),
      appended: get('appendedContent', 'Additional content appended during the demonstration.'),
    },
    mongoUri: get('mongoUri', 'mongodb://127.0.0.1:27017'),
    databaseName: slug(get('databaseName') || `webtech_${slug(rollNumber)}`),
    collectionName: slug(get('collectionName', 'students')) || 'students',
    collection2: slug(get('collection2', 'courses')) || 'courses',
    demoPassword: get('demoPassword', 'LabDemo_2026!') || 'LabDemo_2026!',
    generationDate: new Date(),
  };
  return profile;
}

export function makePlaceholderMap(profile, rng, filePath = '') {
  const s = profile.students;
  const imarks = /imarks\.json$/i.test(filePath);
  const emarks = /emarks\.json$/i.test(filePath);
  const common = {
    PLACEHOLDER_TITLE: profile.projectTitle,
    PLACEHOLDER_FOOTER_TEXT: profile.footerText,
    PLACEHOLDER_DESCRIPTION: profile.websiteDescription,
    PLACEHOLDER_TEXT: profile.eventText,
    PLACEHOLDER_EMAIL: profile.email,
    PLACEHOLDER_NAME: profile.fullName,
    PLACEHOLDER_PASSWORD: profile.demoPassword,
    PLACEHOLDER_PHONE: profile.phone,
    PLACEHOLDER_ROLL_NUMBER: profile.rollNumber,
    PLACEHOLDER_OPTION_1: profile.option1,
    PLACEHOLDER_OPTION_2: profile.option2,
    PLACEHOLDER_ITEM: pick([profile.item1, profile.item2, profile.item3], rng),
    PLACEHOLDER_ITEM_1: profile.item1,
    PLACEHOLDER_ITEM_2: profile.item2,
    PLACEHOLDER_ITEM_3: profile.item3,
    PLACEHOLDER_PREFERENCE_1: profile.preference1,
    PLACEHOLDER_PREFERENCE_2: profile.preference2,
    PLACEHOLDER_NAME_1: s[0].name,
    PLACEHOLDER_NAME_2: s[1]?.name || '',
    PLACEHOLDER_NAME_3: s[2]?.name || '',
    PLACEHOLDER_ROLL_NUMBER_1: s[0].roll,
    PLACEHOLDER_ROLL_NUMBER_2: s[1]?.roll || '',
    PLACEHOLDER_ROLL_NUMBER_3: s[2]?.roll || '',
    PLACEHOLDER_SUBJECT_1: s[0].subject || '',
    PLACEHOLDER_SUBJECT_2: s[1]?.subject || '',
    PLACEHOLDER_SUBJECT_3: s[2]?.subject || '',
    PLACEHOLDER_MARKS_1: imarks ? profile.marks.internal1 : (emarks ? profile.marks.external1 : profile.marks.internal1),
    PLACEHOLDER_MARKS_2: imarks ? profile.marks.internal2 : (emarks ? profile.marks.external2 : profile.marks.internal2),
    PLACEHOLDER_INITIAL_CONTENT: profile.fileText.initial,
    PLACEHOLDER_WRITTEN_CONTENT: profile.fileText.written,
    PLACEHOLDER_APPENDED_CONTENT: profile.fileText.appended,
    PLACEHOLDER_MONGODB_URI: profile.mongoUri,
    PLACEHOLDER_DATABASE_NAME: profile.databaseName,
    PLACEHOLDER_COLLECTION_NAME: profile.collectionName,
    PLACEHOLDER_COLLECTION_1: profile.collectionName,
    PLACEHOLDER_COLLECTION_2: profile.collection2,
  };
  return Object.fromEntries(Object.entries(common).map(([key, value]) => [key, safeInline(value)]));
}

// The data files and the MVC model are rebuilt from the students the user
// entered, so unentered rows never appear in the source or the screenshots.
function buildStudentsJson(profile) {
  return JSON.stringify(profile.students.map((student, index) => ({
    id: index + 1,
    name: student.name,
    rollNumber: student.roll,
  })), null, 2);
}

function buildMarksJson(profile, kind) {
  return JSON.stringify(profile.students.map((student, index) => ({
    id: index + 1,
    rollNumber: student.roll,
    marks: kind === 'external' ? student.external : student.internal,
  })), null, 2);
}

function buildRecordsBlock(profile) {
  const entries = profile.students.map((student, index) =>
    `  { id: ${index + 1}, name: ${JSON.stringify(student.name)}, rollNumber: ${JSON.stringify(student.roll)}, subject: ${JSON.stringify(student.subject || '')} }`);
  return `const records = [\n${entries.join(',\n')}\n];`;
}

export function personalizeFile(file, profile, rng, greetings) {
  let content = file.content;
  const replacements = makePlaceholderMap(profile, rng, file.path);
  if (file._programNumber === 8 && (file.path === 'public/index.html' || file.path === 'README.md')) {
    replacements.PLACEHOLDER_NAME = encodeURIComponent(profile.fullName);
    replacements.PLACEHOLDER_PASSWORD = encodeURIComponent(profile.demoPassword);
  }
  const escapedReplacements = Object.fromEntries(Object.entries(replacements).map(([token, value]) => {
    let escaped = value;
    if (file.extension === '.html' || file.extension === '.svg') escaped = escapeHtml(value);
    else if (file.extension === '.json') escaped = escapeJson(value);
    else if (['.js', '.jsx', '.ejs'].includes(file.extension)) escaped = escapeJs(value);
    return [token, escaped];
  }));
  // Replace whole placeholder tokens in one pass. This avoids partial matches such as
  // PLACEHOLDER_NAME inside PLACEHOLDER_NAME_1.
  content = content.replace(/PLACEHOLDER_[A-Z0-9_]+/g, (token) => escapedReplacements[token] ?? token);

  // The fourth exercise includes a live greeting. Keep its time-based behaviour,
  // but change the wording selected for this particular record generation.
  if (file.path === 'index.html' && greetings && file.content.includes('Math.random()')) {
    const messageSwaps = [
      ['"Good morning"', JSON.stringify(greetings.morning)],
      ['"Good afternoon"', JSON.stringify(greetings.afternoon)],
      ['"Good evening"', JSON.stringify(greetings.evening)],
      ['"Current date and time: "', JSON.stringify(pick(['Date and time: ', 'Current date/time: ', 'Today: '], rng))],
      ['"Lucky random number: "', JSON.stringify(pick(['Lucky number: ', 'Random pick: ', 'Your number is: '], rng))],
    ];
    // Scope to the dynamic-page exercise only (the caller tags the program number).
    if (file._programNumber === 4) {
      for (const [from, to] of messageSwaps) content = content.split(from).join(to);
    }
  }
  if (file._programNumber === 11 && file.path.endsWith('App.js')) {
    const swaps = [
      ['"Enter a value before adding."', JSON.stringify(pick(['Type an item before adding it.', 'Please enter a value first.', 'Add some text to continue.'], rng))],
      ['"Item added."', JSON.stringify(pick(['Your item was added.', 'Added to the list.', 'The list has been updated.'], rng))],
    ];
    for (const [from, to] of swaps) content = content.split(from).join(to);
  }

  // Give every generation different human-readable text inside the source files
  // while keeping code, tags, keys and structure intact.
  if (file.extension === '.html') content = varyMarkupText(content, rng);
  else if (file.extension === '.md') content = varyQuotedStrings(content, rng).split('\n').map((line) => (line.trim().startsWith('```') || /^\s{4,}/.test(line) ? line : (hasHumanText(line) ? varyText(line, rng) : line))).join('\n');
  else if (['.js', '.jsx', '.ejs'].includes(file.extension)) content = varyQuotedStrings(content, rng);

  // Reflect the gender entered in the form on the registration form's radio buttons.
  if (file._programNumber === 3 && file.path === 'index.html') {
    const gender = String(profile.gender || '').toLowerCase();
    if (gender === 'male' || gender === 'female') {
      content = content.replace(
        new RegExp(`(<input[^>]*name=["']gender["'][^>]*value=["']${gender}["'][^>]*)>`, 'i'),
        '$1 checked>',
      );
    }
  }

  // Rebuild the student data sources from the entered students only.
  // Done last so no wording variation can touch a student's name.
  if (file._programNumber === 9 && file.path === 'index.js') {
    content = content.replace(/const records = \[[\s\S]*?\];/, () => buildRecordsBlock(profile));
  } else if (/students\.json$/i.test(file.path)) {
    content = buildStudentsJson(profile);
  } else if (/imarks\.json$/i.test(file.path)) {
    content = buildMarksJson(profile, 'internal');
  } else if (/emarks\.json$/i.test(file.path)) {
    content = buildMarksJson(profile, 'external');
  }

  return content;
}
