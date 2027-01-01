// Replaces the reading sessions of books/yawm/book.json. Usage: node tools/import-yawm.mjs path/to/sessions.json
import fs from 'node:fs';
const file = new URL('../books/yawm/book.json', import.meta.url), book = JSON.parse(fs.readFileSync(file, 'utf8'));
book.sessions = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).map((s, i) => ({ id: String(i + 1), ...s }));
fs.writeFileSync(file, JSON.stringify(book, null, 1) + '\n');
console.log(`${book.sessions.length} sessions. Check book.lead and book.about still describe them.`);
