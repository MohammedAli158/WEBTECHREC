const XML = 'http://www.w3.org/XML/1998/namespace';
const EMU_PER_INCH = 914400;
const MAX_IMAGE_WIDTH = 5.7 * EMU_PER_INCH;
const MAX_IMAGE_HEIGHT = 4.1 * EMU_PER_INCH;

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function run(text, { size = 22, font = 'Aptos', color = '1B2A3D', bold = false, italic = false } = {}) {
  const props = [
    `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}"/>`,
    `<w:color w:val="${color}"/>`,
    `<w:sz w:val="${size}"/>`,
    `<w:szCs w:val="${size}"/>`,
  ];
  if (bold) props.push('<w:b/>');
  if (italic) props.push('<w:i/>');
  return `<w:r><w:rPr>${props.join('')}</w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
}

function paragraph(text, options = {}) {
  const {
    size = 22, font = 'Aptos', color = '1B2A3D', bold = false, italic = false,
    align = 'left', before = 30, after = 110, line = 300, left = 0,
    fill = null, keepNext = false, pageBreak = false,
  } = options;
  if (pageBreak) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  const pPr = [
    `<w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/>`,
    `<w:jc w:val="${align}"/>`,
  ];
  if (left) pPr.push(`<w:ind w:left="${left}"/>`);
  if (fill) pPr.push(`<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>`);
  if (keepNext) pPr.push('<w:keepNext/>');
  return `<w:p><w:pPr>${pPr.join('')}</w:pPr>${run(text, { size, font, color, bold, italic })}</w:p>`;
}

function bullet(text) {
  return paragraph(`•  ${text}`, { size: 21, color: '26364C', left: 260, before: 15, after: 55, line: 280 });
}

function heading(text, level = 2) {
  if (level === 1) return paragraph(text, { size: 31, bold: true, color: '1B2A3D', before: 220, after: 130, keepNext: true });
  return paragraph(text, { size: 22, bold: true, color: '315BEA', before: 180, after: 65, keepNext: true });
}

function codeLine(line) {
  return paragraph(line || ' ', { size: 16, font: 'Consolas', color: '26364C', before: 0, after: 0, line: 230, left: 130, fill: 'F5F7FB' });
}

function infoTable(profile) {
  const rows = [
    ['Student name', profile.fullName],
    ['Roll number', profile.rollNumber],
    ['Branch / semester', `${profile.branch} / ${profile.semester}`],
    ['College', profile.college],
    ['Subject', `${profile.subject}${profile.subjectCode !== '—' ? ` (${profile.subjectCode})` : ''}`],
    ['Academic year', profile.academicYear],
    ['Faculty', profile.faculty],
    ['Submission date', profile.submissionDate],
  ];
  const border = '<w:top w:val="single" w:sz="5" w:color="DDE4EE"/><w:left w:val="single" w:sz="5" w:color="DDE4EE"/><w:bottom w:val="single" w:sz="5" w:color="DDE4EE"/><w:right w:val="single" w:sz="5" w:color="DDE4EE"/><w:insideH w:val="single" w:sz="4" w:color="DDE4EE"/><w:insideV w:val="single" w:sz="4" w:color="DDE4EE"/>';
  const rowXml = rows.map(([label, value]) => `
    <w:tr>
      <w:tc><w:tcPr><w:tcW w:w="2800" w:type="dxa"/><w:shd w:fill="EEF2FF"/></w:tcPr>${paragraph(label, { size: 19, bold: true, color: '315BEA', before: 90, after: 90, line: 250 })}</w:tc>
      <w:tc><w:tcPr><w:tcW w:w="6200" w:type="dxa"/></w:tcPr>${paragraph(value || '—', { size: 19, before: 90, after: 90, line: 250 })}</w:tc>
    </w:tr>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="9000" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>${border}</w:tblBorders><w:tblCellMar><w:top w:w="100" w:type="dxa"/><w:left w:w="130" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:right w:w="130" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="2800"/><w:gridCol w:w="6200"/></w:tblGrid>${rowXml}</w:tbl>`;
}

function imageXml(relId, name, cx, cy, index) {
  return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="100" w:after="150"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${index}" name="${escapeXml(name)}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${index}" name="${escapeXml(name)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

async function addImage(imageInfo, state) {
  const response = await fetch(imageInfo.src);
  if (!response.ok) return '';
  const bytes = new Uint8Array(await response.arrayBuffer());
  const imageIndex = state.images.length + 1;
  const mediaName = `image${imageIndex}.jpg`;
  const relId = `rIdImage${imageIndex}`;
  state.zip.file(`word/media/${mediaName}`, bytes);
  state.images.push({ relId, mediaName });
  const ratio = Math.min(MAX_IMAGE_WIDTH / (imageInfo.width * EMU_PER_INCH / 96), MAX_IMAGE_HEIGHT / (imageInfo.height * EMU_PER_INCH / 96), 1);
  const cx = Math.round(imageInfo.width * EMU_PER_INCH / 96 * ratio);
  const cy = Math.round(imageInfo.height * EMU_PER_INCH / 96 * ratio);
  return imageXml(relId, mediaName, cx, cy, imageIndex);
}

function sectionContent(program, generation, imageXmls) {
  const out = [];
  out.push(paragraph(`PROGRAM ${String(program.number).padStart(2, '0')}`, { size: 31, bold: true, color: '315BEA', before: 80, after: 35, keepNext: true }));
  out.push(paragraph(program.title, { size: 26, bold: true, color: '1B2A3D', before: 0, after: 150, keepNext: true }));
  out.push(heading(program.variationLabels.statement));
  out.push(paragraph(program.variedStatement));
  out.push(heading(program.variationLabels.aim));
  out.push(paragraph(program.variedAim));
  out.push(heading(program.variationLabels.description));
  out.push(paragraph(program.variedDescription));

  const addList = (label, values) => {
    if (!values?.length) return;
    out.push(heading(label));
    values.forEach((value) => out.push(bullet(value)));
  };
  addList(program.variationLabels.instructions, program.variedInstructions);
  addList(program.variationLabels.tags, program.variedTags);
  addList(program.variationLabels.steps, program.variedSteps);

  if (program.number === 4) {
    out.push(heading(program.variationLabels.output));
    out.push(paragraph(`${generation.randomOutputLabel}: ${generation.luckyNumber}. A greeting wording for this copy includes “${generation.greetings.generic}”. The JavaScript source still calculates a time-based greeting and a fresh number whenever it is executed.`, { color: '627188' }));
  }

  out.push(heading(program.variationLabels.source));
  const codeFiles = program.personalizedFiles.filter((file) => file.extension !== '.md');
  for (const file of codeFiles) {
    out.push(paragraph(file.path, { size: 18, font: 'Consolas', bold: true, color: '315BEA', before: 120, after: 35, keepNext: true }));
    file.content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').forEach((line) => out.push(codeLine(line)));
    out.push(paragraph('', { after: 70 }));
  }

  if (imageXmls.length) {
    out.push(heading(program.variationLabels.output));
    out.push(...imageXmls);
  }
  out.push(heading(program.variationLabels.observation));
  out.push(paragraph(program.observation));
  out.push(heading(program.variationLabels.conclusion));
  out.push(paragraph(program.conclusion));
  return out.join('');
}

function stylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
    <w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:color w:val="1B2A3D"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
    <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
  </w:styles>`;
}

function relationshipsXml(images) {
  const imageRels = images.map((image) => `<Relationship Id="${image.relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${image.mediaName}"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${imageRels}<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
}

export async function makeWordDocument(generation) {
  const JSZip = globalThis.JSZip;
  if (!JSZip) throw new Error('The local ZIP library did not load. Refresh the page and try again.');
  const zip = new JSZip();
  const state = { zip, images: [] };
  const { profile, programs, luckyNumber, randomOutputLabel, generationId, greetings } = generation;
  let body = '';

  body += paragraph('WEB TECHNOLOGIES', { size: 42, bold: true, color: '1B2A3D', align: 'center', before: 1500, after: 100 });
  body += paragraph('LABORATORY RECORD', { size: 31, bold: true, color: '315BEA', align: 'center', before: 0, after: 170 });
  body += paragraph(profile.subject, { size: 23, color: '627188', align: 'center', after: 110 });
  body += paragraph(profile.college, { size: 23, bold: true, color: '1B2A3D', align: 'center', before: 80, after: 340 });
  body += infoTable(profile);
  body += paragraph('PERSONALIZED COPY', { size: 18, bold: true, color: '315BEA', align: 'center', before: 350, after: 60 });
  body += paragraph(`Generation ID: ${generationId}`, { size: 16, font: 'Consolas', color: '627188', align: 'center', after: 50 });
  body += paragraph('Explanatory wording and generated example values are varied for every new generation.', { size: 17, color: '627188', italic: true, align: 'center', after: 260 });

  body += paragraph('', { pageBreak: true });
  body += heading('Record contents', 1);
  programs.forEach((program) => { body += paragraph(`${String(program.number).padStart(2, '0')}   ${program.title}`, { size: 21, color: '1B2A3D', before: 40, after: 75 }); });

  for (let index = 0; index < programs.length; index += 1) {
    body += paragraph('', { pageBreak: true });
    const program = programs[index];
    const imageXmls = [];
    for (const imageInfo of program.images || []) {
      const xml = await addImage(imageInfo, state);
      if (xml) imageXmls.push(xml);
    }
    body += sectionContent(program, generation, imageXmls);
  }

  body += paragraph('', { pageBreak: true });
  body += heading('Generation details', 1);
  body += paragraph(`Generated for ${profile.fullName} (${profile.rollNumber}) on ${profile.generationDate.toLocaleString()}.`, { color: '627188' });
  body += paragraph(`The sample lucky value included for this generation is ${luckyNumber}. Program 4 also uses Math.random() when its generated source is run, so its value changes again during execution.`, { color: '627188' });
  body += paragraph('This record was assembled in the browser from the supplied lab reference and the placeholder values entered for this generation. Review the code and update local configuration before executing database-connected examples.', { color: '627188' });

  const sectPr = `<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="900" w:bottom="850" w:left="900" w:header="420" w:footer="420" w:gutter="0"/></w:sectPr>`;
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}${sectPr}</w:body></w:document>`;

  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`);
  zip.folder('_rels').file('.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`);
  zip.folder('word').file('document.xml', documentXml);
  zip.folder('word').file('styles.xml', stylesXml());
  zip.folder('word').folder('_rels').file('document.xml.rels', relationshipsXml(state.images));
  zip.folder('docProps').file('core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escapeXml(`Web Technologies Laboratory Record - ${profile.fullName}`)}</dc:title><dc:creator>Record Lab</dc:creator><dc:subject>${escapeXml(profile.subject)}</dc:subject><dc:description>Personalized randomized Web Technologies laboratory record.</dc:description></cp:coreProperties>`);
  zip.folder('docProps').file('app.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Record Lab</Application><Pages>1</Pages><Words>0</Words><Company>${escapeXml(profile.college)}</Company></Properties>`);

  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}
