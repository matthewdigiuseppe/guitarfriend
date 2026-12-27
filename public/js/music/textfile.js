// Opens a tab saved as a file. Only text can be read, so the common things that are not text get named, with what to do instead.
export const MAX_FILE = 200000;

const starts = (b, ...sign) => sign.every((x, i) => (typeof x === 'string' ? x.charCodeAt(0) : x) === b[i]);
const OTHER = 'The app reads text only. Most programs can export or copy the tab as text (ASCII), and you can paste that here.';

/** bytes: the file, or as much of it as MAX_FILE + 1. Returns { text, title } or { problem }. */
export function readTextFile(bytes, name = '') {
  if (!bytes.length) return { problem: 'That file is empty.' };
  const latin = new TextDecoder('windows-1252').decode(bytes.subarray(0, 64));
  if (/\.(gp[345x]?|gtp|ptb|tg|mscz|musx|mxl|sib|midi?)$/i.test(name) || /FICHIER GUITAR PRO|^BCF[SZ]|^MThd/.test(latin)) return { problem: `That is a file from a notation program. ${OTHER}` };
  if (latin.startsWith('%PDF')) return { problem: 'That is a PDF. Open it, copy the tab and paste it here. If the text can’t be selected, it is a picture of a tab and the app can’t read it.' };
  if (starts(bytes, 0x89, 'P', 'N', 'G') || starts(bytes, 0xff, 0xd8, 0xff) || latin.startsWith('GIF8') || /^RIFF....WEBP/s.test(latin) || /^....ftyp/s.test(latin)) return { problem: 'That is a picture. The app reads text only, so the tab has to be typed or copied.' };
  if (starts(bytes, 'P', 'K', 3, 4) || latin.startsWith('{\\rtf') || starts(bytes, 0xd0, 0xcf, 0x11, 0xe0)) return { problem: 'That is a word processor document or a zip file. Copy the tab out of it and paste it here.' };
  if (bytes.length > MAX_FILE) return { problem: 'That file is too big to be one tab.' };
  const wide = starts(bytes, 0xff, 0xfe) ? 'utf-16le' : starts(bytes, 0xfe, 0xff) ? 'utf-16be' : null;
  if (!wide && bytes.includes(0)) return { problem: `That is not a text file. ${OTHER}` };
  let text;
  try { text = new TextDecoder(wide ?? 'utf-8', { fatal: true }).decode(bytes); } catch { text = new TextDecoder('windows-1252').decode(bytes); } // old tabs predate UTF-8
  if (/^\s*(<!doctype html|<html)/i.test(text)) return { problem: 'That is a saved web page. Open it, copy the tab and paste it here.' };
  text = text.replace(/\r\n?/g, '\n');
  if (!text.trim()) return { problem: 'That file is empty.' };
  return { text, title: name.replace(/\.[a-z0-9]{1,6}$/i, '').replace(/[_\s]+/g, ' ').trim().slice(0, 60) };
}
