/**
 * The newest story, for the Menu's card (content/stories.ts, STORIES[0]): only what the card shows, read
 * by name from his story's file so the exhibition's code carries none of the story's text.
 */
import { slug, subtitle, title } from './stories/the-life-i-am-still-becoming.json'

export const FEATURED = { slug, title, subtitle, path: `stories/${slug}/` }
