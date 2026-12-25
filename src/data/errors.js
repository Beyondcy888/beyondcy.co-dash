// What a failed request says to people (update v10, file 04 §3).

/** An account that isn't (or no longer) this person's: the page goes back to their default account. */
export const isNoAccess = (error) => /don't have access to this account/i.test(error?.message ?? '');

/** The database's own sentences (raise exception) are written for people; everything else gets a plain one. */
export function errorText(error) {
  const message = error?.message ?? '';
  if (error?.code === 'P0001' && message) return message;
  // with a code it was the database (or its door) that answered, so the connection works
  if (!error?.code && /fetch|network|load failed|timed? ?out/i.test(message)) return 'No connection. Check your internet and try again.';
  return 'The numbers can’t be read right now. Try again in a moment.';
}
