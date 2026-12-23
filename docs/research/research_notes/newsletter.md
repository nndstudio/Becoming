# The newsletter: sign-up (2026-12-23)

**His words:** "a section for a newsletter for updates on the website where people can sign up", later sent "from the
website that are auto generated through the app"; then "I'm using email lite for newsletters on nnart.co - could we do the
same here so send out weekly or bi weekly newsletters". "Email lite" is read as MailerLite, which nnart.co uses.

## What was found
- nnart.co's sign-up is live with double opt-in on his own server, then MailerLite; its letter goes out on Fridays.
- MailerLite: `POST /subscribers` adds or updates and puts the address in groups; `resubscribe: true` is needed for someone
  who had left (https://developers.mailerlite.com/api/subscribers). Leaving in MailerLite is for the whole account, so a
  person who leaves BECOMING's letter also leaves nnart.co's, unless preference pages are set up: to tell him.
- Free plan: said by others to be 250 people and 2,500 emails a month since June 2026; not confirmed by MailerLite's page.
- US law (CAN-SPAM): a postal address and a way to leave in every letter. DreamHost: 200 recipients an hour by PHP mail.

## How it was checked
Every state pictured against the approved boards at 440 x 830, 390 x 664 and 1440 x 900 in Chromium (touch and mouse) and
WebKitGTK; the site's own build against `letter.php` under `php -S`, with a stand-in for sendmail and for MailerLite:
unfinished addresses, no network, a wrong answer, a double send (one email), the hourly limits, yes while MailerLite is
down (kept, handed over at the next yes), a wrong link. Not tried: a real email, his real account, a real iPhone.

## Before it goes live
1. A group for BECOMING in his MailerLite account (at his word) and its number.
2. `becoming-private/config.php` beside the site: `mailerlite_group`, and the key if nnart.co's is not to be shared.
3. After the upload: one real sign-up, and that the CDN does not keep `letter.php?yes=` answers.
