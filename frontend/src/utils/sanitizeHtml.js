/**
 * Safe HTML sanitization & escaping utilities (Phase 0.6).
 * Uses the browser DOMParser allowlist to strip scripts, event handlers,
 * iframes, SVGs, forms, and unsafe URL schemes without breaking formatting.
 */

const ALLOWED_TAGS = new Set([
  'P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'DEL', 'MARK', 'SMALL', 'SUB', 'SUP',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE', 'HR',
  'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD',
  'DIV', 'SPAN', 'A',
]);

const ALLOWED_ATTRS = new Set(['href', 'title', 'colspan', 'rowspan', 'class']);

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeUrl(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return true;
  return /^https?:\/\/|^mailto:/i.test(trimmed);
}

export function sanitizeHtml(input) {
  const raw = String(input ?? '');
  if (!raw) return '';

  // Non-browser / SSR fallback: escape everything safely
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return escapeHtml(raw);
  }

  const doc = new DOMParser().parseFromString(raw, 'text/html');

  function cleanNode(node) {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
        continue;
      }
      if (child.nodeType === Node.ELEMENT_NODE) {
        const tag = child.tagName.toUpperCase();
        if (!ALLOWED_TAGS.has(tag)) {
          // Drop dangerous containers completely (script/style/iframe/svg/object/embed/form)
          if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|MATH|FORM|INPUT|BUTTON|TEXTAREA|SELECT|LINK|META|BASE)$/i.test(tag)) {
            child.remove();
          } else {
            // Unwrap unknown benign wrapper tags while preserving sanitized text children
            cleanNode(child);
            while (child.firstChild) node.insertBefore(child.firstChild, child);
            child.remove();
          }
          continue;
        }
        // Strip disallowed attributes & inline event handlers
        for (const attr of Array.from(child.attributes)) {
          const name = attr.name.toLowerCase();
          if (name.startsWith('on') || !ALLOWED_ATTRS.has(name)) {
            child.removeAttribute(attr.name);
            continue;
          }
          if (name === 'href' && !isSafeUrl(attr.value)) {
            child.removeAttribute(attr.name);
          }
        }
        if (tag === 'A' && child.hasAttribute('href')) {
          child.setAttribute('rel', 'noopener noreferrer');
          child.setAttribute('target', '_blank');
        }
        cleanNode(child);
      }
    }
  }

  cleanNode(doc.body);
  return doc.body.innerHTML;
}

