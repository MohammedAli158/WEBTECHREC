import { BANKS } from './variation.js';

const W = 1800;
const PAD = 120;
const CONTENT_W = W - PAD * 2;
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = 'Arial, Helvetica, sans-serif';
const MONO = "Consolas, 'Courier New', monospace";

const THEMES = [
  { band: '#1d3557', accent: '#457b9d', soft: '#e8f1f8' },
  { band: '#243b55', accent: '#4f8cff', soft: '#eaf1ff' },
  { band: '#0f5132', accent: '#198754', soft: '#e7f5ee' },
  { band: '#5b2a86', accent: '#7b3fb0', soft: '#f1e9fb' },
  { band: '#7a3b00', accent: '#c46a13', soft: '#fbeee0' },
  { band: '#0b3d5c', accent: '#0e7c9e', soft: '#e5f4f8' },
  { band: '#6a1b2e', accent: '#b23a55', soft: '#fbe9ee' },
];

function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function charFactor(family) {
  if (family === MONO) return 0.6;
  if (family === SERIF) return 0.49;
  return 0.53;
}

function wrapLines(value, maxWidth, size, family) {
  const maxChars = Math.max(8, Math.floor(maxWidth / (size * charFactor(family))));
  const words = String(value ?? '').replace(/\s+/g, ' ').trim().split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

function newCtx() {
  return { y: 0, parts: [], bg: '#ffffff' };
}

function rect(ctx, x, y, w, h, { fill = '#ffffff', stroke = 'none', sw = 0, rx = 0 } = {}) {
  ctx.parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`);
}

function line(ctx, x1, y1, x2, y2, { stroke = '#cbd5e1', sw = 2 } = {}) {
  ctx.parts.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${sw}"/>`);
}

function text(ctx, x, y, value, { size = 30, fill = '#000000', weight = 'normal', family = SERIF, anchor = 'start', italic = false } = {}) {
  ctx.parts.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ''}>${esc(value)}</text>`);
}

function blockBand(ctx, block, theme) {
  const titleLines = wrapLines(block.title, CONTENT_W - 120, 56, SERIF);
  const subtitleLines = block.subtitle ? wrapLines(block.subtitle, CONTENT_W - 120, 28, SANS) : [];
  const height = 70 + titleLines.length * 68 + (subtitleLines.length ? 20 + subtitleLines.length * 40 : 0);
  let ty = ctx.y + 88;
  for (const lineText of titleLines) {
    text(ctx, W / 2, ty, lineText, { size: 56, weight: 'bold', fill: '#000000', anchor: 'middle' });
    ty += 68;
  }
  for (const lineText of subtitleLines) {
    ty += 28;
    text(ctx, W / 2, ty, lineText, { size: 28, fill: '#000000', family: SANS, anchor: 'middle' });
    ty += 12;
  }
  line(ctx, 0, ctx.y + height, W, ctx.y + height, { stroke: '#000000', sw: 2 });
  ctx.y += height;
}

function blockNav(ctx, block, theme) {
  const height = 76;
  let x = PAD;
  for (const label of block.links) {
    text(ctx, x, ctx.y + 48, label, { size: 30, fill: '#000000', family: SANS });
    x += Math.max(150, label.length * 20 + 80);
  }
  line(ctx, 0, ctx.y + height, W, ctx.y + height, { stroke: '#000000', sw: 2 });
  ctx.y += height + 30;
}

function blockHeading(ctx, block) {
  const size = block.level === 1 ? 56 : block.level === 3 ? 36 : 44;
  const lines = wrapLines(block.text, CONTENT_W, size, SERIF);
  ctx.y += 16;
  for (const lineText of lines) {
    text(ctx, PAD, ctx.y + size, lineText, { size, weight: 'bold', fill: '#000000' });
    ctx.y += Math.round(size * 1.35);
  }
  ctx.y += 10;
}

function blockParagraph(ctx, block) {
  const size = block.size || 30;
  const lines = wrapLines(block.text, CONTENT_W, size, SERIF);
  for (const lineText of lines) {
    text(ctx, PAD, ctx.y + size, lineText, { size, fill: '#000000' });
    ctx.y += Math.round(size * 1.55);
  }
  ctx.y += 14;
}

function blockBullets(ctx, block) {
  const size = block.size || 30;
  for (const item of block.items) {
    const lines = wrapLines(item, CONTENT_W - 46, size, SERIF);
    lines.forEach((lineText, index) => {
      if (index === 0) text(ctx, PAD + 6, ctx.y + size, '\u2022', { size, fill: '#000000' });
      text(ctx, PAD + 42, ctx.y + size, lineText, { size, fill: '#000000' });
      ctx.y += Math.round(size * 1.5);
    });
    ctx.y += 8;
  }
  ctx.y += 6;
}

function blockField(ctx, block, theme) {
  const size = 28;
  const label = block.label || '';
  const input = block.input || 'text';
  const boxX = PAD + 360;
  const boxW = Math.min(CONTENT_W - 360, 760);
  if (input === 'radio' || input === 'checkbox') {
    text(ctx, PAD, ctx.y + size, label, { size, fill: '#000000' });
    let x = PAD + 360;
    for (const option of block.options || []) {
      const selected = option === block.value;
      if (input === 'radio') {
        ctx.parts.push(`<circle cx="${x + 14}" cy="${ctx.y + size - 9}" r="12" fill="#ffffff" stroke="${selected ? '#000000' : '#6b7280'}" stroke-width="2.5"/>`);
        if (selected) ctx.parts.push(`<circle cx="${x + 14}" cy="${ctx.y + size - 9}" r="6" fill="#000000"/>`);
      } else {
        rect(ctx, x, ctx.y + size - 22, 22, 22, { fill: selected ? '#000000' : '#ffffff', stroke: selected ? '#000000' : '#6b7280', sw: 2.5, rx: 4 });
        if (selected) text(ctx, x + 4, ctx.y + size - 5, '\u2713', { size: 22, fill: '#ffffff', family: SANS });
      }
      text(ctx, x + 34, ctx.y + size, option, { size, fill: '#000000' });
      x += 34 + option.length * 15 + 60;
    }
    ctx.y += Math.round(size * 2);
    return;
  }
  text(ctx, PAD, ctx.y + size, label, { size, fill: '#000000' });
  const boxH = input === 'textarea' ? 150 : 56;
  rect(ctx, boxX, ctx.y, boxW, boxH, { fill: '#ffffff', stroke: '#9ca3af', sw: 2, rx: 6 });
  if (block.value) {
    const shown = input === 'password' ? '\u2022'.repeat(String(block.value).length) : block.value;
    const valueLines = wrapLines(shown, boxW - 30, size, SANS).slice(0, input === 'textarea' ? 4 : 1);
    valueLines.forEach((lineText, index) => text(ctx, boxX + 16, ctx.y + size + 9 + index * 36, lineText, { size, fill: '#000000', family: SANS }));
  }
  if (input === 'select') {
    ctx.parts.push(`<path d="M ${boxX + boxW - 34} ${ctx.y + 24} l 12 12 l 12 -12" fill="none" stroke="#4b5563" stroke-width="3"/>`);
  }
  ctx.y += boxH + 24;
}

function blockButtons(ctx, block, theme) {
  let x = PAD;
  for (const label of block.labels) {
    const w = Math.max(150, label.length * 16 + 60);
    rect(ctx, x, ctx.y, w, 58, { fill: '#ffffff', stroke: '#000000', sw: 2, rx: 8 });
    text(ctx, x + w / 2, ctx.y + 38, label, { size: 28, fill: '#000000', family: SANS, anchor: 'middle' });
    x += w + 24;
  }
  ctx.y += 58 + 26;
}

function blockImage(ctx, block, theme) {
  if (block.campus?.src) {
    const maxWidth = Math.min(CONTENT_W, 960);
    const ratio = block.campus.height && block.campus.width ? block.campus.height / block.campus.width : 0.655;
    const width = maxWidth;
    const height = Math.round(width * ratio);
    const x = PAD + (CONTENT_W - width) / 2;
    ctx.parts.push(`<image x="${x.toFixed(1)}" y="${ctx.y.toFixed(1)}" width="${width.toFixed(1)}" height="${height.toFixed(1)}" preserveAspectRatio="xMidYMid meet" href="${block.campus.src}"/>`);
    ctx.y += height + 30;
    return;
  }
  const height = block.height || 320;
  const width = Math.min(CONTENT_W, 1160);
  const x = PAD + (CONTENT_W - width) / 2;
  rect(ctx, x, ctx.y, width, height, { fill: '#ffffff', stroke: '#000000', sw: 2, rx: 8 });
  ctx.y += height + 30;
}

function blockTable(ctx, block, theme) {
  const headers = block.headers || [];
  const rows = block.rows || [];
  const cols = Math.max(headers.length, 1);
  const colW = CONTENT_W / cols;
  const rowH = 54;
  headers.forEach((header, index) => {
    text(ctx, PAD + index * colW + 16, ctx.y + 37, header, { size: 28, fill: '#000000', family: SANS, weight: 'bold' });
  });
  let y = ctx.y + rowH;
  rows.forEach((row) => {
    for (let index = 0; index < cols; index += 1) {
      const value = String(row[index] ?? '');
      text(ctx, PAD + index * colW + 16, y + 37, value, { size: 26, fill: '#000000', family: SANS });
    }
    y += rowH;
  });
  for (let index = 0; index <= rows.length + 1; index += 1) line(ctx, PAD, ctx.y + index * rowH, PAD + CONTENT_W, ctx.y + index * rowH, { stroke: '#000000', sw: 1.5 });
  for (let index = 0; index <= cols; index += 1) line(ctx, PAD + index * colW, ctx.y, PAD + index * colW, y, { stroke: '#000000', sw: 1.5 });
  ctx.y = y + 30;
}

function blockFooter(ctx, block) {
  ctx.y += 26;
  text(ctx, W / 2, ctx.y, block.text, { size: 26, fill: '#000000', family: SERIF, anchor: 'middle' });
  ctx.y += 40;
}

function renderBlocks(ctx, blocks, theme) {
  for (const block of blocks) {
    switch (block.type) {
      case 'spacer': ctx.y += block.height || 20; break;
      case 'band': blockBand(ctx, block, theme); break;
      case 'nav': blockNav(ctx, block, theme); break;
      case 'heading': blockHeading(ctx, block); break;
      case 'paragraph': blockParagraph(ctx, block); break;
      case 'bullets': blockBullets(ctx, block); break;
      case 'field': blockField(ctx, block, theme); break;
      case 'buttons': blockButtons(ctx, block, theme); break;
      case 'image': blockImage(ctx, block, theme); break;
      case 'table': blockTable(ctx, block, theme); break;
      case 'footer': blockFooter(ctx, block); break;
      default: break;
    }
  }
}

function layoutBrowser(ctx, screen) {
  renderBlocks(ctx, screen.blocks, screen.theme);
  ctx.y += PAD;
}

function layoutTerminal(ctx, screen) {
  const lineHeight = 44;
  const top = 90;
  const wrapped = [];
  for (const item of screen.lines) {
    const value = typeof item === 'string' ? item : item.text;
    const color = typeof item === 'string' ? '#cfcfcf' : (item.color || '#cfcfcf');
    for (const lineText of wrapLines(value, W - 120, 28, MONO)) wrapped.push({ text: lineText, color });
  }
  const height = top + wrapped.length * lineHeight + 90;
  ctx.bg = '#1e1e1e';
  rect(ctx, 0, 0, W, height, { fill: '#1e1e1e' });
  let y = top;
  for (const item of wrapped) {
    text(ctx, 60, y, item.text, { size: 28, fill: item.color, family: MONO });
    y += lineHeight;
  }
  ctx.y = height;
}

export function buildScreenshotSvg(screen) {
  const ctx = newCtx();
  if (screen.kind === 'terminal') layoutTerminal(ctx, screen);
  else layoutBrowser(ctx, screen);
  const height = Math.max(Math.ceil(ctx.y), 420);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}" viewBox="0 0 ${W} ${height}">` +
    `<rect width="${W}" height="${height}" fill="${ctx.bg}"/>${ctx.parts.join('')}</svg>`;
  return { svg, width: W, height };
}

function browser(rng, blocks, theme, path = '') {
  const port = pick(rng, [3000, 5000, 8080, 4173, 8000]);
  const host = pick(rng, ['localhost', '127.0.0.1']);
  return { kind: 'browser', url: `http://${host}:${port}${path}`, blocks, theme };
}

function terminal(lines) {
  return { kind: 'terminal', lines };
}

// Names that can appear in place of "user" inside C:\Users\<name>.
const PROMPT_USERS = [
  'Lenovo', 'Asus', 'HP', 'Dell', 'Acer', 'Samsung', 'Sony', 'MSI', 'Toshiba',
  'Huawei', 'Apple', 'Vaio', 'Avita', 'Walton', 'IdeaPad', 'Student', 'User',
];

const PROMPT_FOLDERS = ['wt', 'wt-output', 'wt-record'];

function windowsPrompt(rng, profile) {
  const formNames = [profile.fullName, profile.firstName, ...(profile.students || []).map((student) => student.name)]
    .filter(Boolean)
    .map((name) => String(name).trim().split(/\s+/)[0])
    .filter(Boolean);
  const user = pick(rng, [...PROMPT_USERS, ...formNames]);
  const folder = pick(rng, PROMPT_FOLDERS);
  return `C:\\Users\\${user}\\${folder}>`;
}

function sampleStudents(profile) {
  // Only students the user entered appear in the output tables.
  return profile.students
    .filter((student) => student.name)
    .map((student) => ({ name: student.name, roll: student.roll, subject: student.subject || profile.subject || '' }));
}

export function buildProgramScreens(program, profile, rng, generation) {
  const theme = pick(rng, THEMES);
  const org = profile.college || profile.projectTitle || 'Our Institute';
  const year = new Date().getFullYear();
  const footer = profile.footerText || org;
  const firstName = profile.firstName || profile.fullName.split(/\s+/)[0] || 'Student';
  const branch = profile.branch || '';
  const port = pick(rng, [3000, 5000, 8080, 4173, 8000]);
  const students = sampleStudents(profile);
  const city = profile.sampleCity || pick(rng, BANKS.cities)[0];
  const state = profile.sampleState || pick(rng, BANKS.cities)[1];
  const menu = ['Home', 'About Us', 'Contact Us'];
  const subtitle = [profile.subject, profile.academicYear].filter(Boolean).join(' \u00B7 ');

  switch (program.number) {
    case 1: {
      return [
        browser(rng, [
          { type: 'band', title: org, subtitle },
          { type: 'nav', links: menu },
          { type: 'heading', text: 'Welcome', level: 2 },
          { type: 'paragraph', text: pick(rng, BANKS.campusParagraphs) },
          { type: 'paragraph', text: pick(rng, BANKS.welcomeParagraphs) },
          { type: 'image', label: 'campus.jpg', height: 340 },
          { type: 'footer', text: footer },
        ], theme, '/index.html'),
        browser(rng, [
          { type: 'band', title: 'About Us', subtitle: org },
          { type: 'nav', links: menu },
          { type: 'heading', text: 'Our Vision', level: 2 },
          { type: 'paragraph', text: pick(rng, BANKS.visionParagraphs) },
          { type: 'heading', text: 'Departments', level: 2 },
          { type: 'paragraph', text: `The institute runs programmes across ${branch} and allied disciplines.` },
          { type: 'image', label: 'campus.jpg', height: 300 },
          { type: 'footer', text: footer },
        ], theme, '/about.html'),
        browser(rng, [
          { type: 'band', title: 'Contact Us', subtitle: org },
          { type: 'nav', links: menu },
          { type: 'heading', text: 'Address', level: 2 },
          { type: 'paragraph', text: `${org}, ${city}, ${state}.` },
          { type: 'heading', text: 'Reach Us', level: 2 },
          { type: 'paragraph', text: `Email: ${profile.email}   \u00B7   Phone: ${profile.phone}` },
          { type: 'footer', text: footer },
        ], theme, '/contact.html'),
      ];
    }
    case 2: {
      const features = [...BANKS.featureLabels].sort(() => rng() - 0.5).slice(0, 4);
      return [browser(rng, [
        { type: 'band', title: org, subtitle: 'Static website using DIV and CSS' },
        { type: 'nav', links: ['Home', 'Features', 'Contact'] },
        { type: 'image', label: 'campus.jpg', height: 300 },
        { type: 'heading', text: 'Welcome', level: 2 },
        { type: 'paragraph', text: pick(rng, BANKS.campusParagraphs) },
        { type: 'paragraph', text: 'This paragraph is styled using internal CSS.' },
        { type: 'paragraph', text: 'This paragraph demonstrates inline CSS.' },
        { type: 'heading', text: 'Features', level: 2 },
        { type: 'bullets', items: features },
        { type: 'footer', text: footer },
      ], theme, '/index.html')];
    }
    case 3: {
      const languages = [...['English', 'Hindi', 'Telugu', 'Urdu', 'Tamil', 'Kannada']].sort(() => rng() - 0.5).slice(0, 3);
      return [browser(rng, [
        { type: 'heading', text: 'Student Registration Form', level: 1 },
        { type: 'field', label: 'Name:', value: profile.fullName, input: 'text' },
        { type: 'field', label: 'Password:', value: profile.demoPassword, input: 'password' },
        { type: 'field', label: 'Gender:', value: profile.gender, input: 'radio', options: ['Male', 'Female'] },
        { type: 'field', label: 'Branch:', value: branch, input: 'select' },
        { type: 'paragraph', text: 'Languages Known:' },
        { type: 'bullets', items: languages, size: 28 },
        { type: 'field', label: 'Hobbies:', input: 'checkbox', value: profile.preference1, options: [profile.preference1, pick(rng, BANKS.hobbies), profile.preference2] },
        { type: 'field', label: 'Address:', value: `${city}, ${state}`, input: 'textarea' },
        { type: 'buttons', labels: ['Register', 'Clear'] },
      ], theme, '/index.html')];
    }
    case 4: {
      const date = generation.displayDate || generation.profile.generationDate;
      const hour = date.getHours();
      const greeting = hour < 12 ? generation.greetings.morning : hour < 17 ? generation.greetings.afternoon : generation.greetings.evening;
      return [browser(rng, [
        { type: 'heading', text: 'Dynamic Web Page', level: 1 },
        { type: 'paragraph', text: `Current date and time: ${date.toLocaleString()}` },
        { type: 'paragraph', text: `${greeting}!` },
        { type: 'paragraph', text: `${generation.randomOutputLabel}: ${generation.luckyNumber}` },
        { type: 'paragraph', text: `Last modified: ${date.toDateString()}` },
      ], theme, '/index.html')];
    }
    case 5: {
      const success = rng() > 0.35;
      return [browser(rng, [
        { type: 'heading', text: 'Registration Form Validation', level: 1 },
        { type: 'field', label: 'Roll number:', value: profile.rollNumber, input: 'text' },
        { type: 'field', label: 'Name:', value: profile.fullName, input: 'text' },
        { type: 'field', label: 'Phone:', value: profile.phone, input: 'text' },
        { type: 'field', label: 'Email:', value: profile.email, input: 'text' },
        { type: 'field', label: 'Password:', value: profile.demoPassword, input: 'password' },
        { type: 'field', label: 'Confirm password:', value: profile.demoPassword, input: 'password' },
        { type: 'buttons', labels: ['Validate', 'Reset'] },
        { type: 'paragraph', text: success ? 'Registration details validated successfully.' : pick(rng, ['Please enter a valid phone number.', 'Password and confirm password do not match.', 'All fields are required.']) },
      ], theme, '/index.html')];
    }
    case 6: {
      return [browser(rng, [
        { type: 'heading', text: 'JavaScript Event Handling and DOM', level: 1 },
        { type: 'paragraph', text: 'Page loaded successfully.' },
        { type: 'field', label: 'Enter text:', value: profile.eventText, input: 'text' },
        { type: 'buttons', labels: ['Submit'] },
        { type: 'paragraph', text: `Submitted value: ${profile.eventText}` },
        { type: 'paragraph', text: 'Move pointer here' },
        { type: 'paragraph', text: 'The click event was handled.' },
      ], theme, '/index.html')];
    }
    case 7: {
      const prompt = windowsPrompt(rng, profile);
      return [
        terminal([
          { text: `${prompt} node index.js`, color: '#d7d7d7' },
          { text: 'File opened' },
          { text: profile.fileText.initial },
          { text: profile.fileText.written },
          { text: 'File renamed' },
          { text: `Server running at http://localhost:${port}`, color: '#8ecdf5' },
          { text: prompt, color: '#d7d7d7' },
        ]),
        browser(rng, [
          { type: 'band', title: org, subtitle: 'Node.js server output' },
          { type: 'heading', text: 'Node.js File System Demo', level: 2 },
          { type: 'paragraph', text: 'The program reads and writes files inside the data directory before starting the server.' },
          { type: 'paragraph', text: `Sync read: ${profile.fileText.initial}` },
          { type: 'paragraph', text: `Server running at http://localhost:${port}` },
          { type: 'footer', text: footer },
        ], theme, '/'),
      ];
    }
    case 8: {
      return [browser(rng, [
        { type: 'band', title: 'Express Routing and URL Parameters', subtitle: org },
        { type: 'heading', text: `Welcome, ${firstName}!`, level: 2 },
        { type: 'paragraph', text: 'The name shown above was read from the URL query parameters.' },
        { type: 'field', label: 'Username:', value: profile.fullName, input: 'text' },
        { type: 'field', label: 'Password:', value: profile.demoPassword, input: 'password' },
        { type: 'buttons', labels: ['Sign in', 'Sign up'] },
      ], theme, `/login?name=${encodeURIComponent(firstName)}`)];
    }
    case 9: {
        const rows = students.map((student, index) => [index + 1, student.name, student.roll, student.subject || profile.subject]);
      return [browser(rng, [
        { type: 'band', title: 'MVC Architecture with Express and EJS', subtitle: org },
        { type: 'heading', text: pick(rng, ['Sample Records', 'Student Memo', 'Registered Students']), level: 2 },
        { type: 'table', headers: ['ID', 'Name', 'Roll Number', 'Subject'], rows },
      ], theme, '/memo')];
    }
    case 10: {
      return [browser(rng, [
        { type: 'heading', text: 'Rendering HTML and JSX using React', level: 1 },
        { type: 'heading', text: 'HTML content rendered using dangerouslySetInnerHTML', level: 3 },
        { type: 'paragraph', text: 'This is an HTML string.' },
        { type: 'heading', text: 'JSX Content', level: 3 },
        { type: 'paragraph', text: 'This paragraph is written directly using JSX syntax.' },
        { type: 'bullets', items: [`${pick(rng, BANKS.technologies)} element one`, `${pick(rng, BANKS.technologies)} element two`, `${pick(rng, BANKS.technologies)} element three`] },
      ], theme, '/')];
    }
    case 11: {
      const clicked = Math.floor(rng() * 5) + 1;
      const list = students.map((student) => `${student.name} - ${branch}`);
      return [browser(rng, [
        { type: 'heading', text: `Welcome, ${pick(rng, ['React Learner', firstName, 'Developer'])}!`, level: 1 },
        { type: 'heading', text: 'Event Example', level: 3 },
        { type: 'paragraph', text: `Button clicked ${clicked} times` },
        { type: 'buttons', labels: ['Click Me', 'Reset'] },
        { type: 'heading', text: 'List Example', level: 3 },
        { type: 'bullets', items: list },
        { type: 'heading', text: 'Form Example', level: 3 },
        { type: 'field', label: 'Name:', value: firstName, input: 'text' },
        { type: 'field', label: 'Branch:', value: branch, input: 'select' },
        { type: 'buttons', labels: ['Submit'] },
        { type: 'paragraph', text: `Registered ${firstName} in ${branch}` },
      ], theme, '/')];
    }
    case 12: {
      const rows = students.map((student, index) => [index + 1, student.name, student.roll]);
      return [browser(rng, [
        { type: 'heading', text: 'Single Page Application using REST Service', level: 1 },
        { type: 'field', label: 'Choose resource:', value: pick(rng, ['Students', 'Internal Marks', 'External Marks']), input: 'select' },
        { type: 'paragraph', text: `GET http://localhost:${port}/students` },
        { type: 'table', headers: ['id', 'name', 'rollNumber'], rows },
      ], theme, '/')];
    }
    case 13: {
      const prompt = windowsPrompt(rng, profile);
      return [terminal([
        { text: `${prompt} node index.js`, color: '#d7d7d7' },
        { text: 'Connected to MongoDB' },
        { text: 'Database selected and collections created.' },
        { text: `Collections: ${profile.collectionName}, ${profile.collection2}`, color: '#8ecdf5' },
        { text: 'Documents inserted' },
        { text: `Collections in ${profile.databaseName} database:` },
        { text: `  - ${profile.collectionName}` },
        { text: `  - ${profile.collection2}` },
        { text: prompt, color: '#d7d7d7' },
      ])];
    }
    case 14: {
      const rows = students.map((student, index) => [String(1000 + index + Math.floor(rng() * 900)), student.name, student.roll]);
      return [browser(rng, [
        { type: 'heading', text: 'Retrieve Data from MongoDB', level: 1 },
        { type: 'paragraph', text: `GET http://localhost:${port}/retrieve` },
        { type: 'table', headers: ['_id', 'name', 'rollNumber'], rows },
      ], theme, '/')];
    }
    case 15: {
      const rows = students.map((student) => [student.name, pick(rng, ['Project report', 'Assignment notes', 'Lab record', 'Reference material']), 'Edit / Delete']);
      return [browser(rng, [
        { type: 'heading', text: 'MongoDB CRUD Operations with React', level: 1 },
        { type: 'field', label: 'Title:', value: pick(rng, ['Lab Record', 'Lab Submission', 'Semester Project']), input: 'text' },
        { type: 'field', label: 'Description:', value: pick(rng, ['A short note stored using the REST service.', 'Content saved to MongoDB through the API.', 'Sample description for the CRUD example.']), input: 'textarea' },
        { type: 'buttons', labels: ['Add Record'] },
        { type: 'table', headers: ['Title', 'Description', 'Actions'], rows },
      ], theme, '/')];
    }
    default:
      return [browser(rng, [
        { type: 'heading', text: program.title, level: 1 },
        { type: 'paragraph', text: program.variedDescription || program.description || '' },
      ], theme, '/')];
  }
}

async function rasterizeSvg(svg, width, height) {
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('Could not render the output screenshot.'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    const png = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    return { blob: png, width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

let campusImagePromise = null;

function loadCampusImage() {
  if (!campusImagePromise) {
    campusImagePromise = (async () => {
      try {
        const response = await fetch(new URL('../data/images/campus.jpg', import.meta.url));
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        const src = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
        const size = await new Promise((resolve) => {
          const image = new Image();
          image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
          image.onerror = () => resolve({ width: 600, height: 393 });
          image.src = src;
        });
        return { src, width: size.width, height: size.height };
      } catch (error) {
        console.error('Could not load the campus image.', error);
        return null;
      }
    })();
  }
  return campusImagePromise;
}

export async function renderProgramImages(program, profile, rng, generation) {
  const campus = await loadCampusImage();
  const screens = buildProgramScreens(program, profile, rng, generation);
  if (campus) {
    for (const screen of screens) {
      if (!Array.isArray(screen.blocks)) continue;
      for (const block of screen.blocks) {
        if (block.type === 'image' && block.label === 'campus.jpg') block.campus = campus;
      }
    }
  }
  const images = [];
  for (const screen of screens) {
    const { svg, width, height } = buildScreenshotSvg(screen);
    const raster = await rasterizeSvg(svg, width, height);
    images.push({ ...raster, bytes: new Uint8Array(await raster.blob.arrayBuffer()) });
  }
  return images;
}
