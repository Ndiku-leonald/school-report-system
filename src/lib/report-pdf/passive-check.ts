// Actions and links that would make a report card "active" when opened.
// PDF names are case-sensitive, but the check stays case-insensitive so it
// fails closed.
const FORBIDDEN_PDF_ACTIONS = /\/(?:JavaScript|JS|Launch|OpenAction|URI)\b/i;

// Stream bodies (Flate-compressed page content and embedded fonts) are opaque
// bytes. Actions and links can only be declared in the object dictionaries
// outside them, so scanning the bodies only adds false positives: random
// compressed bytes sometimes spell "/JS" or "/URI".
const STREAM_BODY = /\bstream\r?\n[\s\S]*?\r?\nendstream\b/g;

export function pdfStructure(pdf: Buffer) {
  return pdf.toString("latin1").replace(STREAM_BODY, "stream\nendstream");
}

export function hasActivePdfContent(pdf: Buffer) {
  return FORBIDDEN_PDF_ACTIONS.test(pdfStructure(pdf));
}
