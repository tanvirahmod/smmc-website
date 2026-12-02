/**
 * Student testimonial builder: the wording, the WhatsApp hand-off and the
 * downloadable PDF.
 *
 * Students fill the form, tweak the generated wording, preview the certificate
 * and either download it or send the details to the college office on WhatsApp.
 */

export const COLLEGE_NAME = 'Sufia Motin Mohila College';
export const COLLEGE_ADDRESS = 'Jatrapasha (3351), Baniachong, Habiganj';
/** Institution identifiers printed on the testimonial letterhead. */
export const COLLEGE_EIIN = '129374';
export const COLLEGE_CODE = '1815';
export const COLLEGE_PHONE = '01716-584863';
export const COLLEGE_EMAIL = 'sufiamotinmohilacollege@gmail.com';
export const COLLEGE_WEBSITE = 'www.sufiamotinmohilacollege.edu.bd';
export const COLLEGE_WHATSAPP = '8801721424533';
export const COLLEGE_WHATSAPP_DISPLAY = '+880 1721-424533';

export type TestimonialProgram = 'Honours' | 'Degree (Pass)' | 'HSC';
export type TestimonialStatus = 'current' | 'completed';

export const TESTIMONIAL_PROGRAMS: TestimonialProgram[] = ['Honours', 'Degree (Pass)', 'HSC'];

/** HSC boards in Bangladesh. */
export const HSC_BOARDS = [
  'Dhaka',
  'Chattogram',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Sylhet',
  'Dinajpur',
  'Mymensingh',
  'Cumilla',
  'Madrasah',
  'Technical',
];

/** HSC groups, shown in the "department" field for HSC students. */
export const HSC_GROUPS = ['Science', 'Humanities', 'Business Studies'];

export const TESTIMONIAL_PURPOSES = [
  'higher studies',
  'employment',
  'a bank account',
  'a passport or visa',
  'general official use',
];

export interface TestimonialFields {
  name: string;
  fatherName: string;
  motherName: string;
  session: string;
  passingYear: string;
  roll: string;
  registration: string;
  department: string;
  /** HSC only. */
  board: string;
  /** CGPA (Honours/Degree) or GPA (HSC); optional. */
  cgpa: string;
  /** Medium of instruction, e.g. "Bengali" or "English"; optional. */
  medium: string;
  /** Reference number printed opposite the date, e.g. SMMC/2026/012. */
  refNo: string;
}

export interface TestimonialData {
  program: TestimonialProgram;
  status: TestimonialStatus;
  purpose: string;
  fields: TestimonialFields;
  /** The certificate paragraph(s); editable by the student. */
  body: string;
}

export const EMPTY_FIELDS: TestimonialFields = {
  name: '',
  fatherName: '',
  motherName: '',
  session: '',
  passingYear: '',
  roll: '',
  registration: '',
  department: '',
  board: '',
  cgpa: '',
  medium: '',
  refNo: '',
};

const blank = (value: string, fallback = '……………………'): string => value.trim() || fallback;

function programLabel(program: TestimonialProgram): string {
  if (program === 'HSC') return 'Higher Secondary Certificate (HSC)';
  if (program === 'Honours') return 'Honours';
  return 'Degree (Pass)';
}

/** Full degree title used in the certificate paragraph. */
export function testimonialDegreeTitle(program: TestimonialProgram, department: string): string {
  if (program === 'HSC') return 'Higher Secondary Certificate (HSC)';
  const d = department.trim();
  if (program === 'Honours') {
    if (d.includes('English')) return 'Bachelor of Arts (Honours) in English';
    if (d.includes('Political Science')) {
      return 'Bachelor of Social Science (Honours) in Political Science';
    }
    if (d.includes('Sociology')) return 'Bachelor of Social Science (Honours) in Sociology';
    return 'Bachelor of Arts (Honours)';
  }
  if (d.includes('BSS')) return 'Bachelor of Social Science (Pass)';
  return 'Bachelor of Arts (Pass)';
}

/** Compact form of the degree title for the details grid. */
export function testimonialShortDegree(program: TestimonialProgram, department: string): string {
  if (program === 'HSC') return 'HSC';
  const d = department.trim();
  if (program === 'Honours') {
    if (d.includes('English')) return 'BA (Honours) in English';
    if (d.includes('Political Science')) return 'BSS (Honours) in Political Science';
    if (d.includes('Sociology')) return 'BSS (Honours) in Sociology';
    return 'BA (Honours)';
  }
  return d.includes('BSS') ? 'BSS (Pass)' : 'BA (Pass)';
}

/**
 * Department headline printed above the college name in the masthead. HSC
 * students belong to a group rather than a department, so they get no line.
 */
export function testimonialDepartmentLine(
  program: TestimonialProgram,
  department: string
): string {
  const d = department.trim();
  if (!d || program === 'HSC') return '';
  if (/^department of/i.test(d)) return d;
  if (/degree \(pass\)/i.test(d)) {
    return /bss/i.test(d) ? 'Department of Social Science' : 'Department of Arts';
  }
  return `Department of ${d}`;
}

/** Values that are emphasised (and kept on one line) wherever they appear. */
export function testimonialHighlights(data: TestimonialData): string[] {
  const f = data.fields;
  // The student's name and her parents' names are emphasised in the paragraph
  // along with the identifying numbers. Longest first so a shorter value can
  // never match part of a longer one.
  return [
    f.name,
    f.fatherName,
    f.motherName,
    f.registration,
    f.roll,
    f.session,
    f.passingYear,
    f.cgpa,
  ]
    .map((value) => value.trim())
    .filter((value) => value.length > 1)
    .filter((value, index, all) => all.indexOf(value) === index)
    .sort((a, b) => b.length - a.length);
}

/**
 * Generates the certificate wording in the standard Bangladeshi college form:
 * identity and affiliation, the programme pursued, conduct and moral character,
 * then the reason the testimonial is issued.
 */
export function buildTestimonialBody(
  program: TestimonialProgram,
  status: TestimonialStatus,
  fields: TestimonialFields,
  purpose: string
): string {
  const name = blank(fields.name);
  const father = fields.fatherName.trim();
  const mother = fields.motherName.trim();
  const parents = father && mother
    ? `daughter of ${father} and ${mother}`
    : father
      ? `daughter of ${father}`
      : mother
        ? `daughter of ${mother}`
        : '';

  const roll = fields.roll.trim();
  const registration = fields.registration.trim();
  const idSentence =
    roll && registration
      ? `Her Roll No. is ${roll} and Registration No. is ${registration}.`
      : roll
        ? `Her Roll No. is ${roll}.`
        : registration
          ? `Her Registration No. is ${registration}.`
          : '';

  const degree = testimonialDegreeTitle(program, fields.department);
  const shortDegree = testimonialShortDegree(program, fields.department);
  const medium = fields.medium.trim();
  const cgpa = fields.cgpa.trim();
  const board = fields.board.trim();

  // The Honours/Degree title already names the discipline; HSC students add a
  // group and a board instead.
  const placementParts: string[] = [];
  if (program === 'HSC' && fields.department.trim()) {
    placementParts.push(`in the ${fields.department.trim()} group`);
  }
  if (program === 'HSC' && board) placementParts.push(`under the ${board} Board`);
  const placement = placementParts.length ? ` ${placementParts.join(' ')}` : '';

  const session = fields.session.trim() || '……………………';
  const year = fields.passingYear.trim() || '……………………';
  // "under the session" reads oddly after "under the Sylhet Board".
  const sessionPhrase = program === 'HSC' ? `in the session ${session}` : `under the session ${session}`;

  // The degree is awarded under the National University (Honours/Degree) or the
  // secondary education board (HSC), so the certificate names that affiliation.
  const affiliation =
    program === 'HSC'
      ? 'a college affiliated with the Board of Intermediate and Secondary Education, Sylhet'
      : 'a college affiliated with the National University, Bangladesh';

  const who = parents ? `${name}, ${parents},` : name;

  if (status === 'current') {
    const study = [
      `She is pursuing the ${degree}${placement} ${sessionPhrase}.`,
      idSentence,
    ]
      .filter(Boolean)
      .join(' ');
    return [
      `This is to certify that ${who} is a regular student of ${COLLEGE_NAME}, ${COLLEGE_ADDRESS}, ${affiliation}.`,
      `${study} She is expected to complete the programme in ${year}.`,
      'During her tenure at this institution she has been well-behaved, disciplined and sincere in her studies. She bears a good moral character, and to the best of my knowledge she has not taken part in any activity subversive of the state or discipline.',
      `This certificate is issued upon her request for ${purpose || 'official use'}, and I wish her every success in life.`,
    ].join('\n\n');
  }

  const result = cgpa
    ? `, securing a ${program === 'HSC' ? 'GPA' : 'CGPA'} of ${cgpa} out of ${program === 'HSC' ? '5.00' : '4.00'}`
    : '';
  const study = [
    `She pursued the ${degree}${placement} ${sessionPhrase}.`,
    idSentence,
    `She passed in ${year}${result}.`,
  ]
    .filter(Boolean)
    .join(' ');
  const mediumSentence = medium ? ` The medium of instruction for the programme was ${medium}.` : '';

  return [
    `This is to certify that ${who} was a regular student of ${COLLEGE_NAME}, ${COLLEGE_ADDRESS}, ${affiliation}.`,
    `${study}${mediumSentence}`,
    'During her tenure at this institution she was well-behaved, disciplined and sincere in her studies. She bears a good moral character, and to the best of my knowledge she did not take part in any activity subversive of the state or discipline.',
    `This testimonial is issued upon her request for ${purpose || 'official use'}, and I wish her every success in life.`,
  ].join('\n\n');
}

/** True when the fields needed for a usable certificate are filled in. */
export function isTestimonialReady(data: TestimonialData): boolean {
  const f = data.fields;
  const core = f.name.trim() && f.roll.trim() && f.session.trim() && f.department.trim();
  return Boolean(core && (data.status === 'current' || f.passingYear.trim()));
}

/** One-line status shown on the certificate. */
export function testimonialStatusLabel(status: TestimonialStatus): string {
  return status === 'current' ? 'Current student' : 'Programme completed';
}

/** Details used by both the on-screen preview and the PDF. */
export function testimonialDetailRows(data: TestimonialData): { label: string; value: string }[] {
  const f = data.fields;
  const isHsc = data.program === 'HSC';
  const rows: { label: string; value: string }[] = [
    { label: 'Roll No.', value: blank(f.roll) },
    { label: 'Registration No.', value: blank(f.registration) },
    { label: 'Session', value: blank(f.session) },
    { label: 'Degree', value: testimonialShortDegree(data.program, f.department) },
  ];
  if (isHsc) rows.push({ label: 'Board', value: blank(f.board) });
  if (f.cgpa.trim()) {
    rows.push({
      label: isHsc ? 'GPA' : 'CGPA',
      value: f.cgpa.trim() + (isHsc ? ' / 5.00' : ' / 4.00'),
    });
  }
  rows.push({
    label: data.status === 'current' ? 'Expected completion' : 'Passing year',
    value: blank(f.passingYear),
  });
  rows.push({ label: 'Status', value: testimonialStatusLabel(data.status) });
  return rows;
}

/**
 * Signed-off text sent to the college office on WhatsApp.
 *
 * When the PDF has been uploaded, `shareUrl` is a short-lived one-time link to
 * it, appended to the message so the office can open the certificate itself.
 */
export function testimonialWhatsAppLink(data: TestimonialData, shareUrl?: string): string {
  const rows = testimonialDetailRows(data).map((r) => `${r.label}: ${r.value}`);
  const text = [
    '*Student Testimonial request*',
    `Programme: ${testimonialDegreeTitle(data.program, data.fields.department)}`,
    `Reference No.: ${data.fields.refNo.trim() || '(to be assigned)'}`,
    `Medium of instruction: ${data.fields.medium.trim() || '—'}`,
    `(Form type: ${programLabel(data.program)})`,
    `Name: ${blank(data.fields.name)}`,
    `Father's name: ${blank(data.fields.fatherName)}`,
    `Mother's name: ${blank(data.fields.motherName)}`,
    ...rows,
    '',
    data.body,
    '',
    ...(shareUrl ? ['Certificate PDF (one-time link, expires in 48 hours):', shareUrl, ''] : []),
    'Sent from the college website.',
  ].join('\n');
  return `https://wa.me/${COLLEGE_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

export function testimonialFileName(data: TestimonialData): string {
  const safe = (v: string): string => v.trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_');
  return `Testimonial_${safe(data.fields.name) || 'Student'}_${safe(data.program.replace(/[()]/g, ''))}.pdf`;
}

// --- PDF --------------------------------------------------------------------

/** Bengali (and other non-ASCII) text must be shaped by the browser. */
const hasNonAscii = (text: string): boolean => /[^\x20-\x7E\u00B7\u2013\u2014\u2018\u2019\u201C\u201D\u2026]/.test(text);

const MM_PER_PX = 25.4 / 96;
const FONT_FAMILY = 'NotoSansBengaliTestimonial';

let fontsReady: Promise<boolean> | null = null;

/** Loads the shipped Bengali font into the page so a canvas can shape it. */
function loadUnicodeFont(): Promise<boolean> {
  if (fontsReady) return fontsReady;
  fontsReady = (async () => {
    try {
      if (typeof document === 'undefined' || typeof FontFace === 'undefined') return false;
      const load = async (url: string, weight: string) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Font ${url} responded ${res.status}`);
        const face = new FontFace(FONT_FAMILY, await res.arrayBuffer(), { weight });
        await face.load();
        document.fonts.add(face);
      };
      await Promise.all([
        load('/fonts/NotoSansBengali-Regular.ttf', '400'),
        load('/fonts/NotoSansBengali-Bold.ttf', '700'),
      ]);
      return true;
    } catch {
      return false;
    }
  })();
  return fontsReady;
}

interface LogoAsset {
  dataUrl: string;
  /** width / height, so the crest can be placed without stretching it. */
  ratio: number;
  /** How jsPDF should read `dataUrl`. */
  format: 'JPEG' | 'PNG';
}

let logoPromise: Promise<LogoAsset | null> | null = null;

/**
 * Decodes an image through an <img> element.
 *
 * `createImageBitmap` is missing from older iOS Safari, where calling it threw
 * and left the certificate with no crest and no watermark at all; an <img> is
 * supported everywhere the certificate can be built.
 */
function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${url}`));
    image.src = url;
  });
}

/** The crest as a data URL, ready for jsPDF. */
function loadLogo(): Promise<LogoAsset | null> {
  if (logoPromise) return logoPromise;
  logoPromise = (async () => {
    try {
      // The crest and the watermark are embedded as JPEG (DCTDecode) rather
      // than raw RGB: every viewer, including the ones inside WhatsApp and
      // mobile file previews, decodes a JPEG image, and the download is a
      // fraction of the size of an uncompressed raster.
      // Cap the crest before embedding it — the full-size file would add
      // hundreds of kilobytes to every download.
      try {
        const image = await loadImageElement('/logo.png');
        const width = image.naturalWidth;
        const height = image.naturalHeight;
        const ratio = width / height;
        const max = 256;
        const scale = Math.min(1, max / Math.max(width, height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Opaque, paper-white background: the certificate is printed on white
          // paper, and an image with no alpha channel renders in every viewer.
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          return { dataUrl: canvas.toDataURL('image/jpeg', 0.92), ratio, format: 'JPEG' };
        }
      } catch {
        /* fall back to the original file */
      }
      const res = await fetch('/logo.png');
      if (!res.ok) return null;
      const bytes = new Uint8Array(await (await res.blob()).arrayBuffer());
      let binary = '';
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
      }
      return { dataUrl: `data:image/png;base64,${btoa(binary)}`, ratio: 1, format: 'PNG' };
    } catch {
      return null;
    }
  })();
  return logoPromise;
}

let watermarkPromise: Promise<string | null> | null = null;

/**
 * A soft, single-colour crest for the page watermark: the ink is tinted college
 * green and faded to a pale tint, so the mark sits behind the wording without
 * veiling it.
 *
 * The paper is white, so the fade is baked into the pixels rather than left to
 * a PDF alpha mask: mobile viewers (WhatsApp, some Android and iOS previews)
 * ignore `/SMask` and `/ca`, which made the crest and the watermark vanish from
 * the certificate when it was opened from the WhatsApp link. An opaque image
 * renders everywhere.
 */
const WATERMARK_OPACITY = 0.13;

function loadWatermark(): Promise<string | null> {
  if (watermarkPromise) return watermarkPromise;
  watermarkPromise = (async () => {
    try {
      if (typeof document === 'undefined') return null;
      const logo = await loadLogo();
      if (!logo) return null;
      const image = await loadImageElement(logo.dataUrl);
      const size = 300;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      // Start from the paper colour so nothing has to be transparent later.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(image, 0, 0, size, size);
      const pixels = ctx.getImageData(0, 0, size, size);
      const data = pixels.data;
      const tint: [number, number, number] = [12, 74, 55];
      for (let i = 0; i < data.length; i += 4) {
        const alpha = data[i + 3] / 255;
        const luma = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        const ink = alpha * Math.pow(1 - luma, 3) * WATERMARK_OPACITY;
        for (let channel = 0; channel < 3; channel += 1) {
          data[i + channel] = Math.round(255 - ink * (255 - tint[channel]));
        }
        data[i + 3] = 255;
      }
      ctx.putImageData(pixels, 0, 0);
      return canvas.toDataURL('image/jpeg', 0.92);
    } catch {
      return null;
    }
  })();
  return watermarkPromise;
}

let measureContext: CanvasRenderingContext2D | null = null;

function canvasWidthMm(text: string, pt: number, bold: boolean): number {
  if (!measureContext) measureContext = document.createElement('canvas').getContext('2d');
  if (!measureContext) return 0;
  const px = (pt * 96) / 72;
  measureContext.font = `${bold ? 700 : 400} ${px}px ${FONT_FAMILY}, sans-serif`;
  return measureContext.measureText(text).width * MM_PER_PX;
}

/** Draws a shaped (non-ASCII) line as a crisp, transparent image. */
function shapedLineImage(text: string, pt: number, bold: boolean, color: string) {
  const scale = 4;
  const px = ((pt * 96) / 72) * scale;
  const probe = document.createElement('canvas').getContext('2d');
  const font = `${bold ? 700 : 400} ${px}px ${FONT_FAMILY}, sans-serif`;
  if (probe) probe.font = font;
  const textPx = probe ? probe.measureText(text).width : text.length * px * 0.55;
  const width = Math.ceil(textPx) + Math.ceil(8 * scale);
  const height = Math.ceil(px * 1.6);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, 4 * scale, px * 1.12);
  const baselinePx = px * 1.12;
  return {
    dataUrl: canvas.toDataURL('image/png'),
    widthMm: (width / scale) * MM_PER_PX,
    heightMm: (height / scale) * MM_PER_PX,
    baselineMm: (baselinePx / scale) * MM_PER_PX,
  };
}

/**
 * Builds the certificate as a PDF. Text stays vector unless it needs complex
 * shaping, in which case only that line is placed as a crisp image.
 */
export async function buildTestimonialPDF(data: TestimonialData): Promise<import('jspdf').jsPDF> {
  const { default: jsPDF } = await import('jspdf');
  const [unicodeReady, logo] = await Promise.all([loadUnicodeFont(), loadLogo()]);
  const watermark = await loadWatermark();

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 210
  const pageH = doc.internal.pageSize.getHeight(); // 297
  const margin = 20;
  const usableW = pageW - margin * 2;
  const cx = pageW / 2;

  const green: [number, number, number] = [4, 58, 43];
  const accent: [number, number, number] = [18, 112, 76];
  const ink: [number, number, number] = [34, 42, 54];
  const gray: [number, number, number] = [112, 120, 132];
  const hair: [number, number, number] = [206, 216, 210];
  const soft: [number, number, number] = [246, 250, 247];

  function setFont(pt: number, bold: boolean): void {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(pt);
  }

  function textWidth(text: string, pt: number, bold: boolean): number {
    setFont(pt, bold);
    return doc.getTextWidth(text);
  }

  const measure = (text: string, pt: number, bold: boolean): number =>
    hasNonAscii(text) && unicodeReady ? canvasWidthMm(text, pt, bold) : textWidth(text, pt, bold);

  /** Places one line, baseline at `y`, starting at `x`. */
  function drawLine(
    text: string,
    x: number,
    y: number,
    pt: number,
    opts: { bold?: boolean; color?: [number, number, number] } = {}
  ) {
    const bold = opts.bold ?? false;
    const color = opts.color ?? ink;
    if (!text) return;
    if (hasNonAscii(text) && unicodeReady) {
      const image = shapedLineImage(text, pt, bold, `rgb(${color.join(',')})`);
      if (image) {
        doc.addImage(image.dataUrl, 'PNG', x, y - image.baselineMm, image.widthMm, image.heightMm);
        return;
      }
    }
    setFont(pt, bold);
    doc.setTextColor(...color);
    doc.text(text, x, y);
  }

  /** One line centred on the page, baseline at `y`. */
  function drawCentered(
    text: string,
    y: number,
    pt: number,
    opts: { bold?: boolean; color?: [number, number, number] } = {}
  ) {
    const bold = opts.bold ?? false;
    const color = opts.color ?? ink;
    if (!text) return;
    if (hasNonAscii(text) && unicodeReady) {
      const image = shapedLineImage(text, pt, bold, `rgb(${color.join(',')})`);
      if (image) {
        doc.addImage(image.dataUrl, 'PNG', cx - image.widthMm / 2, y - image.baselineMm, image.widthMm, image.heightMm);
        return;
      }
    }
    setFont(pt, bold);
    doc.setTextColor(...color);
    doc.text(text, cx, y, { align: 'center' });
  }

  /** Letter-spaced heading text, centred — the classic certificate look. */
  function drawTracked(
    text: string,
    y: number,
    pt: number,
    spacing: number,
    color: [number, number, number],
    bold = true
  ) {
    setFont(pt, bold);
    doc.setTextColor(...color);
    const chars = Array.from(text);
    const widths = chars.map((char) => doc.getTextWidth(char));
    const total = widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, chars.length - 1);
    let x = cx - total / 2;
    chars.forEach((char, i) => {
      if (char !== ' ') doc.text(char, x, y);
      x += widths[i] + spacing;
    });
  }

  // --- Frame -----------------------------------------------------------------
  doc.setDrawColor(...accent);
  doc.setLineWidth(0.7);
  doc.rect(7, 7, pageW - 14, pageH - 14);
  doc.setDrawColor(...hair);
  doc.setLineWidth(0.3);
  doc.rect(9.4, 9.4, pageW - 18.8, pageH - 18.8);

  // --- Watermark -------------------------------------------------------------
  // A faint crest behind the wording. Drawn before anything else so the text,
  // the details panel and the signature all stay on top of it.
  if (watermark) {
    try {
      const size = 104;
      // Already faded into its pixels (see loadWatermark), so no graphics-state
      // opacity is needed — that is what viewers were dropping.
      doc.addImage(watermark, 'JPEG', cx - size / 2, 150 - size / 2, size, size, 'watermark');
    } catch {
      /* watermark is optional */
    }
  }

  // --- Masthead --------------------------------------------------------------
  // Crest kept at its own proportions, centred above the heading block.
  if (logo) {
    try {
      const crestH = 22;
      const crestW = Math.min(crestH * logo.ratio, 46);
      doc.addImage(
        logo.dataUrl,
        logo.format,
        cx - crestW / 2,
        13.5,
        crestW,
        crestW / logo.ratio,
        'crest'
      );
    } catch {
      /* crest is optional */
    }
  }

  // Department headline, a step below the college name in size.
  const departmentLine = testimonialDepartmentLine(data.program, data.fields.department);
  if (departmentLine) {
    setFont(14, false);
    doc.setTextColor(...accent);
    doc.text(departmentLine, cx, 41.2, { align: 'center' });
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...green);
  doc.text(COLLEGE_NAME, cx, 47.3, { align: 'center' });

  setFont(8.4, false);
  doc.setTextColor(...gray);
  doc.text(COLLEGE_ADDRESS, cx, 52.7, { align: 'center' });

  setFont(6.6, false);
  doc.text(
    `EIIN: ${COLLEGE_EIIN}  ·  College Code: ${COLLEGE_CODE}  ·  Phone: ${COLLEGE_PHONE}`,
    cx,
    56.6,
    { align: 'center' }
  );
  // Contact lines are the first thing a verifier looks for, so they run larger.
  setFont(8.6, false);
  doc.text(`${COLLEGE_EMAIL}  ·  ${COLLEGE_WEBSITE}`, cx, 61, { align: 'center' });

  // Small divider ornament: two rules meeting at a diamond.
  doc.setDrawColor(...accent);
  doc.setLineWidth(0.35);
  doc.line(cx - 34, 65.4, cx - 5, 65.4);
  doc.line(cx + 5, 65.4, cx + 34, 65.4);
  doc.setFillColor(...accent);
  doc.triangle(cx, 63.6, cx + 1.9, 65.4, cx, 67.2, 'F');
  doc.triangle(cx, 63.6, cx - 1.9, 65.4, cx, 67.2, 'F');

  // --- Headings --------------------------------------------------------------
  drawTracked('TESTIMONIAL', 76.4, 15, 2.6, green);
  drawTracked('TO WHOM IT MAY CONCERN', 81.6, 7.2, 0.9, gray, false);

  // Reference number opposite the date.
  const dateText = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  setFont(8, false);
  doc.setTextColor(...gray);
  doc.text(`Ref. No.: ${data.fields.refNo.trim() || 'SMMC/……/………'}`, margin, 87.9);
  doc.text(`Date: ${dateText}`, pageW - margin, 87.9, { align: 'right' });

  // --- Body ------------------------------------------------------------------
  const rows = testimonialDetailRows(data);
  const rowH = 7.2;
  const perCol = Math.ceil(rows.length / 2);
  const boxH = perCol * rowH + 5;
  const boxBottom = 227;
  const boxTop = boxBottom - boxH;
  const bodyStart = 94.4;
  const bodyLimit = boxTop - 8;

  // Names and key identifiers are set in bold inside the paragraph, as on the
  // printed form. Words carry their own weight, so a highlighted name is
  // measured in bold and never split across two lines.
  const highlights = testimonialHighlights(data);
  const highlightPattern = highlights.length
    ? new RegExp(`(${highlights.map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')
    : null;

  interface Segment {
    text: string;
    bold: boolean;
    /** True when a space precedes this word in the original text. */
    spaceBefore: boolean;
  }

  const segmentWidth = (segment: Segment, pt: number): number => measure(segment.text, pt, segment.bold);
  const lineWidth = (segments: Segment[], pt: number): number =>
    segments.reduce(
      (sum, segment) => sum + segmentWidth(segment, pt) + (segment.spaceBefore ? measure(' ', pt, false) : 0),
      0
    );

  /**
   * Splits a paragraph into words, keeping each highlighted value whole and
   * keeping punctuation attached to the word it belongs to.
   */
  function tokenize(paragraph: string): Segment[] {
    const tokens: Segment[] = [];
    let spaceBefore = false;
    const push = (text: string, bold: boolean) => {
      tokens.push({ text, bold, spaceBefore });
      spaceBefore = false;
    };
    for (const part of highlightPattern ? paragraph.split(highlightPattern) : [paragraph]) {
      if (!part) continue;
      if (highlights.includes(part)) {
        push(part, true);
        continue;
      }
      for (const piece of part.split(/(\s+)/)) {
        if (!piece) continue;
        if (/^\s+$/.test(piece)) spaceBefore = true;
        else push(piece, false);
      }
    }
    return tokens;
  }

  function layoutBody(text: string, maxWidth: number, pt: number): Segment[][] {
    const lines: Segment[][] = [];
    for (const paragraph of text.split('\n')) {
      if (!paragraph.trim()) {
        lines.push([]);
        continue;
      }
      let current: Segment[] = [];
      for (const token of tokenize(paragraph)) {
        // The first word of a line sits flush with the margin.
        if (!current.length) {
          current = [{ ...token, spaceBefore: false }];
          continue;
        }
        const candidate = [...current, token];
        if (lineWidth(candidate, pt) <= maxWidth) current = candidate;
        else {
          lines.push(current);
          current = [{ ...token, spaceBefore: false }];
        }
      }
      if (current.length) lines.push(current);
    }
    return lines;
  }

  let bodySize = 12;
  let bodyLines: Segment[][] = [];
  const lineStep = (size: number): number => size * 0.56;
  for (const size of [12, 11.5, 11, 10.5, 10, 9.5, 9, 8.5, 8]) {
    bodySize = size;
    bodyLines = layoutBody(data.body, usableW, size);
    const height = bodyLines.reduce((sum, line) => sum + (line.length ? lineStep(size) : 3), 0);
    if (bodyStart + height <= bodyLimit) break;
  }

  function drawBodyLine(segments: Segment[], x: number, yPos: number, pt: number) {
    const plain = segments
      .map((segment) => (segment.spaceBefore ? ` ${segment.text}` : segment.text))
      .join('')
      .trim();
    // A line with Bengali (or other non-ASCII) text is shaped as one image.
    if (hasNonAscii(plain)) {
      drawLine(plain, x, yPos, pt, { color: ink });
      return;
    }
    let cursor = x;
    segments.forEach((segment) => {
      if (segment.spaceBefore) cursor += measure(' ', pt, false);
      setFont(pt, segment.bold);
      doc.setTextColor(...ink);
      doc.text(segment.text, cursor, yPos);
      cursor += doc.getTextWidth(segment.text);
    });
  }

  let bodyY = bodyStart;
  const step = lineStep(bodySize);
  for (const line of bodyLines) {
    if (!line.length) {
      bodyY += 3;
      continue;
    }
    if (bodyY > bodyLimit) break;
    drawBodyLine(line, margin, bodyY, bodySize);
    bodyY += step;
  }

  // --- Details panel ---------------------------------------------------------
  // Sits under the paragraph, but never lower than its reserved slot.
  const boxY = Math.min(bodyY + 12, boxTop);
  doc.setFillColor(...soft);
  doc.setDrawColor(...hair);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, boxY, usableW, boxH, 2.5, 2.5, 'FD');
  doc.line(cx, boxY + 5, cx, boxY + boxH - 5);

  const colW = usableW / 2;
  rows.forEach((row, i) => {
    const col = i < perCol ? 0 : 1;
    const rowIndex = i < perCol ? i : i - perCol;
    const x = margin + 7 + col * colW;
    const rowY = boxY + 6.6 + rowIndex * rowH;
    drawLine(row.label.toUpperCase(), x, rowY, 5.9, { color: gray });
    drawLine(row.value, x, rowY + 3.3, 8.8, { bold: true, color: ink });
  });

  // --- Signature block -------------------------------------------------------
  // 25 px above the old spot (1 px = 25.4/96 mm).
  const sigY = 251.9;
  const sealX = margin + 22;
  doc.setDrawColor(...hair);
  doc.setLineWidth(0.55);
  doc.circle(sealX, sigY, 12.5);
  doc.setLineWidth(0.3);
  doc.circle(sealX, sigY, 11);
  setFont(5.6, false);
  doc.setTextColor(...gray);
  doc.text('COLLEGE', sealX, sigY - 0.8, { align: 'center' });
  doc.text('SEAL', sealX, sigY + 3, { align: 'center' });

  const sigRight = pageW - margin - 6;
  const sigLeft = sigRight - 62;
  const sigCenter = (sigLeft + sigRight) / 2;
  setFont(9.6, true);
  doc.setTextColor(...ink);
  doc.text('Principal', sigCenter, sigY + 4.6, { align: 'center' });

  // --- Footer ----------------------------------------------------------------
  doc.setDrawColor(...hair);
  doc.setLineWidth(0.3);
  doc.line(margin, 278.5, pageW - margin, 278.5);
  setFont(6.4, false);
  doc.setTextColor(...gray);
  doc.text(
    "Issued at the student's request. This copy is valid only with the official college seal and signature.",
    cx,
    282.8,
    { align: 'center' }
  );

  return doc;
}

/** Builds the certificate and saves it to the student's downloads. */
export async function downloadTestimonialPDF(data: TestimonialData): Promise<void> {
  const doc = await buildTestimonialPDF(data);
  doc.save(testimonialFileName(data));
}
