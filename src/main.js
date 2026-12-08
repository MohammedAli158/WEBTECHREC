import { createSeed, createRng, makeProgramVariation, randomGreeting, randomOutputLabel, randomizeProfile } from './core/variation.js';
import { collectProfile, personalizeFile } from './core/placeholders.js';
import { makeWordDocument } from './core/generate-docx.js';
import { makeSourceZip } from './core/generate-zip.js';

const catalog = await (await fetch(new URL('./data/catalog.json', import.meta.url))).json();

const form = document.querySelector('#record-form');
const emptyState = document.querySelector('#empty-state');
const previewContent = document.querySelector('#preview-content');
const previewState = document.querySelector('#preview-state');
const downloadArea = document.querySelector('#download-area');
const downloadDocxButton = document.querySelector('#download-docx');
const downloadZipButton = document.querySelector('#download-zip');
const generateButton = form.querySelector('button[type="submit"]');
let currentGeneration = null;
const usedLuckyNumbers = new Set();
const LUCKY_NUMBER_STORAGE_KEY = 'record-lab:last-lucky-number';
function readLastLuckyNumber() {
  try {
    const value = Number(localStorage.getItem(LUCKY_NUMBER_STORAGE_KEY));
    return Number.isInteger(value) && value >= 1 && value <= 100 ? value : null;
  } catch { return null; }
}
let lastLuckyNumber = readLastLuckyNumber();
if (lastLuckyNumber !== null) usedLuckyNumbers.add(lastLuckyNumber);

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Every student row is entered by the user; nothing here is prefilled.
const TOTAL_STUDENTS = 6;
function buildStudentRows() {
  const container = document.querySelector('#student-rows');
  if (!container) return;
  const parts = [];
  for (let index = 2; index <= TOTAL_STUDENTS; index += 1) {
    parts.push(`<p class="subsection-label">Student ${index}</p>`);
    parts.push(
      `<label class="field"><span>Name</span><input name="student${index}Name" maxlength="80" placeholder="Student ${index} full name" /></label>`,
      `<label class="field"><span>Roll number</span><input name="student${index}Roll" maxlength="40" placeholder="Roll number" /></label>`,
      `<label class="field"><span>Subject</span><input name="student${index}Subject" maxlength="80" placeholder="Subject" /></label>`,
      `<label class="field"><span>Internal marks</span><input name="student${index}Internal" type="number" min="0" max="100" placeholder="0 – 100" /></label>`,
      `<label class="field"><span>External marks</span><input name="student${index}External" type="number" min="0" max="100" placeholder="0 – 100" /></label>`,
    );
  }
  container.innerHTML = parts.join('');
}
buildStudentRows();

function makeDisplayDate(rng) {
  const today = new Date();
  const oneMonthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
  const windowEnd = new Date(oneMonthAgo.getFullYear(), oneMonthAgo.getMonth(), oneMonthAgo.getDate() + 7);
  const wednesdays = [];
  for (const cursor = new Date(oneMonthAgo); cursor <= windowEnd; cursor.setDate(cursor.getDate() + 1)) {
    if (cursor.getDay() === 3) wednesdays.push(new Date(cursor));
  }
  const base = wednesdays[Math.floor(rng() * wednesdays.length)];
  const hour = 11 + Math.floor(rng() * 2);
  const minute = Math.floor(rng() * 60);
  const second = Math.floor(rng() * 60);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour, minute, second);
}

function makeGeneration(profile) {
  const seed = createSeed();
  const rng = createRng(seed);
  randomizeProfile(profile, rng);
  let luckyNumber = Math.floor(rng() * 100) + 1;
  // Keep generated sample values distinct within this browser session.
  if (usedLuckyNumbers.size >= 100) {
    usedLuckyNumbers.clear();
    if (lastLuckyNumber !== null) usedLuckyNumbers.add(lastLuckyNumber);
  }
  while (usedLuckyNumbers.has(luckyNumber)) luckyNumber = (luckyNumber % 100) + 1;
  usedLuckyNumbers.add(luckyNumber);
  lastLuckyNumber = luckyNumber;
  try { localStorage.setItem(LUCKY_NUMBER_STORAGE_KEY, String(luckyNumber)); } catch { /* storage may be disabled */ }
  const greetings = randomGreeting(rng);
  const randomLabel = randomOutputLabel(rng);
  const programs = catalog.programs.map((program) => {
    const varied = makeProgramVariation(program, rng, profile);
    const personalizedFiles = program.files.map((file) => {
      const fileWithNumber = { ...file, _programNumber: program.number };
      return { ...file, _programNumber: program.number, content: personalizeFile(fileWithNumber, profile, rng, greetings) };
    });
    return { ...varied, personalizedFiles };
  });
  const stamp = new Date();
  const generationId = `WT-${stamp.getFullYear()}${String(stamp.getMonth() + 1).padStart(2, '0')}${String(stamp.getDate()).padStart(2, '0')}-${seed.toString(36).toUpperCase().slice(-6)}`;
  return {
    profile,
    seed,
    luckyNumber,
    greetings,
    randomOutputLabel: randomLabel,
    generationId,
    displayDate: makeDisplayDate(rng),
    programs,
  };
}

function programMarkup(program, generation) {
  const files = program.personalizedFiles.filter((file) => file.extension !== '.md');
  const statement = escapeHtml(program.variedStatement);
  const description = escapeHtml(program.variedDescription);
  const images = program.images?.length ? `${program.images.length} output image${program.images.length > 1 ? 's' : ''}` : 'No screenshot attached';
  const filesMarkup = files.map((file) => `<span class="file-pill">${escapeHtml(file.path)}</span>`).join('');
  const special = program.number === 4
    ? `<p><b>${escapeHtml(generation.randomOutputLabel)}:</b> ${generation.luckyNumber} · Greeting variant: ${escapeHtml(generation.greetings.generic)}</p>`
    : '';
  return `
    <details class="program-preview">
      <summary>
        <span class="program-number">${String(program.number).padStart(2, '0')}</span>
        <span><strong>${escapeHtml(program.title)}</strong><small>${files.length} source files · ${escapeHtml(images)}</small></span>
      </summary>
      <div class="program-preview-body">
        <p><b>${escapeHtml(program.variationLabels.statement)}:</b> ${statement}</p>
        <p><b>${escapeHtml(program.variationLabels.description)}:</b> ${description}</p>
        ${special}
        <div class="file-pill-row">${filesMarkup}</div>
      </div>
    </details>`;
}

function renderPreview(generation) {
  const profile = generation.profile;
  emptyState.hidden = true;
  previewContent.hidden = false;
  downloadArea.hidden = false;
  previewState.classList.add('ready');
  previewState.innerHTML = '<i></i> READY';
  previewContent.innerHTML = `
    <div class="generated-banner">
      <div><span>GENERATION ID</span><strong>${escapeHtml(generation.generationId)}</strong></div>
      <b>${String(generation.luckyNumber).padStart(2, '0')}</b>
    </div>
    <div class="profile-mini">
      <div><small>Student</small><strong>${escapeHtml(profile.fullName)}</strong></div>
      <div><small>Roll number</small><strong>${escapeHtml(profile.rollNumber)}</strong></div>
      <div><small>Branch</small><strong>${escapeHtml(profile.branch)}</strong></div>
      <div><small>Institution</small><strong>${escapeHtml(profile.college)}</strong></div>
    </div>
    <div class="preview-statline"><span>15 PROGRAMS INCLUDED</span><span>NEW WORDING SELECTIONS</span></div>
    <div class="program-list">${generation.programs.map((program) => programMarkup(program, generation)).join('')}</div>
  `;
}

function setBusy(button, busy, label) {
  button.disabled = busy;
  button.dataset.originalText ||= button.textContent;
  if (busy) button.textContent = label;
  else button.textContent = button.dataset.originalText;
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function filenamePart(value) {
  return String(value || 'student').normalize('NFKD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 40) || 'student';
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  setBusy(generateButton, true, 'Generating your record…');
  previewState.classList.remove('ready');
  previewState.innerHTML = '<i></i> GENERATING';
  try {
    const profile = collectProfile(new FormData(form));
    currentGeneration = makeGeneration(profile);
    renderPreview(currentGeneration);
    downloadDocxButton.dataset.originalText = downloadDocxButton.innerHTML;
    downloadZipButton.dataset.originalText = downloadZipButton.innerHTML;
    if (window.matchMedia('(max-width: 980px)').matches) {
      document.querySelector('.preview-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  } catch (error) {
    console.error(error);
    previewState.classList.remove('ready');
    previewState.innerHTML = '<i></i> ERROR';
    alert(`Unable to create the record: ${error.message}`);
  } finally {
    setBusy(generateButton, false, 'Generate record');
  }
});

downloadDocxButton.addEventListener('click', async () => {
  if (!currentGeneration) return;
  setBusy(downloadDocxButton, true, 'Building Word document…');
  try {
    const blob = await makeWordDocument(currentGeneration);
    const name = `Web-Technologies-Record-${filenamePart(currentGeneration.profile.fullName)}-${filenamePart(currentGeneration.profile.rollNumber)}.docx`;
    saveBlob(blob, name);
  } catch (error) {
    console.error(error);
    alert(`The Word document could not be created: ${error.message}`);
  } finally {
    downloadDocxButton.disabled = false;
    downloadDocxButton.innerHTML = '<span class="download-icon">↓</span><span><b>Download Word document</b><small>Editable .docx file</small></span>';
  }
});

downloadZipButton.addEventListener('click', async () => {
  if (!currentGeneration) return;
  setBusy(downloadZipButton, true, 'Packaging source files…');
  try {
    const blob = await makeSourceZip(currentGeneration);
    const name = `Web-Technologies-Programs-${filenamePart(currentGeneration.profile.rollNumber)}.zip`;
    saveBlob(blob, name);
  } catch (error) {
    console.error(error);
    alert(`The source ZIP could not be created: ${error.message}`);
  } finally {
    downloadZipButton.disabled = false;
    downloadZipButton.innerHTML = '<span>Download personalized source ZIP</span><span>↗</span>';
  }
});

// Keep the browser tab title generic; no student's personal data is stored in it.
document.title = 'Record Lab — Web Technologies Record Simulator';
