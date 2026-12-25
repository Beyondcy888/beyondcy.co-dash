// Links come from files and from the tracker: only http(s) addresses ever become an href (as in the tracker).

/** The address when it is a web address, else null (javascript:, data:, a bare word, …). */
export function safeHref(value) {
  const v = typeof value === 'string' ? value.trim() : '';
  if (/^https?:\/\/\S+$/i.test(v)) return v;
  return /^www\.\S+$/i.test(v) ? `https://${v}` : null;
}
