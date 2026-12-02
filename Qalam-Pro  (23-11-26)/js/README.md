# Qalam Pro
**Professional Multilingual Desktop Publishing — Urdu • English • Sindhi**
Made by Mrs. Shabnam Naz Lakho

A document editor that runs in the browser (no installation). Plain HTML, CSS and JavaScript.

## 1. Run on your computer
1. Install VS Code and the "Live Server" extension.
2. Open this folder (the one that contains `index.html`) in VS Code.
3. Right-click `index.html` → "Open with Live Server".

No internet is needed except for the page fonts (Google Fonts). If the red bar appears at the bottom, a file is missing or old: it lists the file names.

## 2. Put it online (deploy)
This is a "static site": just files, no server program.
**Netlify (easiest):** go to app.netlify.com/drop and drag the whole `Qalam-Pro` folder onto the page. You get an https address. The file `_headers` is used automatically for extra security rules.
**GitHub Pages:** make a repository, upload all files, Settings → Pages → "Deploy from a branch" → main / root. (GitHub Pages ignores `_headers`; the security rules inside `index.html` still apply.)

**IMPORTANT — your documents do not move by themselves.** Documents, settings, uploaded fonts and "My Templates" are stored inside the browser, **separately for each web address**. The deployed address starts empty.
To move a document: on the old address open it → File → Save a Copy to Computer (.qalam). On the new address: File → Open → "Open a .qalam file from my computer…". Settings and fonts must be set again (fonts embedded in a .qalam file come with it if their licence allows).
Clearing "site data" in the browser deletes the stored documents. Keep `.qalam` backups of important documents.

## 3. What it can do
- **Writing:** Urdu, Sindhi and English in one document (right-to-left and left-to-right), bold/italic/underline/strike, sub/superscript, fonts, sizes 8–96 pt, colours, highlight, character and line spacing, lists, tables, pictures, symbols. Undo/Redo for typing and formatting.
- **Typing:** phonetic typing (separate Urdu and Sindhi rules, correction popup that remembers your choices), floating on-screen keyboards (Urdu, Sindhi, English), option to make your own keyboard type Urdu/Sindhi letters.
- **Pages:** A4, A5, Legal, custom; portrait/landscape; margins; rulers; header, footer, page numbers; page border; columns; zoom 25–200%; page break; add/delete page; real page thumbnails.
- **Tables:** border thickness/style/colour (whole table, row, column or cell), shading, add/delete rows and columns.
- **Pictures:** drag the gold corner or type millimetres, keep shape, quick sizes, alignment.
- **Templates:** 21 ready templates (school, books, newspaper/magazine, invitations/certificate) + your own.
- **Fonts:** searchable library; checks whether a font is really available and whether it has the six Sindhi letters ٻ ڄ ڏ ڳ ڱ ڻ; upload TTF/OTF/WOFF/WOFF2 (licence checked); favourites, recent, pairings.
- **Saving:** `.qalam` files (ZIP with manifest.json + document.html + images + licensed fonts), local storage (IndexedDB), folders, recent, AutoSave, recovery, unsaved-changes warnings, Close Document.
- **Cloud (optional):** Supabase accounts, cloud documents, offline-safe sync that never overwrites a newer cloud version (see section 6).
- **Import:** DOCX, RTF, text. **Export:** PDF (browser "Save as PDF"), DOCX, TXT, Print + Print Preview with page range.
- **Phone/tablet/laptop (responsive):** phones show a one-line title, icon-only quick bar and a ribbon that starts folded (tap a tab to open its tools; they wrap into rows, nothing hides sideways); ☰ menu, ▤ pages drawer, page fits the screen; tablets show all tool groups with titles; short laptop screens use a compact ribbon (double-click a tab to fold it).
- **Settings:** dark/light, animations, defaults for language/font/size/page/margins, AutoSave, keyboard.

## 4. Honest status
**Tested by running real code** (Node and a simulated browser, not a real browser): `.qalam` packing and unpacking incl. fonts and damaged files; phonetic engines; key layouts; OLE container reader; RTF reader; DOCX export XML (text, RTL, tables, borders, pictures, columns, header/footer); HTML cleaning against 21 attack inputs; settings, tables, pictures, close-document, font-licence rules, mobile menu/drawer logic.
**Tested in a real headless Chrome (desktop and phone-sized with touch):** typing, Bold, Urdu phonetic typing, tables and borders, pages flowing onto several pages, Print Preview, save/reload/reopen (IndexedDB), `.qalam` packing, phone menu/drawer/ribbon taps, the docked Urdu keyboard, and a check of 14 screens at 8 screen sizes for anything sticking out sideways.
**Not tested on a real phone or real keyboards/IME:** how everything *looks*, touch behaviour, real printing/PDF output (Nastaliq shaping), Word opening the exported file, phone-keyboard phonetic typing, the cloud (needs your own Supabase project).
**Not available / limits:**
- **InPage `.inp` (text only, first version).** File → Import → InPage reads the Urdu text and paragraphs of an InPage document (Noori Nastaliq text). It was built and checked from ONE real file (a school syllabus), so compare every import with the original. Not imported: fonts, sizes, bold, alignment, tables, pictures, page set-up, headers/footers; text in other fonts (e.g. Sindhi text) is marked ⟦other-font text…⟧; unknown characters are marked ⟦xx⟧; Sindhi letters are not known yet. **Qalam Pro cannot write `.inp` files**: InPage cannot open Qalam Pro documents. Use Export DOCX / TXT / PDF to share.
- Undo does not cover tables/pictures/page-break operations. No merged cells, no picture crop/rotate/wrap, pages cannot be reordered, no tracked changes.
- Fonts are not embedded in PDF/DOCX by Qalam Pro (the browser decides for PDF).
- Very long documents (about 40+ pages) get slower: thumbnails are limited to 40 and Print Preview copies the document for every page.
- Nothing is encrypted in the browser: do not use Qalam Pro for private documents on a shared computer.

## 5. Security notes
- Content from files (Qalam, DOCX, templates, cloud) is cleaned: scripts, event handlers, `javascript:` links, frames, remote images in styles are removed.
- A Content-Security-Policy limits the page to its own scripts. All four libraries are in `js/vendor/` (no internet scripts).
- The Supabase **service_role** key must never be put in this project. The "anon" key is public by design; the database is protected by the Row-Level-Security rules in `supabase-setup.sql`.
- Google Fonts are loaded from Google (Google can see the visitor's address). Remove the Google link in `index.html` to avoid this (fonts then fall back to installed ones).

## 6. Cloud setup (optional; the app works fully without it)
1. Make a free account at supabase.com and a new project.
2. SQL Editor → New query → paste all of `supabase-setup.sql` → Run.
3. Project Settings → API: copy the **Project URL** and the **anon public** key.
4. Paste both into `js/supabase-config.js`, save, reload.
5. After deploying: Authentication → URL Configuration → set your site address as "Site URL".

## 7. Third-party libraries (in `js/vendor/`, licences next to them)
JSZip 3.10.1 (MIT or GPLv3; used under MIT) · mammoth 1.6.0 (BSD-2-Clause) · docx 8.5.0 (MIT) · @supabase/supabase-js 2.45.0 (MIT).

## 8. Check list for a phone (after deploying)
Open the https address on the phone → page fits the screen → ☰ menu → ▤ pages drawer → Home tab tap twice (ribbon folds) → Tools → On-screen Keyboard → type Urdu → Insert picture and resize with the gold corner → Save, then File → Save a Copy to Computer → open it again.
