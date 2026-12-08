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
