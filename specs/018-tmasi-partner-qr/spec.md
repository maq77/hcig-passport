# Feature Specification: TMASI Partner QR Maker

**Feature Branch**: `018-tmasi-partner-qr`

**Created**: 2026-11-22

**Status**: approved
**Approved**: 2026-11-22 by Mohamed ("Approve spec as written"). Later the same day he approved board B v13 (Colour, Shape, QR and phone previews with Studio motion, C's Overview, Pause, Log out, search) and the Log in board with its words. Same first round: look **B. Partner Wallet**; WhatsApp message "TMASI MEDICAL ASSISTANCE REQUEST" / "REF: P001" approved as is; every new word on the canvas approved, including the print card line "Scan to message TMASI on WhatsApp".

**Canvas (the design source of truth)**: https://claude.ai/artifact/3RKL1NVTYcvTBthrd4aJhQ (board "B. Partner Wallet", desktop and phone; client page; print kit)

**Study and plan (approved 2026-11-22)**: `C:\Users\maqmo\.claude\plans\elegant-honking-flurry-of-f53a3d43-4ea9-4f04-823c-338056e1df71.md`

**Input**: His words, 2026-11-22: "i want to make QR code generator local for us to generate QR for partner ,, it should open whatsapp prefilled message with Partner code so that we know it came from our partner".

The brief he pasted (from TMASI Balkan): "I need to create a unique QR code for each TMASI Balkan partner, linked directly to our WhatsApp number. Each QR code should open WhatsApp with a pre-filled message containing the partner's unique referral code (e.g. REF: P001). We only need to identify which partner each incoming patient comes from and record the actual medical cases."

Then: "i want cookie to store code of partner too , and whatsapp opens and prefils message and attach customer/clients to partner code so we know where it came from ... great ui and ux for QR code generator ... loading state and loading animation and motion graphic for QR Maker ... make great backend for it so we could probalblly know who clients came from ... we already have analytics system ... we will keep taht later ... work on this QR maker as separate entity and system , and be awrae of scalaility". And: "i want to link it to our chatbot sofia we made so it knows and record cases". And: "so now we have two ways, one on that opens tmasi website , and other that opens tmasi balkan whatsapp with prefilled message ... i want default and what i was asked about which is QR for every partner with prefilled message of the partners code ... fields for partner name and partner code as optional or auto genrated , and then button to geenrate QR/link".

**His decisions (question rounds, 2026-11-22)**

| Topic | His answer |
|---|---|
| Where it lives | A private admin on tmasi.net ("local" means our own tool, not a public QR service) |
| What the printed QR holds | A counted TMASI link that opens WhatsApp (default) or the website |
| WhatsApp number | +382 68 939 565, the TMASI Balkan (Adriatic) number Sofia already uses |
| Look | Three looks on the design canvas first (A Studio, B Partner Wallet, C Command Center); he picks there |
| Message | "as it was before": Sofia's own first line plus the partner code. More words only with his yes |
| Which partner gets the client | "based on conversion": the partner whose code came with the conversion that became a recorded medical case |
| Case details | Status pipeline, client name and phone (Sofia already collects name and phone) |
| Sofia | Knows the partner code, adds it to her WhatsApp message and her email, records the case |
| Users | One login, his. He generates every QR and hands it to the partner |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Generate a partner's WhatsApp QR (Priority: P1)

He types a partner's name, leaves the code empty (or types his own), keeps "TMASI Balkan WhatsApp" selected and presses "Generate QR / link". The QR builds itself on screen with motion, and he gets the link, a copy button, image files and a print card to hand to the partner.

**Why this priority**: This is exactly what TMASI Balkan asked for. Without it nothing else matters.

**Independent Test**: Generate a QR for a test partner, scan it with a phone: WhatsApp opens on the TMASI Balkan number with the prefilled message carrying that partner's code.

**Acceptance Scenarios**:

1. **Given** no partners exist, **When** he enters "Hotel Test" with an empty code and presses Generate, **Then** the partner gets code P001, the QR appears with the build animation, and the link, copy, image and print options appear.
2. **Given** P001 exists, **When** he generates another partner with an empty code, **Then** it gets P002.
3. **Given** he types a code that is already used, **When** he is still typing, **Then** "already used" shows before he presses Generate, and Generate does not create a duplicate.
4. **Given** a generated WhatsApp QR, **When** a phone scans it, **Then** WhatsApp opens a chat with +382 68 939 565 with the message "TMASI MEDICAL ASSISTANCE REQUEST" and "REF: P001" prefilled.
5. **Given** a generated QR, **When** he downloads it, **Then** the file scans correctly (the tool checks this before allowing the download).

---

### User Story 2 - Know which partner each scan and case came from (Priority: P1)

Every scan is recorded against its partner. When a client's WhatsApp message arrives with a REF code, he pastes it into Cases; the partner is picked from the code and he adds the client's name and phone. He moves each case through its stages up to Treated.

**Why this priority**: The brief's purpose: "identify which partner each incoming patient comes from and record the actual medical cases."

**Independent Test**: Scan a test QR twice, paste a sample message with "REF: P001", create the case, move it to Treated; the partner's numbers show 2 scans, 1 case, 1 treated.

**Acceptance Scenarios**:

1. **Given** a scan of P001's QR, **When** he opens the overview, **Then** P001 shows one more scan with its time, phone type and which way (WhatsApp or website).
2. **Given** a pasted WhatsApp message containing "REF: P001", **When** he starts a new case from it, **Then** P001 is selected as the partner automatically.
3. **Given** a pasted message with no REF code, **When** he starts a new case, **Then** the screen shows the recent scans so he can choose the partner or leave it as Direct.
4. **Given** a case, **When** he moves it from Enquiry to Treated, **Then** every stage change is kept with its date.
5. **Given** several partners, **When** he opens the overview, **Then** partners are ranked by recorded cases first, then by scans.

---

### User Story 3 - Sofia knows the partner and records the case herself (Priority: P2)

A client who arrived through a partner (by the website QR, or after scanning the WhatsApp QR on the same phone) chats with Sofia on tmasi.net. Sofia's WhatsApp message and her email to the team carry "REF: P001", and the case is saved in the QR Maker with the client's name and phone, without anyone typing it.

**Why this priority**: His ask: "link it to our chatbot sofia ... so it knows and record cases". It saves manual work for every website case.

**Independent Test**: Open the website QR link of P001, complete Sofia's questions: the WhatsApp message and the team email both show "REF: P001", and a new Enquiry case for P001 appears in the QR Maker with the name and phone given.

**Acceptance Scenarios**:

1. **Given** a visitor who came through P001's link within the last 90 days, **When** Sofia builds her WhatsApp message, **Then** it contains the line "REF: P001" under its first line.
2. **Given** the same visitor, **When** Sofia sends her email copy, **Then** the team email shows "REF: P001".
3. **Given** the same visitor, **When** Sofia's request is sent, **Then** a case is recorded with the client's name, phone, location, assistance needed, partner P001 and status Enquiry.
4. **Given** a visitor with no partner code, **When** they use Sofia, **Then** Sofia behaves exactly as today and the case is recorded as Direct.
5. **Given** saving the case fails, **When** Sofia sends, **Then** the email to the team still goes out.

---

### User Story 4 - Generate a partner's website QR (Priority: P2)

For the same partner he switches "Opens" to "tmasi.net website" and gets a second QR. Scanning it opens the tmasi.net home page and remembers the partner for 90 days.

**Why this priority**: The second way he named. It feeds Sofia's partner knowledge.

**Independent Test**: Scan the website QR of P001: tmasi.net opens, the scan is counted, and Sofia then carries P001.

**Acceptance Scenarios**:

1. **Given** a generated partner, **When** he switches to "tmasi.net website" after generating, **Then** the website QR of the same partner appears without retyping anything.
2. **Given** a scan of the website QR, **When** tmasi.net opens, **Then** the scan is counted for the partner and the partner is remembered on that phone for 90 days.

---

### User Story 5 - A QR Maker that feels premium (Priority: P2)

The tool has a clear look chosen on the canvas, deliberate loading states, a QR build animation, and works at phone and desktop width.

**Why this priority**: He asked for great UI and UX, loading states, loading animation and motion graphics.

**Independent Test**: Use the tool at phone and desktop width with motion on and with reduced motion: every action shows a loading state, the build animation plays, nothing overflows.

**Acceptance Scenarios**:

1. **Given** he presses Generate, **When** the QR is being made, **Then** a visible build animation plays and ends with the result and its actions.
2. **Given** the device asks for reduced motion, **When** he generates, **Then** the result appears at once without movement.
3. **Given** lists and totals are loading, **When** the screen opens, **Then** placeholders show the shape of the content instead of a blank screen.

---

### Edge Cases

- A printed QR whose partner is paused or deleted: scanning opens the tmasi.net home page, never an error.
- A code typed in lower case or with spaces: treated as the same code; shown in upper case.
- Two partners with the same name: allowed only with different codes; typing a known name or code shows the existing partner first so the same partner never gets two codes.
- The client deletes the REF line before sending on WhatsApp: the scan is still recorded; the case screen shows recent scans to match.
- A client scans two partners' QRs: both scans are kept; the case goes to the partner whose code came with the conversion; other partners touched are listed on the case.
- The QR is scanned inside an app that blocks WhatsApp (for example Instagram or Facebook): a small page opens with one button to open WhatsApp.
- Link-preview robots open the link: not counted as scans.
- Wrong password many times: login locks for a while.
- The number or message changes later: printed QRs keep working with the new number or message.

## Requirements *(mandatory)*

### Functional Requirements

**Generator**

- **FR-001**: The generator MUST have a partner name field (needed), a partner code field (optional), an "Opens" choice with "TMASI Balkan WhatsApp" preselected and "tmasi.net website" as the second way, and a "Generate QR / link" button.
- **FR-002**: An empty code MUST become the next free code in the sequence P001, P002, P003 and onward.
- **FR-003**: A typed code MUST accept letters, numbers and dashes, be unique regardless of letter case, and show "already used" before Generate is pressed.
- **FR-004**: After generating, the tool MUST show the QR, its link, a copy-link action, a high-resolution image, a vector file for print, and a print card (table card, sticker, business card) that can be saved as a PDF.
- **FR-005**: The tool MUST check that every QR reads back correctly before it can be downloaded.
- **FR-006**: One partner MUST have one code for both ways; switching the way after generating MUST show the other QR of the same partner.

**The two ways**

- **FR-007**: The WhatsApp QR MUST open WhatsApp on +382 68 939 565 with the prefilled message "TMASI MEDICAL ASSISTANCE REQUEST" and on the next line "REF: <code>".
- **FR-008**: The website QR MUST open the tmasi.net home page carrying the partner code in the format the existing analytics system already reads.
- **FR-009**: Both QRs MUST point to a TMASI address, so the number, the message or the destination can change later without reprinting.
- **FR-010**: Every scan MUST be recorded with partner, time, phone type, language and which way, and robots MUST NOT be counted.
- **FR-011**: Every scan MUST remember the partner on that phone's browser for 90 days (latest partner, plus up to five partners touched).
- **FR-012**: A paused or unknown code MUST open the tmasi.net home page.
- **FR-013**: When the scanning app blocks WhatsApp, a page with one "open WhatsApp" button MUST appear.

**Sofia**

- **FR-014**: When a partner is remembered, Sofia's WhatsApp message MUST include the line "REF: <code>" under its first line, and her email to the team MUST show it.
- **FR-015**: Each Sofia request MUST record a case with client name, phone, location, assistance needed, partner (or Direct), status Enquiry and time. Insurance and policy numbers MUST NOT be stored.
- **FR-016**: Sofia's email MUST still go out if recording the case fails. Without a remembered partner, Sofia MUST behave exactly as today.

**Cases and numbers**

- **FR-017**: Cases MUST move through Enquiry, Contacted, Quoted, Booked, Arrived, Treated, Closed, keeping every change with its date.
- **FR-018**: A pasted WhatsApp message MUST have its REF code found and the partner selected automatically; without a code, recent scans MUST be offered to match.
- **FR-019**: A case MUST be credited to the partner whose code came with the conversion (Sofia's request or the pasted message). Other partners the client touched MUST be shown on the case, not credited.
- **FR-020**: The overview MUST show scans per way, Sofia cases, recorded cases and treated cases, partners ranked by recorded cases then scans, and the last 30 days.
- **FR-021**: Each partner page MUST show both QRs, its scans, its cases and its path from scan to treated, and allow pausing the code.
- **FR-022**: He MUST be able to export partners, scans and cases as a spreadsheet file.

**Access and look**

- **FR-023**: The QR Maker MUST be private behind one login (his), lock after repeated wrong passwords, and stay out of search engines.
- **FR-024**: The look MUST be the one he picks on the design canvas from A Studio, B Partner Wallet and C Command Center, in TMASI's colours and type, at phone and desktop width.
- **FR-025**: Generate MUST play a QR build animation; saving, lists and totals MUST show loading states; reduced-motion settings MUST be respected.
- **FR-026**: Every new word in the tool and on the client-facing page MUST be approved by him on the canvas.

**Ready for later**

- **FR-027**: Partner records MUST keep the same fields and code format as the partner list of the existing analytics system, so joining it later needs no rework.
- **FR-028**: Records MUST carry a brand marker (TMASI now) so TMASI Balkan or other group brands can be added without a rebuild.

### Key Entities

- **Partner**: a hotel, clinic, agency or person who sends clients. Name, code (P001), active or paused, date created; fields kept for the analytics partner list (kind, contact, note).
- **Scan**: one opening of a partner's QR. Partner, time, way (WhatsApp or website), phone type, language, robot or not.
- **Case**: one client. Client name, phone, location, assistance needed, partner credited (or Direct), partners touched, source (Sofia or pasted WhatsApp), current stage, dates.
- **Case stage change**: a case's move from one stage to the next, with its date.
- **Settings**: WhatsApp number, message lines, login.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: He can create a new partner and have its QR, link and print card ready in under 30 seconds.
- **SC-002**: 100% of generated QRs scan correctly on iPhone and Android camera apps in testing (both ways).
- **SC-003**: A scan opens WhatsApp with the prefilled message in under 2 seconds on a normal mobile connection.
- **SC-004**: 100% of scans of active codes are recorded against the right partner; no robot opens are counted in testing.
- **SC-005**: Every Sofia request from a partner-referred visitor shows the partner code in both the WhatsApp message and the team email, and creates a case, with no manual typing.
- **SC-006**: For any partner he can answer "how many scans, how many cases, how many treated" from one screen.
- **SC-007**: The tool works at 360 px, 390 px and desktop width with no overflow and no console errors.
- **SC-008**: Sofia's behaviour for visitors without a partner code is unchanged (same questions, same message, same email).

## Assumptions

- The message is English, as Sofia's is today ("as it was before"). The exact lines are shown on the canvas for his approval.
- The client can edit or delete the prefilled text before sending; scans are recorded first so cases can still be matched.
- Cases from WhatsApp chats are recorded by pasting the message; reading WhatsApp automatically needs the WhatsApp Business Platform, which he declined for now.
- The partner is remembered only in the browser that opened the link; a client who later uses another phone or browser is matched by the REF code in the message.
- The remembered partner holds only the partner code, no personal data.
- Hosting is the existing tmasi.net host; the tool runs there behind his login.
- Not in scope unless he asks: adding the code to the header and hero "CALL THE TEAM" buttons, the quote and contact forms, several QRs per partner, partner self-view pages, commissions, messages per language, the analytics connection.
- The TMASI Balkan website does not exist yet; when it does, the website way can point there without reprinting QRs.
