// Orthographic success must retain accents, apostrophes, hyphens and word
// boundaries. Case, whitespace around the text and final punctuation are
// not the focus of these existing dictations.
export function normalizeSpelling(value) {
  return String(value ?? '').normalize('NFC').trim().toLocaleLowerCase('fr')
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\s*[.!?]+$/u, '').trim();
}

export function matchesSpelling(answer, expected) {
  const given = normalizeSpelling(answer);
  const target = normalizeSpelling(expected);
  return Boolean(given && target && given === target);
}

// Approximation is a feedback category, never a successful dictation.
// The key is deliberately conservative and is not a phonetic transcriber.
function possibleSoundKey(value) {
  return normalizeSpelling(value)
    .replace(/ph/g, 'f')
    .replace(/eau/g, 'o')
    .replace(/au/g, 'o');
}

export function assessSpelling(answer, expected) {
  const given = normalizeSpelling(answer);
  const target = normalizeSpelling(expected);
  if (!given || !target) return 'retry';
  if (given === target) return 'correct';
  if (possibleSoundKey(given) === possibleSoundKey(target)) return 'orthography_retry';
  const stripAccents = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (stripAccents(given) === stripAccents(target)) return 'orthography_retry';
  return 'retry';
}

export function extractDictationTarget(instruction) {
  const raw = (instruction || '').toString().trim();
  const found = raw.match(/^Écris\s+(?:le\s+mot|la\s+phrase)\s+(.+)$/i);
  return found ? found[1].replace(/[.]+$/g, '').trim() : '';
}
