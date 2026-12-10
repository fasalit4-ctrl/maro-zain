/**
 * Input hygiene for everything a customer types (name, phone, address, notes).
 *
 * Two levels:
 * - `boundInput` runs on every keystroke: strips invisible control / bidi-override characters
 *   and caps the length, but keeps spaces so typing never feels "eaten".
 * - `cleanForMessage` runs before the WhatsApp message is built: also trims, collapses
 *   whitespace and new lines, and removes WhatsApp formatting markers so a customer can't
 *   fake a bold "total" or "order number" line inside their notes.
 */

export const FIELD_LIMITS = {
  name: 60,
  phone: 20,
  address: 160,
  notes: 300,
} as const;

export type CustomerField = keyof typeof FIELD_LIMITS;

// C0/C1 control characters except tab/newline, plus zero-width space and BOM.
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F​﻿]/g;
// Bidi embeddings/overrides/isolates — can visually reorder text (spoofing).
const BIDI_CONTROLS = /[‪-‮⁦-⁩‎‏؜]/g;
// WhatsApp formatting markers: *bold* _italic_ ~strike~ `mono` and > quotes.
const WA_MARKERS = /[*_~`>]/g;

/** Light pass for live input: safe characters only, bounded length. */
export function boundInput(value: unknown, field: CustomerField): string {
  if (typeof value !== 'string') return '';
  let out = value.normalize('NFC').replace(CONTROL_CHARS, '').replace(BIDI_CONTROLS, '');
  if (field === 'phone') out = out.replace(/[^\d+\s().-]/g, '');
  else if (field !== 'notes') out = out.replace(/[\r\n\t]+/g, ' ');
  return out.slice(0, FIELD_LIMITS[field]);
}

/** Strict pass right before a value goes into the WhatsApp message. */
export function cleanForMessage(value: unknown, field: CustomerField): string {
  let out = boundInput(value, field).replace(WA_MARKERS, '');
  if (field === 'phone') out = out.replace(/[^\d+]/g, '');
  // Single line everywhere: a new line in the notes could imitate a system line of the message.
  out = out.replace(/\s*[\r\n]+\s*/g, ' · ').replace(/[ \t]+/g, ' ').trim();
  return out.slice(0, FIELD_LIMITS[field]);
}
