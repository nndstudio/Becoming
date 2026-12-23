/**
 * The newsletter's words and what it asks (the artist, 2026-12-23: "a newsletter for updates on the website where people
 * can sign up"; the mockup approved: "Approve the design"). The rhythm is his too, the same day: "weekly or bi weekly",
 * so the small line says so in place of the mockup's "Once a month at most". The words of the states the mockup did not
 * show (`sending` to `demo`) are drafts for his approval, as are the server's own (public/_private/letters.php).
 */
export const NEWS = {
  name: 'Newsletter',
  head: ['Stay with', 'the story.'],
  lead: 'New art, music and stories by email, when there is something to share.',
  label: 'Your email',
  rhythm: ['Every week or two.', 'Leave any time.'],
  send: 'Send',
  sent: 'Sent',
  sentHead: ['Check', 'your email.'],
  /** Before and after the address. */
  sentLead: ['A note is on its way to ', '. Open it and tap yes, and you are on the list.'],
  again: ['No email? Look in spam, or ', 'change the address', '.'],
  bad: ['This address looks unfinished.', 'Check the part after the @.'],
  /** On a phone, at the end of the exhibition: the way to the sign-up's own page. */
  link: 'Stay with the story, by email',
  close: 'Close',
  sending: 'Sending',
  empty: ['Write your email', 'on the line first.'],
  noAt: ['This address looks unfinished.', 'It needs an @.'],
  busy: ['Too many tries just now.', 'Please try again later.'],
  failed: ['It could not be sent just now.', 'Please try again in a moment.'],
  /** His review preview only: nothing leaves it. */
  demo: 'This is the preview: no email is really sent.',
}

/** What is wrong with an address, by the words that say so; null when it can be written to. */
export function wrong(address: string): 'empty' | 'noAt' | 'bad' | null {
  const a = address.trim()
  if (!a) return 'empty'
  if (!a.includes('@')) return 'noAt'
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(a) && a.length <= 200 ? null : 'bad'
}

/** The site's own build sends (public/letter.php stands beside it); the review preview and the dev server only show it. */
export const SENDS = !!import.meta.env.VITE_SITE_URL

/** Asks the site's server to write to `address`. `trap` is the field no person sees. */
export async function join(address: string, trap: string): Promise<'sent' | 'bad' | 'busy' | 'failed'> {
  if (!SENDS) return new Promise((done) => window.setTimeout(() => done('sent'), 900))
  const stop = new AbortController()
  const late = window.setTimeout(() => stop.abort(), 20000)
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}letter.php`, {
      method: 'POST',
      body: new URLSearchParams({ action: 'join', email: address.trim(), topic: trap }),
      signal: stop.signal,
    })
    const said = (await r.json()) as { ok?: boolean }
    return said.ok === true ? 'sent' : r.status === 422 ? 'bad' : r.status === 429 ? 'busy' : 'failed'
  } catch {
    return 'failed'
  } finally {
    window.clearTimeout(late)
  }
}
