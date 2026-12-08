import { createRng } from './variation.js';
import { renderProgramImages } from './render-output.js';

const EMU_PER_INCH = 914400;
const MAX_IMAGE_WIDTH = 6.3 * EMU_PER_INCH;
const MAX_IMAGE_HEIGHT = 7.2 * EMU_PER_INCH;

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function run(text, {
  size = 22, font = 'Calibri', color = '000000', bold = false, italic = false, underline = false,
} = {}) {
  const props = [
    `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}"/>`,
    `<w:color w:val="${color}"/>`,
    `<w:sz w:val="${size}"/>`,
    `<w:szCs w:val="${size}"/>`,
  ];
  if (bold) props.push('<w:b/>');
  if (italic) props.push('<w:i/>');
  if (underline) props.push('<w:u w:val="single"/>');
  return `<w:r><w:rPr>${props.join('')}</w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
}

function paragraph(text, {
  size = 22, font = 'Calibri', color = '000000', bold = false, italic = false, underline = false,
  align = 'left', before = 0, after = 120, line = null, lineRule = 'auto', left = 0,
  keepNext = false, pageBreakBefore = false,
} = {}) {
  const pPr = [`<w:jc w:val="${align}"/>`];
  if (line != null) pPr.unshift(`<w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="${lineRule}"/>`);
  else pPr.unshift(`<w:spacing w:before="${before}" w:after="${after}"/>`);
  if (left) pPr.push(`<w:ind w:left="${left}"/>`);
  if (keepNext) pPr.push('<w:keepNext/>');
  if (pageBreakBefore) pPr.push('<w:pageBreakBefore/>');
  return `<w:p><w:pPr>${pPr.join('')}</w:pPr>${run(text, { size, font, color, bold, italic, underline })}</w:p>`;
}

function sectionLabel(text) {
  return paragraph(text, { size: 22, bold: true, underline: true, before: 200, after: 120, line: 253, lineRule: 'exact', keepNext: true });
}

function bodyText(text) {
  return paragraph(text, { size: 22, before: 0, after: 160, line: 253, lineRule: 'exact' });
}

function listItem(text, indent = 227) {
  return paragraph(text, { size: 22, before: 30, after: 30, line: 253, lineRule: 'exact', left: indent });
}

function codeLine(value) {
  return paragraph(value || ' ', { size: 20, font: 'Cambria', before: 0, after: 0, line: 253, lineRule: 'exact', left: 130 });
}

function fileName(text) {
  return paragraph(text, { size: 22, bold: true, underline: true, before: 200, after: 100, line: 253, lineRule: 'exact', keepNext: true });
}

function programHeading(number, first) {
  return paragraph(`PROGRAM - ${number}`, {
    size: 32, bold: true, underline: true, align: 'center', before: first ? 0 : 200, after: 160,
    line: 320, lineRule: 'exact', pageBreakBefore: !first,
  });
}

function imageXml(relId, name, cx, cy, index) {
  return `<w:p><w:pPr><w:spacing w:before="120" w:after="120"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${index}" name="${escapeXml(name)}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${index}" name="${escapeXml(name)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

function addImage(image, state) {
  const imageIndex = state.images.length + 1;
  const mediaName = `image${imageIndex}.png`;
  const relId = `rIdImage${imageIndex}`;
  state.zip.file(`word/media/${mediaName}`, image.bytes);
  state.images.push({ relId, mediaName });
  const ratio = Math.min(
    MAX_IMAGE_WIDTH / (image.width * EMU_PER_INCH / 96),
    MAX_IMAGE_HEIGHT / (image.height * EMU_PER_INCH / 96),
    1,
  );
  const cx = Math.round(image.width * EMU_PER_INCH / 96 * ratio);
  const cy = Math.round(image.height * EMU_PER_INCH / 96 * ratio);
  return imageXml(relId, mediaName, cx, cy, imageIndex);
}

function programBody(program, imageXmls) {
  const out = [];
  out.push(sectionLabel('Program Statement:'));
  out.push(bodyText(program.variedStatement));
  out.push(sectionLabel('Aim:'));
  out.push(bodyText(program.variedAim));
  out.push(sectionLabel('Description:'));
  out.push(bodyText(program.variedDescription));

  if (program.variedInstructions?.length) {
    out.push(sectionLabel('Instructions to be followed for implementation of the program:'));
    program.variedInstructions.forEach((item) => out.push(listItem(item)));
  }
  if (program.variedTags?.length) {
    out.push(sectionLabel('HTML Tags to be used:'));
    program.variedTags.forEach((item, index) => out.push(listItem(`${index + 1}. ${item.replace(/^\d+[.)]\s*/, '')}`)));
  }
  if (program.variedSteps?.length) {
    out.push(sectionLabel('Steps to be followed:'));
    program.variedSteps.forEach((item) => out.push(listItem(item)));
  }

  out.push(sectionLabel('Program:'));
  const codeFiles = program.personalizedFiles.filter((file) => file.extension !== '.md');
  for (const file of codeFiles) {
    out.push(fileName(file.path));
    file.content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').forEach((textLine) => out.push(codeLine(textLine)));
  }

  if (imageXmls.length) {
    out.push(sectionLabel('Output Images:'));
    out.push(...imageXmls);
  }
  return out.join('');
}

function stylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
    <w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:color w:val="000000"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="253" w:lineRule="exact"/></w:pPr></w:pPrDefault></w:docDefaults>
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
  const { profile, programs } = generation;
  let body = '';

  for (let index = 0; index < programs.length; index += 1) {
    const program = programs[index];
    body += programHeading(program.number, index === 0);
    const imageXmls = [];
    const imageRng = createRng(((generation.seed ^ (program.number * 2654435761)) >>> 0) || 1);
    try {
      const images = await renderProgramImages(program, profile, imageRng, generation);
      for (const image of images) imageXmls.push(addImage(image, state));
    } catch (error) {
      console.error(`Screenshot rendering failed for program ${program.number}`, error);
    }
    body += programBody(program, imageXmls);
  }

  const sectPr = `<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:right="240" w:bottom="480" w:left="1587" w:header="120" w:footer="120" w:gutter="0"/></w:sectPr>`;
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}${sectPr}</w:body></w:document>`;

  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`);
  zip.folder('_rels').file('.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`);
  zip.folder('word').file('document.xml', documentXml);
  zip.folder('word').file('styles.xml', stylesXml());
  zip.folder('word').folder('_rels').file('document.xml.rels', relationshipsXml(state.images));
  zip.folder('docProps').file('core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escapeXml(`Web Technologies Laboratory Record - ${profile.fullName}`)}</dc:title><dc:creator>Record Lab</dc:creator><dc:subject>${escapeXml(profile.subject)}</dc:subject><dc:description>Web Technologies laboratory record with generated program outputs.</dc:description></cp:coreProperties>`);
  zip.folder('docProps').file('app.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Record Lab</Application><Pages>1</Pages><Words>0</Words><Company>${escapeXml(profile.college)}</Company></Properties>`);

  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}
