import { randomUUID } from 'node:crypto';
import { builtInLibrary, equipment, exerciseTypes } from './catalog.mjs';

export const maxExerciseImageBytes = 2 * 1024 * 1024;

export function exerciseLibrary(db) {
  const rows = db.prepare('SELECT id, details, deleted FROM library_exercises ORDER BY rowid').all();
  if (!rows.length) return builtInLibrary;
  const deleted = new Set(rows.filter(row => row.deleted).map(row => row.id));
  const custom = rows.filter(row => row.details).map(row => ({
    ...JSON.parse(row.details), id: row.id, image: '/exercise-images/' + row.id + '.jpg',
  }));
  const items = [...builtInLibrary.items, ...custom].map(item => deleted.has(item.id) ? { ...item, deleted: true } : item);
  return { items, byId: new Map(items.map(item => [item.id, item])) };
}

export function exerciseName(value) {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  return name.length >= 2 && name.length <= 80 ? name : null;
}

export function exerciseDetails(data) {
  const name = exerciseName(data.name);
  const classification = exerciseTypes.find(type => type.id === data.classification);
  const instruction = typeof data.instruction === 'string' ? data.instruction.trim() : '';
  if (!name || !classification || !Array.isArray(data.gear) || !data.gear.length ||
      data.gear.some(item => !equipment.includes(item)) || typeof data.timed !== 'boolean' || instruction.length > 220) return null;
  const gear = equipment.filter(item => data.gear.includes(item));
  if (gear.includes('Bodyweight') && gear.some(item => !['Bodyweight', 'Bench', 'Pull-up bar'].includes(item))) return null;
  const { id, ...type } = classification;
  return { name, ...type, gear, timed: data.timed, instruction };
}

export function exerciseJpeg(value) {
  if (typeof value !== 'string' || !value.length || value.length > Math.ceil(maxExerciseImageBytes / 3) * 4) return null;
  const bytes = Buffer.from(value, 'base64');
  if (bytes.length < 4 || bytes.length > maxExerciseImageBytes || bytes.toString('base64') !== value ||
      bytes.readUInt16BE(0) !== 0xffd8 || bytes[2] !== 0xff || bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) return null;
  let offset = 2;
  let frame = false;
  while (offset + 4 < bytes.length && bytes[offset++] === 0xff) {
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (offset + 2 >= bytes.length) break;
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length >= bytes.length) break;
    if ([0xc0, 0xc1, 0xc2].includes(marker) && length >= 11) {
      const height = bytes.readUInt16BE(offset + 3);
      const width = bytes.readUInt16BE(offset + 5);
      frame = width > 0 && height > 0 && width <= 4096 && height <= 4096;
    }
    if (marker === 0xda) return frame ? bytes : null;
    offset += length;
  }
  return null;
}

export function sameExerciseName(library, name, exceptId) {
  const normalized = name.normalize('NFKC').toLowerCase();
  return library.items.some(item => !item.deleted && item.id !== exceptId && item.name.normalize('NFKC').toLowerCase() === normalized);
}

export function saveExercise(db, details, image) {
  const id = 'custom-' + randomUUID();
  db.prepare('INSERT INTO library_exercises (id, details, image) VALUES (?, ?, ?)').run(id, JSON.stringify(details), image);
  return id;
}

export function setExerciseDeleted(db, id, deleted) {
  db.prepare('INSERT INTO library_exercises (id, deleted) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET deleted=excluded.deleted')
    .run(id, Number(deleted));
}
