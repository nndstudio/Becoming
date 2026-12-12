/* I believe's scripture in the tongue it was first written in (the artist, 2026-12-12: "Use actual Hebrew
   words in the lettering band"; for the New Testament, "Original language"): engraved round the seals of
   the chapter (FaithSeal.tsx). Copied from the texts, never composed: the Hebrew from the Westminster
   Leningrad Codex (Open Scriptures Hebrew Bible), its consonants as written; the Greek from Eberhard
   Nestle's Greek New Testament of 1904 (public domain), in capitals without accents, as the oldest
   manuscripts were written. The King James Version, which he quotes, was translated from a slightly
   different Greek text, so a word may differ. Keyed by the reference as his citation gives it. */

export type Original = { lang: 'he' | 'grc'; text: string }

export const ORIGINALS: Record<string, Original> = {
  '1 John 4:19': { lang: 'grc', text: 'ΗΜΕΙΣ ΑΓΑΠΩΜΕΝ ΟΤΙ ΑΥΤΟΣ ΠΡΩΤΟΣ ΗΓΑΠΗΣΕΝ ΗΜΑΣ' },
  'Romans 5:8': { lang: 'grc', text: 'ΣΥΝΙΣΤΗΣΙΝ ΔΕ ΤΗΝ ΕΑΥΤΟΥ ΑΓΑΠΗΝ ΕΙΣ ΗΜΑΣ Ο ΘΕΟΣ ΟΤΙ ΕΤΙ ΑΜΑΡΤΩΛΩΝ ΟΝΤΩΝ ΗΜΩΝ ΧΡΙΣΤΟΣ ΥΠΕΡ ΗΜΩΝ ΑΠΕΘΑΝΕΝ' },
  'Ephesians 2:8–9': { lang: 'grc', text: 'ΤΗ ΓΑΡ ΧΑΡΙΤΙ ΕΣΤΕ ΣΕΣΩΣΜΕΝΟΙ ΔΙΑ ΠΙΣΤΕΩΣ ΚΑΙ ΤΟΥΤΟ ΟΥΚ ΕΞ ΥΜΩΝ ΘΕΟΥ ΤΟ ΔΩΡΟΝ ΟΥΚ ΕΞ ΕΡΓΩΝ ΙΝΑ ΜΗ ΤΙΣ ΚΑΥΧΗΣΗΤΑΙ' },
  // Hebrew Psalm 34:19 (the KJV numbers it 34:18)
  'Psalm 34:18': { lang: 'he', text: 'קרוב יהוה לנשברי־לב ואת־דכאי־רוח יושיע׃' },
  '2 Corinthians 12:9': { lang: 'grc', text: 'ΚΑΙ ΕΙΡΗΚΕΝ ΜΟΙ ΑΡΚΕΙ ΣΟΙ Η ΧΑΡΙΣ ΜΟΥ Η ΓΑΡ ΔΥΝΑΜΙΣ ΕΝ ΑΣΘΕΝΕΙΑ ΤΕΛΕΙΤΑΙ ΗΔΙΣΤΑ ΟΥΝ ΜΑΛΛΟΝ ΚΑΥΧΗΣΟΜΑΙ ΕΝ ΤΑΙΣ ΑΣΘΕΝΕΙΑΙΣ ΙΝΑ ΕΠΙΣΚΗΝΩΣΗ ΕΠ’ ΕΜΕ Η ΔΥΝΑΜΙΣ ΤΟΥ ΧΡΙΣΤΟΥ' },
  'Matthew 11:28': { lang: 'grc', text: 'ΔΕΥΤΕ ΠΡΟΣ ΜΕ ΠΑΝΤΕΣ ΟΙ ΚΟΠΙΩΝΤΕΣ ΚΑΙ ΠΕΦΟΡΤΙΣΜΕΝΟΙ ΚΑΓΩ ΑΝΑΠΑΥΣΩ ΥΜΑΣ' },
  '1 Samuel 16:7': { lang: 'he', text: 'ויאמר יהוה אל־שמואל אל־תבט אל־מראהו ואל־גבה קומתו כי מאסתיהו כי לא אשר יראה האדם כי האדם יראה לעינים ויהוה יראה ללבב׃' },
  'John 13:35': { lang: 'grc', text: 'ΕΝ ΤΟΥΤΩ ΓΝΩΣΟΝΤΑΙ ΠΑΝΤΕΣ ΟΤΙ ΕΜΟΙ ΜΑΘΗΤΑΙ ΕΣΤΕ ΕΑΝ ΑΓΑΠΗΝ ΕΧΗΤΕ ΕΝ ΑΛΛΗΛΟΙΣ' },
  'Ephesians 4:32': { lang: 'grc', text: 'ΓΙΝΕΣΘΕ ΔΕ ΕΙΣ ΑΛΛΗΛΟΥΣ ΧΡΗΣΤΟΙ ΕΥΣΠΛΑΓΧΝΟΙ ΧΑΡΙΖΟΜΕΝΟΙ ΕΑΥΤΟΙΣ ΚΑΘΩΣ ΚΑΙ Ο ΘΕΟΣ ΕΝ ΧΡΙΣΤΩ ΕΧΑΡΙΣΑΤΟ ΥΜΙΝ' },
  'Colossians 3:23': { lang: 'grc', text: 'Ο ΕΑΝ ΠΟΙΗΤΕ ΕΚ ΨΥΧΗΣ ΕΡΓΑΖΕΣΘΕ ΩΣ ΤΩ ΚΥΡΙΩ ΚΑΙ ΟΥΚ ΑΝΘΡΩΠΟΙΣ' },
  'John 11:25': { lang: 'grc', text: 'ΕΙΠΕΝ ΑΥΤΗ Ο ΙΗΣΟΥΣ ΕΓΩ ΕΙΜΙ Η ΑΝΑΣΤΑΣΙΣ ΚΑΙ Η ΖΩΗ Ο ΠΙΣΤΕΥΩΝ ΕΙΣ ΕΜΕ ΚΑΝ ΑΠΟΘΑΝΗ ΖΗΣΕΤΑΙ' },
  'Romans 8:38–39': { lang: 'grc', text: 'ΠΕΠΕΙΣΜΑΙ ΓΑΡ ΟΤΙ ΟΥΤΕ ΘΑΝΑΤΟΣ ΟΥΤΕ ΖΩΗ ΟΥΤΕ ΑΓΓΕΛΟΙ ΟΥΤΕ ΑΡΧΑΙ ΟΥΤΕ ΕΝΕΣΤΩΤΑ ΟΥΤΕ ΜΕΛΛΟΝΤΑ ΟΥΤΕ ΔΥΝΑΜΕΙΣ ΟΥΤΕ ΥΨΩΜΑ ΟΥΤΕ ΒΑΘΟΣ ΟΥΤΕ ΤΙΣ ΚΤΙΣΙΣ ΕΤΕΡΑ ΔΥΝΗΣΕΤΑΙ ΗΜΑΣ ΧΩΡΙΣΑΙ ΑΠΟ ΤΗΣ ΑΓΑΠΗΣ ΤΟΥ ΘΕΟΥ ΤΗΣ ΕΝ ΧΡΙΣΤΩ ΙΗΣΟΥ ΤΩ ΚΥΡΙΩ ΗΜΩΝ' },
  'Hebrews 13:8': { lang: 'grc', text: 'ΙΗΣΟΥΣ ΧΡΙΣΤΟΣ ΕΧΘΕΣ ΚΑΙ ΣΗΜΕΡΟΝ Ο ΑΥΤΟΣ ΚΑΙ ΕΙΣ ΤΟΥΣ ΑΙΩΝΑΣ' },
}
