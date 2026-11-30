/**
 * Small text helpers shared by the API and the answer engine.
 */

const ARABIC_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const ARABIC_DIGITS = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
};

/** True when the text contains Arabic letters. */
export function hasArabic(text) {
  return /[\u0600-\u06FF]/.test(String(text || ''));
}

/** 'ar' for Arabic text, 'en' for everything else. */
export function detectLanguage(text) {
  return hasArabic(text) ? 'ar' : 'en';
}

/**
 * Lowercase, strip Arabic diacritics and punctuation, and collapse spaces.
 * Used for keyword matching and for grouping questions in the dashboard.
 */
export function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(ARABIC_DIACRITICS, '')
    .replace(/[٠-٩]/g, (digit) => ARABIC_DIGITS[digit] || digit)
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The grouping key for the "top questions" view.
 * Apostrophes are dropped and filler words removed, so "what's on the menu",
 * "what is on the menu" and "Whats on the menu?" all land in one row.
 */
const QUESTION_FILLERS = new Set([
  'a', 'an', 'the', 'is', 'are', 'am', 'do', 'does', 'did', 'can', 'could',
  'would', 'i', 'you', 'we', 'me', 'my', 'your', 'to', 'of', 'for', 'on',
  'in', 'at', 'and', 'or', 'what', 'whats', 'how', 'much', 'please', 'hi',
  'hello', 'hey', 'any', 'there', 'it', 'this', 'that', 'about', 'have',
  'has', 'with', 'want', 'need',
]);

export function questionKey(text) {
  const withoutApostrophes = String(text || '').toLowerCase().replace(/['\u2019`]/g, '');
  const normalized = normalize(withoutApostrophes);
  const words = normalized.split(' ').filter((word) => word && !QUESTION_FILLERS.has(word));
  const key = words.join(' ') || normalized;
  return key.slice(0, 200);
}

/** '09:30' -> 570. Returns null when the value is not a valid time. */
export function toMinutes(clock) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(clock || '').trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/** Money is stored as a number; this keeps "45.5" from printing as "45.5000001". */
export function formatPrice(price) {
  const value = Number(price) || 0;
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}
