# TMASI work log

Everything done and fixed for TMASI Global (tmasi.net), newest first. Kept from day one
so the report and email at the end are complete and exact.

How entries are written: one line per change, the page or URL, what it was before and
after, and how it was checked. Words on the site are never changed unless Mohamed says so.

## 2026-11-19

### Chat opens WhatsApp the moment the visitor taps "Send my request" (live)
- Before: the chat tried to open WhatsApp only after its 3-second "sending" animation, so phones blocked it as a pop-up (iPhone always) and the visitor had to find the WhatsApp button.
- Now: WhatsApp opens inside the visitor's tap, with the whole request already written to +382 68 939 565. The visitor taps Send in WhatsApp once; WhatsApp never lets a website send for them. The email request now survives the switch to the WhatsApp app (keepalive).
- Checked on the live site at phone (390) and desktop (1280) size: WhatsApp opens about half a second after the tap with the message filled in, the email request goes out, the done screen keeps the WhatsApp button as a fallback. Live build v3-live-build-7; backup of the 488 replaced files and a one-step rollback in `tmasi-live/whatsapp-2026-11-19/`.

### Chat lead emails: new design, sent from no-reply@tmasi.net (live)
- The chat email now uses design "C · Lead card", Mohamed's pick from three canvas options (https://claude.ai/artifact/PiDCHqxK5RnAx9sZwVPvYn): "Medical assistance" with the TMASI logo, a generated Red Sea resort terrace image, "New medical assistance request", date and time, "Reply on WhatsApp" and "Call" buttons, a red priority strip, a patient card (initial, name, location, hotel) with every chat answer, and a footer with tmasi.net and the social links. Words approved by Mohamed. Images served from tmasi.net/img/email/.
- Sender is "TMASI Website" <no-reply@tmasi.net>. GoDaddy's mail relay is already allowed in tmasi.net's SPF record, so with tmasi.net as the return address the email passes SPF for tmasi.net. Mohamed's Gmail tests landed in the Inbox.
- Fixed on the way: Outlook merged the chat lines ("We removed extra line breaks"); the email now has a text part and an HTML part. Long HTML lines were refused by the relay; both parts are now encoded so no line is too long.
- Contact and quote forms unchanged (marketing.hcig@gmail.com only).
- Open: TMASI to mark no-reply@tmasi.net as never block in adriatic@ and operation@; tmasi.net has no DMARC record yet (needs DNS access).

## 2026-11-18

### Website emails now reach the TMASI inboxes (live)
- Reason they did not: on the GoDaddy hosting (cPanel), Email Routing for tmasi.net was "Local Mail Exchanger". So every email the website sent to an @tmasi.net address was kept on the hosting server and never went to Microsoft 365, where the real TMASI inboxes are. Gmail and healthcareig.com are outside, so they got their copies.
- Same cause before the new site: the old contact form mailed operation@tmasi.net, and 137 of those messages sit unread in an old mailbox on the hosting server (newest Dec 2025, the newest ones are spam).
- Fixed: Email Routing for tmasi.net set to "Remote Mail Exchanger" (checked after a reload). Safe: all outside mail to @tmasi.net already goes to Microsoft 365, and nobody has read or sent mail in the old cPanel mailboxes since Sep 2023. Nothing was deleted; the old setting is one click away.
- The chat emails four inboxes: marketing@healthcareig.com, marketing.hcig@gmail.com, adriatic@tmasi.net and operation@tmasi.net (singular, Mohamed's answer; was operations@). The contact and quote forms stay as they were, marketing.hcig@gmail.com only (they were briefly set to all four, then put back the same day on Mohamed's order: only the chat was in scope).
- Why the old operation@ mailbox stopped in Dec 2025: on 7 Dec 2025 the site's send.php was changed to mail marketing.hcig@gmail.com only, so nothing went to operation@ after 6 Dec.
- Missed and resent: the 18 Nov chat request (Mohamed forwarded it from Gmail) and the 13 Nov contact message from Dr Mohamed Ghounem, Mama Center (partnership). That one had reached nobody: GoDaddy's server-wide outgoing spam scanner blocked it on 13 Nov and again on the first resend. Sent word for word through the chat email path on 18 Nov, accepted, no bounce. The three October messages that scanner blocked were darknet spam; not resent. There are no mail filters in the TMASI cPanel itself.
- Checked: the new send.php on the server is identical to the reviewed file and answers; one labelled test request sent through the chat path. Backup and one-step rollback in `tmasi-live/mail-fix-2026-11-18/`.

## 2026-11-12

### Guest reviews and the Sofia assistance chat (live on tmasi.net)
- New section "What Our Guests Say" under the trust section on the home page, in all four languages: the nine reviews from the guest satisfaction form, word for word, names and countries as sent. Each card has a blue "Verified guest" mark and the guest's country flag; a row of flags under the heading ends in a "+". The rows drift slowly and stop under the mouse; a card opens the full review.
- The Jotform chat is gone. In its place is Sofia, TMASI's own assistance chat, bottom right: Mohamed's intake questions (who needs help, patient name, location, kind of assistance, insurance and insurer, phone), consent, then the request opens in WhatsApp to +382 68 939 565, ready to send. Urgent and cruise ship cases are marked at the top of the message.
- Each request is also emailed at once to marketing@healthcareig.com, marketing.hcig@gmail.com, adriatic@tmasi.net and operations@tmasi.net. The quote and contact forms are unchanged.
- Designed on a canvas first (three review designs, three chat designs); Mohamed picked, then removed the emergency line and the pause button and added the flags. Checked on desktop and two phone sizes before and after going live. Every replaced file was backed up first and a one-step rollback is ready.

## 2026-11-10

### Phone titles keep every word whole (live)
- Page titles on phones no longer split a word ("CHAL-LENGES" on the ITIC article, his ask). A title whose longest word cannot fit the line gets a smaller size instead; only the German "Versicherungsunterstützung" page uses it.
- Fixed at the same time: the German services page ran 40px past a phone screen (a long German word widened the card grid).
- Checked: every page with a title band in four languages at 320, 360 and 390px, no split word, no sideways scroll, nothing cut off; all 750 files on tmasi.net identical to the build. Backup and rollback in `tmasi-live/fix-titles-2026-11-10/`.

### New article live: "TMASI Global at ITIC 2026: Addressing the Real Challenges of International Medical Assistance"
- Live on tmasi.net in English, German, Polish and Spanish: `/blog/itic-global-2026-medical-assistance-challenges/` and its three translations. First on every blog page and in the home news.
- English text is Mohamed's word for word (only the dash in "1-5 November" made a plain hyphen). German, Polish and Spanish: Gemini first drafts, checked and corrected by Claude.
- Three ITIC Istanbul photos added as WebP (conference entrance, networking, Istanbul cultural evening) with descriptive alt text, plus a 1200 x 630 share image for LinkedIn, Facebook and WhatsApp previews.
- SEO from the recommendation pack he sent: title "TMASI Global at ITIC 2026: Medical Assistance Challenges", meta description, share title and description, publish date and "News & Events" section for Google. Sitemap updated.
- Checked: all four pages and blog lists 200 on tmasi.net, every uploaded file identical to the build, phone (360, 390) and desktop, no console errors, analytics running. Backup of the 466 replaced files and a one-step rollback kept in `tmasi-live/news7-2026-11-10/`.

## 2026-10-16

### v3 live on tmasi.net
- tmasi.net now runs v3 in English, German, Polish and Spanish (76 pages), at Mohamed's go. Checked after the switch: every sitemap page answers 200, every old address 301s once to its new page, www and http go to https://tmasi.net, missing pages show the 404 page.
- Old addresses redirected: news posts `/blog/news1-6.php` (and `/es/blog/`), the root `/news1-4.php` copies, the doctor pages in all four languages (to About in that language), and the old unlinked `.php` pages to their nearest page.
- Analytics carried over from the old site: Google Tag Manager GTM-PN6F2FFK, Google tags G-905JHCMETP and GT-MJKDN68P (now loaded once, the old site loaded it twice), Yandex Metrica 110788743.
- Kept working where they were: the partnerships page `part.php`, `send.php` (the quote form now posts to it and reads its reply), the presentation files and the Google verification file.
- Old site moved whole into a private folder on the server (`old-site-2026-10-16`, outside public_html). Rollback is one prepared step (`tmasi-live/golive-2026-10-16/rollback.sftp`). Old `.htaccess` kept as `htaccess.live`.
- New on the home: the trust section "BEYOND ASSISTANCE. BUILT ON TRUST." with ten real case photos (consent confirmed by Mohamed).
- Fixed after the live check: Polish page-data files answered 500 (the host ran any ".pl." file name as a Perl script), and the router quick-checks (HEAD) failed on a compressed answer. Both fixed in `.htaccess`; Polish files now 200.
- Fixed: Yandex Metrica did not start (its script id clashed with the ym function); all pages re-uploaded with the fix.
- Still open: Search Console access (from Pulse) to watch the moved news pages.

## 2026-09-26

### Set up
- Server access (SSH) to tmasi.net set up. The server accepts our key. Login waits on one local step by Mohamed.
- TMASI added to HCIG Work with two projects, urgent edits and website v3: https://hcig-passport.vercel.app/tmasi
- v3 spec drafted: `specs/008-tmasi-website/spec.md`
- Mohamed's news folder: `tmasi sponsor\` (text and photos for each post).

### Found on the live site (all 25 sitemap pages, desktop and phone)
- Favicon and share image (og:image) both point to `/img/logo.jpg`, which does not exist (404). No icon in browser tabs, no picture when a link is shared. Five pages have no icon tag at all.
- `www.tmasi.net` answers as a second copy of the site instead of redirecting.
- No canonical and no hreflang on any page.
- Every page is marked as English, including the German, Polish and Spanish pages.
- German titles on the Polish home, Polish about and Spanish about pages. Left as they are, by decision.
- `/pl/uslugi/` is listed in the sitemap and returns 404.
- The sitemap uses the wrong format header, and the news posts are not listed in it.
- Most pages have no H1.
- The Google tag loads twice on every page.
- The German and Polish blogs do not exist (404). News exists in English and Spanish only.
- On phones the Sofia chat opens by itself over the whole screen. Left as it is, by decision.
- Text alignment is mixed across sections (hero left, headings centred, lists left).
- The world map image is 800 x 421 px, stretched across the full screen, so it looks soft. Its Germany pin sits over Central Asia and its UAE pin over South East Asia.
- The logo on the site is a blurry raster picture (1185 x 569, JPEG artefacts).
- The brand guideline PDF is 30 flat slide pictures (1920 x 1080 each) with no vector logo. Its logo is no sharper than the site's. A sharp logo needs the original file (on the server, or from Mohamed's manager) or a faithful vector redraw.

### Security review
- The hosting account was reviewed on 2026-09-26. Findings are kept privately (not in this public log) and were shared with Mohamed. Nothing was changed.
- A full backup of the site folder was downloaded before any change.

### Decided with Mohamed
- Every word stays exactly as written. Content changes only when Mohamed brings new ideas.
- Fix every UI and UX issue found on the live site. Words untouched.
- Centre the About Us lines.
- New news posts come from the folder Mohamed fills, published in all four languages. We translate, a native speaker checks.
- Technical fixes ship once SSH works. Titles stay untouched.
- Edits go straight to the live site after a server backup, with before and after screenshots.
- The Sofia chat stays as it is.
- The dark world map stays. Mohamed chose the original map image over the rebuilt one (2026-09-26).
- We own the site now. The "Powered by Pulse Marketing" credit stays, better styled.
- Mohamed approves TMASI changes alone.
- v3 is a complete new design and rebuild, with keyword planning, SEO and AEO.
- World map: rebuilt sharp, same dark look and labels, each pin on its real country (Gemini and Nano Banana allowed).
- Favicon: the original logo's arch mark, in every size browsers and phones need.
- Share image: the best we can make now. Mohamed's graphic designer makes the final one later.
- Logo: the original file from the server if it exists, otherwise from the brand guideline PDF, until Mohamed gets the original from his manager.
- Live site: finished images only, never placeholders. v3: labelled design slots with sizes for the graphic designer, Reham.
- The website is the single source of truth for TMASI facts.
- Clear typos on the live site are fixed, each one logged here with before and after.
- Keyword research: free Google tools plus Mohamed's Semrush free account, through Chrome.
- Analytics: Mohamed asks Pulse for access to the current Analytics, Tag Manager and Search Console. No tag changes until then.
- Domain and DNS are held by someone at TMASI.
- Two new posts received and in Mohamed's folder `tmasi sponsor\`, text checked word for word against his message: the Hansa Medica Group partnership at the Grand Egyptian Museum (card date "June 2026") and the ITIC Global 2026 Istanbul sponsorship (card date "October 2026"). Photos arrived the same day: four for the Hansa Medica post (the ambulance at the Grand Egyptian Museum, the team at the entrance, equipment), one ITIC sponsor banner.
- Found: the ITIC banner and the conference site say 1 to 5 November 2026, but the post's dateline says "October 2026". Mohamed decided: keep the text exactly as written, even if it is wrong.
- No floating WhatsApp button: the Sofia assistant already sits on the right.
- Content rule, final wording: the text stays even where it looks wrong; only grammar, punctuation and styling fixes that keep the same words and meaning, each logged here.
- News goes live in English first; German, Polish and Spanish follow after a native speaker's check.
- Order of work: the urgent edits first, news included; then v3 with its full plan.
- v3 spec approved by Mohamed.
- Three stages (Mohamed, 2026-09-26): urgent edits; **v2** = the same design, colours and feeling, fully improved with new CSS (ui-ux-pro-max), every word kept; **v3** = a complete new design from the brand guideline with its full plan. Order: v2 first, then v3.
- v2 is reviewed at tmasi.net/?preview=2 (hidden from Google), home first, then every page and language. Gemini builds it, Claude reviews and deploys.
- Security items: the urgent edits and the v3 plan come first; Mohamed informs his managers before any security change. Details kept privately.
- v3: partners first; the world map hero as on the original site, made sharp; light pages with the dark map and footer; all-teal buttons; Big Noodle Titling headlines (Mohamed has permission); a page per service group and per office; today's titles kept except wrong-language ones; EN, DE, PL, ES plus FR, IT, CS; one footer line for HCIG; a logo row of only the organisations the site names; news only, keyword articles later.

### Done, not yet on the live site
- Spanish, German and Polish drafts of both news posts made: first draft by Gemini, reviewed by Claude (grammar only: Spanish "se enorgullece de", "cuando sean necesarios", "sin fisuras"; German commas and one compound). Saved in `tmasi sponsor\translations\`. Waiting for a native speaker's check.

### Fixed on the live site (2026-09-26, each file backed up on the server first under `~/backups/batch1-technical-news/`)
- `www.tmasi.net` now redirects to `tmasi.net` (one address for the whole site).
- Canonical and hreflang (EN, DE, PL, ES) added to 36 pages, so Google can tell the languages apart.
- Each page now declares its real language (German, Polish and Spanish pages were marked English).
- Favicon added in every size (tab icon, phone home screen), from the original logo mark.
- Share image fixed on every page: a branded image for main pages, each post's own photo for news, each doctor's photo for the leadership pages. Share addresses corrected (they pointed to old or placeholder addresses).
- Broken image links in the structured data fixed (logo and doctor photos pointed to files that do not exist).
- One H1 heading per page. Where a page had none, its first heading became the H1 with its look unchanged.
- The Google tags no longer load twice on the four home pages.
- Sitemap rebuilt: correct format, 27 addresses, no broken link, new posts included.
- `/pl/uslugi/` (404) now redirects to the real Polish services page. 11 old duplicate pages (about.php, servises.php, news1-4.php and others) now redirect to their current pages.
- "Your Care. One Call Away." now sits on the left, in line with the lines under it (desktop and phone).
- Service cards: the picture always sits above the heading, centred. Fixes "TRAVEL / ASSISTANCE SERVICES" breaking beside the picture.
- Two new English news posts live, first on the blog, word for word from Mohamed's text: ITIC Global 2026 Istanbul sponsorship (/blog/news6.php, "October 2026") and the Hansa Medica Group partnership at the Grand Egyptian Museum (/blog/news5.php, "June 2026", 4 photos). Styled like the older posts: key names in bold, a lead paragraph, a subheading-style dateline, a quote block for the closing line.
- World map: a sharp new map with every pin on its real country went live, then was switched back to the original map at Mohamed's request the same day. The new map files stay on the server, unused (`img/map-2026.jpg`, `img/mapmob-2026.jpg`).
- Checked after deploy: all 27 sitemap addresses answer 200; language, canonical, hreflang, H1, favicon and share image verified in each live page.

## 2026-09-27

### Fixed on the live site
- Latest news image updated: The hero and card image for the newest post (/blog/news6.php, ITIC Global 2026 Istanbul) replaced with `1.jpeg` from `tmasi sponsor/news 2 image/`. The previous server file was backed up locally (`tmasi-live/itic-global-2026-istanbul-old-server.jpg`). Optimized to 193.5 KB (1280x1280 progressive JPEG) and deployed over SFTP to `public_html/blog/img/itic-global-2026-istanbul.jpg`. Verified live with HTTP 200 on both the image and article page.
- Blog card dimensions and layout upgraded: All 6 cards now feature uniform widths, identical 220px image crops, and full fill width and height without letterboxing. The first card (Istanbul) uses full cover to match the grid. All cards show metadata formatted as "City, Country · Month Year" with teal accent badges, 2-line clamped titles, 3-line clamped excerpts, and aligned buttons.
- "Your Care. One Call Away." centered on one line across desktop and mobile versions.
- "TMASI Global: Core Values" heading made fully responsive: On desktop it renders on one clean line (`TMASI GLOBAL: CORE VALUES`). On mobile it separates cleanly into two balanced lines (`TMASI GLOBAL` and `CORE VALUES`) at 26px font size with no dangling punctuation.
- Removed legacy 200px width constraint on `.center` headings in `stylesmob.css` so mobile section headings wrap naturally across the site.
- Cleaned character encodings and replaced em/en dashes with dots, colons, and full stops across home page templates.
- Desktop container centering: Resolved alignment on `.section-about.perv` where flex container left `.about-content.ctd` offset by 200px. With `justify-content: center` and auto margins, "Your Care. One Call Away." aligns with "ABOUT US" with zero pixel deviation.
- Mobile heading alignment across all home sections:
  - Slogan ("TMASI Global: Where RELAX & ENJOY Is All You Need to Do.") breaks into 3 balanced lines with no dangling words and symmetric padding.
  - "Our Mission & Vision" styled at 24px so it displays on one bold, centered line on mobile.
  - "Why Choose TMASI Global?" breaks cleanly into two balanced lines ("Why Choose" / "TMASI Global?") on mobile, remaining on one line on desktop.
  - "Our Services" subtitle ("One Call, Endless Support: TMASI Global Has You Covered.") formatted as two centered, balanced lines.
- Changes backed up to server backup directory `backups/layout-2026-09-27/` and deployed live via SFTP. Verified on production with HTTP 200 and Playwright visual checks.


## 2026-09-28

### Website v3 (preview only, not on the live site)
- Home redesigned by agy: services as a card grid with a details window, two-column phone grids for About and Core Values, "Show More" on Mission & Vision.
- Checked word for word against the live site: 63 of 135 text pieces were not on it. All restored:
  - Office phones and emails were invented (e.g. +1 212 555 1234, @tmasiglobal.com). Now the five real offices from the live footer, with @tmasi.net emails.
  - Head office showed Cairo and Spain showed Madrid. Now Airport Road, Hurghada and Barcelona, as on the live site.
  - Every service text had been rewritten. Now the six live service groups with every live item and sentence.
  - Three made-up news posts replaced by the three newest real posts.
  - Menu labels, "CALL THE TEAM", footer links and footer contact now use the live wording. Pulse Marketing credit added back.
- Real Facebook, Instagram and LinkedIn icons in the header and footer (Twitter removed: TMASI has none).
- Favicon: the one live on tmasi.net.
- Kept on Mohamed's approval: the stat labels (Cases handled, Medical repatriations, Operational desk, Global hubs) and the "Ready to partner with TMASI Global?" band. The band's button now emails info@tmasi.net.
- Found on the live site, left as it is: the footer lists the Germany office as +49 170 9350490 / germany@tmasi.net, the contacts page as +49 1768 744 7551 / bc@tmasi.net.
- Home design pass for a calm, premium feel (words unchanged): one spacing system and one heading style for every section, hairline dividers instead of heavy shadows, soft grey and white sections in turn. Removed the moving background decoration (sliding text, floating crosses, spinning circles, flying plane). Core Values as open columns, the five "Why Choose" points in one row, the five offices in one panel, calmer news cards. "Our Mission & Vision" heading restored as on the live site; "Show More" now reveals the full live paragraphs instead of cut sentences. Visitors who ask for less motion get no entrance animations.
- Request My Free Quote added to the v3 home (preview only), right after Our Services: the live heading, paragraph and eight fields, word for word. A REQUEST A QUOTE button opens the form in place; the hero REQUEST A QUOTE button takes visitors there. A second Request a Quote button sits beside Get in Touch in the last band and opens the same form in a pop-up. Requests go to the same email handler as the live form; after sending, a thank-you with a handshake.
- The Sofia assistant (Jotform AI agent) added to v3, bottom right, the same as on the live site.
- Every CALL THE TEAM button opens WhatsApp (https://wa.me/201206788566), as Mohamed asked.
- Every page now built in English, German, Polish and Spanish (preview only): About, the two leaders, Services and its five groups, Contact and the five offices, the news list and each news post. All words are the live site's own, taken from each language's live pages. The language switcher opens the same page in the other language. Each page has a clean address.
- Menu links now open the new page at the top. Before, a click could land at the bottom, on the footer.
- Pages whose live title is in another language (Polish home, about, services and contact; Spanish about and blog) now take their own heading as title.
- News posts show their main picture whole, as on the live site. The Istanbul ITIC poster was cut to a wide frame before. Each post shows its own first picture behind its title, softened so a poster's text does not read through.
- Search and AI-answer setup for every v3 page (preview only, all still hidden from Google): the live site's own share picture (the TMASI logo card) on every page, and on news and leader pages their own photo, as on the live site. Every page now has its address on tmasi.net, its links to the same page in the other three languages, and a machine-readable description of TMASI (offices, phones, services, leaders, news). A sitemap, a robots file and an llms.txt page for AI assistants are generated on every build.
- Descriptions that the live site left in the wrong language (German on Polish pages, English on Spanish posts and on the leader pages) now use the page's own words. The English news post about the Egypt agreement carried the About page's title on the live site; it now uses its own headline.

## 2026-09-29

### Fixed on the live site
- Spanish home (https://tmasi.net/es/), "Elite Medical Concierge Services" card: a stray web address shown as text before the card title was removed. The card now has the same line break as the English, German and Polish pages. Server copy of the old file kept under `~/backups/2026-09-29-es-stray-address/`. Checked live: the text is gone, the card title sits under the photo like the other cards. Before and after screenshots taken.

### Security clean-up
- Server security clean-up started on Mohamed's order. Details are kept privately (not in this public log) and were shared with Mohamed. Nothing was deleted except empty folders; everything else removed from the website was moved to a private folder on the server and can be put back.
- 2026-09-30: clean-up finished and the site protected (browser security headers, no downloads of backup, log or hidden files, no scripts allowed in the image, style and script folders). Every page, picture, style and script checked afterwards: all load. Details kept privately.

## 2026-10-01

### Website v4 (planning only, nothing built)
- v4 started: a from-scratch remake of the home for partners (insurers, assistance companies, hotels, tour operators), with a 3D Earth in the hero where the five offices (Egypt, Germany, Spain, UAE, USA) light up and connect. Every word stays exactly as on v3.
- Decided with Mohamed in six question rounds: home only, English only, v3 kept online as the fallback, desktop and phone each get their own design of the same idea with real 3D on phones, the globe's look and motion picked on a design canvas, new images, short video loops and one film, a 3D icon set, partner logos, both buttons equal.
- Spec written and approved: `specs/009-tmasi-v4/spec.md`.

## 2026-10-04

### Website v4 (preview work only, nothing on the live site)
- New app `tmasi-v4/` set up next to v3. Its words come only from the v3 English text through a word check that fails the build on any sentence that is not TMASI's own.
- 3D globe built: TMASI's five offices (Hurghada, Munich, Barcelona, Dubai, Florida) placed from the site's own addresses, checked on OpenStreetMap. Arcs leave Egypt one by one. Aircraft modelled on the plane in the TMASI logo fly each route.
- Hero design board for Mohamed's picks: four globe looks, three motions, three desktop layouts, the phone design with real 3D, light and dark, two headline fonts.

## 2026-10-07

### Website v6 (decision and spec only, nothing built, nothing online)
- On Mohamed's order all v4 and v5 design work stopped ("be real, not animated", "not childish") and everything was reviewed again: the v4 spec and code, the v5 plan, his films and images, every photo the site holds.
- Decided with Mohamed: v6 is the one final site. It starts from v3's pages and words, at its own new preview address `/tmasi/v6`, with v3 untouched. Its message is his: medical + tourism + vacation = medical tourism, shown with real photos and his three films. No 3D globe. The hero is one full-width film; the hubs map planes fly in once, then rest; no group mention for now; the word "accredited" is not used.
- Decision doc: "TMASI v6: The Final Website". Spec written for his approval: `specs/010-tmasi-v6/spec.md`. v4 (`specs/009-tmasi-v4`) closes on that approval.
