export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function jsonSuccess(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function isResponse(value: unknown): value is Response {
  return value instanceof Response;
}

export type SampleFinding = {
  id: string;
  category: string;
  type: string;
  value: string;
  anonymisationValue: string;
  redactionValue: string;
  line: string;
  confidence: number;
};

export const sampleFindings: SampleFinding[] = [
  {
    id: 'name',
    category: 'Personal',
    type: 'Full name',
    value: 'Amelia Bennett',
    anonymisationValue: '[PERSON_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 1',
    confidence: 99,
  },
  {
    id: 'email',
    category: 'Contact',
    type: 'Email address',
    value: 'amelia.bennett@example.com',
    anonymisationValue: '[EMAIL_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 2',
    confidence: 99,
  },
  {
    id: 'phone',
    category: 'Contact',
    type: 'Phone number',
    value: '+44 7700 900 123',
    anonymisationValue: '[PHONE_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 3',
    confidence: 98,
  },
  {
    id: 'address',
    category: 'Contact',
    type: 'Postal address',
    value: '24 Willow Lane, London',
    anonymisationValue: '[ADDRESS_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 4',
    confidence: 96,
  },
  {
    id: 'reference',
    category: 'Identifier',
    type: 'Client reference',
    value: 'NB-2048-731',
    anonymisationValue: '[CLIENT_ID_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 5',
    confidence: 97,
  },
  {
    id: 'birth',
    category: 'Personal',
    type: 'Date of birth',
    value: '14 March 1990',
    anonymisationValue: '[DATE_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 6',
    confidence: 98,
  },
];

export function createSamplePdf(findings: SampleFinding[] = sampleFindings) {
  const winAnsiSpecial = new Map([
    ['€', 0x80],
    ['‚', 0x82],
    ['ƒ', 0x83],
    ['„', 0x84],
    ['…', 0x85],
    ['†', 0x86],
    ['‡', 0x87],
    ['ˆ', 0x88],
    ['‰', 0x89],
    ['Š', 0x8a],
    ['‹', 0x8b],
    ['Œ', 0x8c],
    ['Ž', 0x8e],
    ['‘', 0x91],
    ['’', 0x92],
    ['“', 0x93],
    ['”', 0x94],
    ['•', 0x95],
    ['–', 0x96],
    ['—', 0x97],
    ['˜', 0x98],
    ['™', 0x99],
    ['š', 0x9a],
    ['›', 0x9b],
    ['œ', 0x9c],
    ['ž', 0x9e],
    ['Ÿ', 0x9f],
  ]);
  const encodeText = (value: string) => {
    let encoded = '';
    for (const character of String(value).replace(/[\r\n\t]/g, ' ')) {
      const codePoint = character.codePointAt(0);
      const byte =
        codePoint !== undefined && codePoint >= 0x20 && codePoint <= 0x7e
          ? codePoint
          : codePoint !== undefined && codePoint >= 0xa0 && codePoint <= 0xff
            ? codePoint
            : winAnsiSpecial.get(character);
      if (byte === undefined) {
        throw new Error(
          'The updated sample PDF supports standard Western European characters. Replace unsupported characters and try again.',
        );
      }
      encoded += String.fromCharCode(byte);
    }
    return `(${encoded.replace(/([\\()])/g, '\\$1')})`;
  };
  const wrap = (value: string, width = 82) => {
    const words = String(value)
      .replace(/[\r\n\t]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      if (word.length > width) {
        if (line) lines.push(line);
        line = '';
        for (let index = 0; index < word.length; index += width) {
          lines.push(word.slice(index, index + width));
        }
      } else if (!line) {
        line = word;
      } else if (`${line} ${word}`.length <= width) {
        line += ` ${word}`;
      } else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines;
  };

  const findingLines: [number, number, number, string][] = [];
  let findingY = 535;
  for (const finding of findings) {
    wrap(`${finding.type}:  ${finding.value}`).forEach((line, index) =>
      findingLines.push([50, findingY - index * 12, 10, line]),
    );
    findingY -= 29;
  }
  const lines: [number, number, number, string][] = [
    [50, 785, 25, 'northbrook.'],
    [50, 766, 8, 'ADVISORY & PARTNERS - FICTIONAL SAMPLE'],
    [50, 710, 21, 'Client engagement letter'],
    [50, 690, 9, 'PRIVATE & CONFIDENTIAL - 06 NOVEMBER 2026'],
    [50, 650, 10, '01 / AN INTRODUCTION'],
    [50, 625, 10, 'Thank you for choosing Northbrook Advisory. This letter outlines our proposed'],
    [50, 607, 10, 'engagement and records the client information supplied for consultation.'],
    [50, 565, 10, '02 / CLIENT DETAILS'],
    ...findingLines,
    [50, 320, 10, '03 / SCOPE OF ENGAGEMENT'],
    [50, 295, 10, 'We will prepare an independent assessment and provide recommendations based'],
    [50, 277, 10, 'on the information made available to us. All materials are confidential.'],
    [50, 235, 10, 'Please review the details above before sharing outside the engagement team.'],
    [
      50,
      70,
      8,
      'NORTHBROOK ADVISORY - FICTIONAL SAMPLE DOCUMENT                                      01',
    ],
  ];
  const stream = lines
    .map(([x, y, size, value]) => `BT /F1 ${size} Tf ${x} ${y} Td (${encodeText(value)}) Tj ET`)
    .join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = Uint8Array.from(pdf, (character) => character.charCodeAt(0));
  return new File([bytes], 'Northbrook_Client_Engagement.pdf', { type: 'application/pdf' });
}
