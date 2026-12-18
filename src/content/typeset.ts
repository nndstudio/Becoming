/**
 * His words as set on the page (the artist approved, 2026-12-18): a straight
 * apostrophe between two letters (wasn't, father's) is shown as a true one
 * (wasn’t, father’s), as his later chapters are written and as Chipno needs
 * (its straight one is a plain tick). His files keep his text as he wrote it,
 * and the narrator finds a line as shown or as written (narrationOf).
 */
export const typeset = (text: string) => text.replace(/(\p{L})'(?=\p{L})/gu, '$1’')
