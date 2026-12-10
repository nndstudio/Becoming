# Verification pass: award facts and case studies, 2026-12-10

This pass tried to replace search-snippet evidence in `award_winners.md`, `studio_techniques.md`, `film_language_sound.md` and `autobiography_virality.md` with full pages, after the session's network was widened to the award and studio hosts.

## What could and could not be read

| Host | Result in this session | Consequence |
|---|---|---|
| cssdesignawards.com | **Read in full** (server-rendered blog posts) | CSSDA Website of the Year 2024 and 2025 are now verified. Monthly nominee posts verified for Jul 2024 – Dec 2025. |
| immersive-g.com | **Read in full** (project pages are server-rendered) | David Whyte Experience, Hatom, Omega Clearspace and Cartier Watches & Wonders 2024 descriptions and award lists verified from the studio's own pages. |
| lusion.co | **Read in full** (About page) | Lusion's award tally verified from the studio's own page. |
| webbyawards.com (press pages) | **Read in full** | 2026 and 2025 press releases read. They list headline winners only, none in the website craft categories asked about. The 2024 press-release URL tried returned 404. |
| winners.webbyawards.com | Page loads, but the winner data is rendered in the browser from a separate API; the HTML holds no entry text | Individual Webby entry pages could not be read. Webby items below stay at search-snippet level. |
| thefwa.com | Page loads, but it is a browser-rendered app; case URLs cited in the notes (`/cases/...`) return 404 and `/w/...` pages hold no text. Only the public winners RSS feed (`/feed/winners.xml`, latest 46 winners) is readable | FWA of the Year 2024 and 2025 winners **still unverified**. |
| www.awwwards.com, awwwards.com | Connection closed by the egress tunnel on every attempt (three attempts, more than 30 s apart) | **No Awwwards page could be read.** All Awwwards facts stay at the level of the earlier notes, plus new search snippets. |
| tympanus.net (Codrops) | Site answers with a bot-check page ("Just a moment… \| Codrops", HTTP 403) | **No Codrops article could be read.** Not bypassed. |
| webgpu.com | Site answers with "Vercel Security Checkpoint" (HTTP 429) | Not readable. Not bypassed. |
| activetheory.net | Loads, but the page is a JavaScript shell with no text | Nothing to verify. |
| medium.com, synqro.co, musically.com, toyfight.co, yung.studio | Not allowed by the session's network | Secondary Webby sources could not be opened. |

Labels used below: **confirmed** = read on a full primary page in this pass; **corrected** = a full page or a better source contradicts or sharpens the earlier note; **still unverified** = no full page could be read (any new lead is from a search snippet and is labelled so).

## 1. Awwwards annual awards and Sites of the Month

No Awwwards page loaded, so none of these can be marked confirmed from a full page.

- **Site of the Year 2024 = Igloo Inc (Abeto + Bureaux); Developer SOTY 2024 = Igloo Inc.** Still unverified from a full page. No source seen contradicts it. — https://www.awwwards.com/annual-awards-2024/site-of-the-year
- **Site of the Year 2025 = Lando Norris (OFF+BRAND), 43 votes; Users' Choice 596; Developer SOTY 2025 = Messenger (Abeto), 54 votes; Agency of the Year 2025 = Immersive Garden.** Still unverified from a full page. — https://www.awwwards.com/annual-awards/winners
- **Lusion: one Awwwards Site of the Year, one Developer Site of the Year, one Site of the Month, 10 Sites of the Day; one FWA Site of the Year; one CSSDA Site of the Year and one CSSDA Agency Site of the Year; two Webby wins.** Confirmed as a tally on the studio's own page, which does not say which project or year; the earlier note's "Lusion v3, SOTY 2023" attribution is consistent with it but still rests on the aggregator. — https://lusion.co/about
- **David Whyte Experience = Awwwards Site of the Month and Site of the Day.** Confirmed from the studio's page ("AWWWARDS Site of the Month, AWWWARDS Site of the Day, FWA Site of the Day, CSSDA Site of the Day"). The month (Dec 2024) is not stated on that page and remains snippet-level. — https://immersive-g.com/projects/david-whyte-experience/
- **Zentry (Resn): August 2024.** Corrected from "Aug or Sep 2024": a search snippet of the Awwwards nominees page reads "SOTM Site Of The Month Aug, 2024". Snippet only. — https://www.awwwards.com/inspiration_search/sites_of_the_month/
- **Sep 2024 Watson; Oct 2024 Kriss.ai; Nov 2024 The Line Studio; Dec 2024 David Whyte Experience; Jan 2024 AIM (Obys).** Still unverified from a full page; repeated in a new search snippet of https://www.awwwards.com/websites/sites_of_the_month/.
- **New leads for missing months (search snippets of the Awwwards SOTM listing, not full pages):** Feb 2025 **Dropbox Brand** (Daybreak Studio, with Developer Award); Apr 2025 **Navigate** (Resn); Jul 2025 **Tracing Art** (Resn). — https://www.awwwards.com/websites/sites_of_the_month/
- **Feb–Jul 2024 and Jan 2025 SOTM winners:** still unverified. Search found only the nominee vote posts (e.g. Feb 2024 nominees included Active Theory V6; Jun 2024 nominees included Slosh Seltzer). — https://www.awwwards.com/vote-for-site-of-the-month-february-2024.html; https://www.awwwards.com/vote-for-site-of-the-month-june-2024.html
- **Siena Film Foundation SOTM Mar 2025; Montfort Jun 2025; Cartier W&W 2025 Aug 2025; Terminal Industries Sep 2025; Ponpon Mania Oct 2025; MindMarket Dec 2025; the 2026 months.** Still unverified (aggregator and snippets only).

## 2. FWA, CSS Design Awards and Webby

### FWA of the Year
- **FWA of the Year 2024 and 2025: still unverified.** thefwa.com is a browser-rendered app and its year filter needs the site's data API, which this pass did not call. The cited case URLs `https://thefwa.com/cases/david-whyte-experience-p2` and `https://thefwa.com/cases/cartier-watches-wonders-2025` now return **404** (the site has moved to `/w/<slug>` URLs). Search snippets still show only the announcement post (15 Jan 2025) without names. — https://x.com/fwa/status/1879424921648164875

### CSS Design Awards Website of the Year
- **WOTY 2024 = Buttermax (by Buttermax), 9.06.** Confirmed. Top 10: Buttermax 9.06; Active Theory V6 9.03; **Cartier Watches and Wonders 2024 (Immersive Garden & 60fps) 9.01**; Contra Project Cost Calculator (Unseen Studio) 9.00; Immersive Garden (own site) 8.99; Slosh Seltzer (Buttermax) 8.99; Noomo Labs 8.99; Longines Spirit Flyback (Immersive Garden & Reflet Communication) 8.96; ATMOS Lamp (Obys) 8.95; Organimo (Unseen Studio) 8.93. Best in class: UI = Cartier W&W 2024; UX = ATMOS Lamp; Innovation = Active Theory V6; Portfolio = Antoine Wodniack; Agency = Buttermax. Published 18 Feb 2025. — https://www.cssdesignawards.com/blog/2024-website-of-the-year-winners/414/
- **WOTY 2025 = Dropbox Brand (Daybreak Studio), 9.03.** Confirmed. Top 10: Dropbox Brand 9.03; The Symphony Of Vines (Unseen Studio) 8.88; Charles Leclerc (Apart & Uprising) 8.85; The Monolith Project 8.85; **Bruno's Portfolio (Bruno Simon) 8.84**; Exat Typeface 8.83; Merouane Bali Portfolio 8.82; Lacoste Members Experience (Merci-Michel) 8.75; ComPsych Brand Hub (Konpo) 8.74; We are Büro (Bürocratik) 8.73. Best in class: UI = Exat Typeface; UX = Dropbox Brand; Innovation = Merouane Bali; Portfolio = Bruno's Portfolio; Agency = We are Büro. Published 12 Feb 2026. — https://www.cssdesignawards.com/blog/2025-website-of-the-year-winners/430/
- **CSSDA Website of the Day for Cartier W&W 2025, Aether 1, Terminal Industries, Hatom, Bruno's Portfolio:** confirmed as WOTD winners, because each appears in a Website of the Month nominee post whose rule is "Each site is a winner of Website of the Day". Cartier W&W 2025 ("By Immersive Garden, 60fps, Mooders") and **Aether 1 ("By OFF+BRAND.")** in July 2025; Terminal Industries ("By REJOUICE") in August 2025; Hatom in October 2024; Bruno's Portfolio in December 2025. The exact WOTD dates and scores (16 Jul 2025, 8.39; 4 Aug 2025, 8.42) were not on these pages and stay aggregator-level. — https://www.cssdesignawards.com/blog/website-of-the-month-2025-july/420/; https://www.cssdesignawards.com/blog/website-of-the-month-2025-august/421/; https://www.cssdesignawards.com/blog/website-of-the-month-2024-october/405/; https://www.cssdesignawards.com/blog/website-of-the-month-2025-december/425/
- **Hatom = CSSDA Site of the Month and FWA Site of the Month** (beyond the Awwwards SOTD the notes list). Confirmed on the studio's page. — https://immersive-g.com/projects/hatom/

### Webby (Websites & Mobile Sites)
The press releases were read in full but name no winners in these categories (https://www.webbyawards.com/press/press-releases/30th-annual-webby-awards-announce-2026-winners/; https://www.webbyawards.com/press/press-releases/29th-annual-webby-awards-announce-2025-winners/). The entry pages could not be read. Everything below is **still unverified from a full page**; the leads are search snippets of the Webby entry pages or third-party reports.

| Year | Category | Lead (status as the snippet gives it) | Source |
|---|---|---|---|
| 2026 | Best Use of Animation or Motion Graphics | Aether 1 (OFF+BRAND), Webby Winner (unchanged from notes) | https://winners.webbyawards.com/2026/websites-and-mobile-sites/features-design/best-use-of-animation-or-motion-graphics/364444/aether-1 |
| 2026 | Best Visual Design – Aesthetic | Igloo Inc has an entry page in this category; only a third-party blog (Synqro) calls it the winner. Exat Typeface = Nominee, Language Explorer = Honoree. **The earlier note's "won a 2026 Webby" is downgraded to unverified.** | https://winners.webbyawards.com/2026/websites-and-mobile-sites/features-design/best-visual-design-aesthetic/361001/igloo-inc; https://winners.webbyawards.com/2026/websites-and-mobile-sites/features-design/best-visual-design-aesthetic/361593/exat-typeface |
| 2026 | Music (General Desktop & Mobile Sites) | Lady Gaga – A Digital Home for a Pop Icon (Morningview, Commerce-UI, Yung Studio), snippet says Webby Winner and People's Voice; it also has a 2026 entry in Best Mobile Visual Design – Aesthetic | https://winners.webbyawards.com/2026/websites-and-mobile-sites/mobile-features-design/best-mobile-visual-design-aesthetic/374444/lady-gaga--a-digital-home-for-a-pop-icon |
| 2025 | Best Use of Animation or Motion Graphics | LMI: The Vincent van Gogh Experience (OddCommon), snippet says Webby Winner; another snippet calls it People's Voice in Best Visual Design – Aesthetic | https://winners.webbyawards.com/2025/websites-and-mobile-sites/features-design/best-individual-editorial-feature-indbrandorg/336324/lmi-the-vincent-van-gogh-experience |
| 2025 | Best Visual Design – Aesthetic | Jury winner not found; Oura Ring Website (Instrument) = Honoree | https://winners.webbyawards.com/2025/websites-and-mobile-sites/features-design/best-visual-design-aesthetic/323154/oura-ring-website |
| 2025 | Music | RTRFM (by Start) reported as the Webby Winner; Lady Gaga's site took the People's Voice in Music and the Webby in Entertainment; SoundCloud x Billie was a nominee | https://www.outinperth.com/local-community-radio-station-rtrfm-triumphs-at-webby-awards/; https://xpressmag.com.au/rtrfm-website-wins-big-at-global-webby-awards/ |
| 2024 | Best Use of Animation or Motion Graphics | GSAP website (ToyFight), per the studio's own blog; KidSuper World (basement.studio) = People's Voice | https://toyfight.co/news/gsap-wins-2-webbys; https://winners.webbyawards.com/2024/websites-and-mobile-sites/features-design/best-use-of-animation-or-motion-graphics/290817/kidsuper-world-by-basement-studio |
| 2024 | Best Visual Design – Aesthetic | Jury winner not found; Hey Disney! = People's Voice; Labs.google = Honoree | https://www.laughingplace.com/w/entertainment/hey-disney-wins-a-2024-webby-award/; https://winners.webbyawards.com/2024/websites-and-mobile-sites/features-design/best-visual-design-aesthetic/288069/labsgoogle |
| 2024 | Music | Metallica's official site, per Music Ally | https://musically.com/2024/05/14/metallica-youtube-olivia-rodrigo-and-more-win-webby-awards/ |
| 2024–2026 | "Best Use of Sound/Music" (site-level) | No such Websites category surfaced in any search; the music-relevant website category is "Music" | — |

## 3. Case studies: techniques from full pages

**Codrops (tympanus.net) and Awwwards case studies could not be read** (see the table above). That covers DKTON, Ten Years Away, Aether 1, the OFF+BRAND story, Shader.se, Shopify Spring '26, The Sleepers, the Lusion Codrops profile, and the Awwwards case studies for Igloo Inc, David Whyte Experience, Cartier, Siena Film Foundation, Zentry, Bruno Simon and Lusion. Every technique the notes attribute to them **remains snippet-level**. The Lando Norris webgpu.com showcase was also unreadable. What the studio pages do add:

- **David Whyte Experience (Immersive Garden).** Confirmed: "an interactive site narrating his life story through poetry, 3D visuals, and bespoke soundscapes"; "dynamically rendered watercolor paintings representing key moments in Whyte's life, mirroring the fluidity of his poetry"; "Through 3D WebGL visuals and custom sound design". Services listed include "Sound design". Credits: "Mooders." The painter Matthew Phinn, named in the notes, is **not** credited on this page (still unverified). The page's "backstage" view embeds three narration-length MP3 files, each with an SRT subtitle file, and a set of DW clips, which suggests spoken poetry with subtitles; their content was not opened, so this is an inference. — https://immersive-g.com/projects/david-whyte-experience/; https://immersive-g.com/projects/david-whyte-experience/backstage/
- **Hatom (Immersive Garden).** Corrected and sharpened. The notes' "Griffin-mythology content" is, on the studio's page, a single symbolic arc: "The narrative begins with an egg hatching into a griffon, symbolizing Hatom's growth and evolution, leading to a connected ecosystem of planets". It uses "voiceover‑driven discovery" and "immersive sound design". Credits: Aura Productions. Awards: Awwwards SOTD, FWA SOTM, FWA SOTD, CSSDA SOTM, CSSDA SOTD. — https://immersive-g.com/projects/hatom/
- **Omega Clearspace (Immersive Garden).** Confirmed as "a scroll‑based, motion-driven website" with sound design among the services; credits Reflet Communication; Awwwards SOTD, FWA SOTD, CSSDA SOTD. The notes' "wireframe-to-textured morph" and "audio that builds with scroll depth" are not described on this page (still aggregator-level). — https://immersive-g.com/projects/omega-clearspace/
- **Cartier Watches & Wonders 2024 (Immersive Garden, 60fps, Mooders),** the predecessor of the 2025 piece. "A dynamic scroll‑based journey revealing Cartier's iconic timepieces in immersive universes"; "clickable hotspots allowed users to dive deeper"; sound design in the services. CSSDA WOTY 2024 third place and Best UI Site (above). The studio has no public page for the 2025 edition (`/projects/cartier-watches-and-wonders-25/` returns 404, though it is linked internally). — https://immersive-g.com/projects/cartier-watches-and-wonders-24/
- **Lusion.** The About page confirms the studio's award tally (section 1) and describes "one creative production process" across "design, motion, 3D, and technology". It gives no technique detail. — https://lusion.co/about

## Corrections to carry into the report
1. Igloo Inc's 2026 Webby: not verified as a win; only an entry page in Best Visual Design – Aesthetic and a third-party claim.
2. The FWA case URLs in the notes now return 404.
3. Hatom's story is an egg hatching into a griffon with voiceover-driven discovery, not general "Griffin mythology".
4. Zentry's SOTM month is August 2024 (snippet level).
5. Matthew Phinn is not credited on Immersive Garden's David Whyte page.

## Gaps closed
- CSSDA Website of the Year 2024 (Buttermax) and 2025 (Dropbox Brand), with full top-10 lists and best-in-class awards.
- Studio-page confirmation of the David Whyte, Hatom, Omega Clearspace and Cartier 2024 concepts and award lists.

## Gaps still open
- FWA of the Year 2024 and 2025.
- Every Awwwards annual and monthly fact (no page loaded); Feb–Jul 2024 and Jan 2025 SOTMs.
- Webby jury winners in Best Visual Design – Aesthetic for 2024 and 2025, and confirmation of all Webby leads.
- All Codrops and Awwwards case-study techniques.
