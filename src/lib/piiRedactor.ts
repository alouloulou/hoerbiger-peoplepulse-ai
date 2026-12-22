export interface PiiResult {
  sanitized: string;
  redactionCount: number;
  typesFound: string[];
}

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,5}\b/g;
const IBAN_RE = /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g;

export function redactPii(text: string): PiiResult {
  let sanitized = text;
  let redactionCount = 0;
  const types = new Set<string>();

  sanitized = sanitized.replace(EMAIL_RE, () => {
    redactionCount += 1;
    types.add("EMAIL");
    return "[REDACTED_EMAIL]";
  });
  sanitized = sanitized.replace(IBAN_RE, () => {
    redactionCount += 1;
    types.add("IBAN");
    return "[REDACTED_IBAN]";
  });
  sanitized = sanitized.replace(PHONE_RE, (m) => {
    if (m.replace(/\D/g, "").length < 8) return m;
    redactionCount += 1;
    types.add("PHONE");
    return "[REDACTED_PHONE]";
  });

  return { sanitized, redactionCount, typesFound: Array.from(types) };
}
