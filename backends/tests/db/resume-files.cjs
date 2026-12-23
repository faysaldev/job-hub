/** Builds small but real PDF and DOCX files, so no binary fixtures are stored in the repository. */
const { crc32, deflateRawSync } = require('node:zlib');

const pdf = (lines) => {
  const text = lines.map((line) => `(${line.replace(/[\\()]/g, '\\$&')}) Tj T*`).join('\n');
  const stream = `BT /F1 11 Tf 14 TL 50 780 Td\n${text}\nET`;
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let body = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => { const at = body.length; body += `${index + 1} 0 obj\n${object}\nendobj\n`; return at; });
  const table = offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('');
  return Buffer.from(`${body}xref\n0 6\n0000000000 65535 f \n${table}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${body.length}\n%%EOF\n`, 'latin1');
};
const zip = (files) => {
  const parts = [], directory = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content), packed = deflateRawSync(data), file = Buffer.from(name);
    const local = Buffer.alloc(30), central = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50, 0); central.writeUInt32LE(0x02014b50, 0);
    for (const [header, at] of [[local, 4], [central, 6]]) {
      header.writeUInt16LE(20, at); header.writeUInt16LE(8, at + 4); header.writeUInt32LE(crc32(data), at + 10);
      header.writeUInt32LE(packed.length, at + 14); header.writeUInt32LE(data.length, at + 18); header.writeUInt16LE(file.length, at + 22);
    }
    central.writeUInt32LE(offset, 42);
    parts.push(local, file, packed); directory.push(central, file);
    offset += 30 + file.length + packed.length;
  }
  const list = Buffer.concat(directory), end = Buffer.alloc(22), count = Object.keys(files).length;
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10);
  end.writeUInt32LE(list.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, list, end]);
};
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const docx = (lines, extra = '') => zip({ '[Content_Types].xml': '<Types/>',
  'word/document.xml': `<w:document><w:body>${lines.map((line) => `<w:p><w:r><w:t>${escape(line)}</w:t></w:r></w:p>`).join('')}${extra}</w:body></w:document>` });

const LINES = ['Amina Rahman', 'Senior Frontend Developer', 'amina@example.com | +880 1712-345678 | Dhaka, Bangladesh | github.com/aminar', 'Summary',
  'Frontend developer who builds accessible products & leads small teams.', 'Work Experience', 'Senior Frontend Developer, Pathao Ltd | Jan 2021 - Present',
  'Moved the checkout to React.', 'Frontend Developer, Brain Station 23 | Mar 2018 - Dec 2020', 'Built dashboards with Vue.', 'Education',
  'BSc in Computer Science, University of Dhaka', '2014 - 2018', 'Skills', 'JavaScript, ReactJS, Git'];
module.exports = { pdf, docx, LINES };
