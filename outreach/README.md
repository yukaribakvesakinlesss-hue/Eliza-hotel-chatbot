# AXON hotel outreach

Daily introduction emails to boutique hotels, sent from venus@axonaisystems.com.
`leads.csv` is the single record of who was contacted; never write to an address already in it.
Email texts: `templates.md`.

## Selection criteria
1. Boutique and independent: roughly under 40 rooms, not part of a chain.
2. Has its own website (the assistant is installed there).
3. The email address is published on the hotel's own website. Never guessed, never scraped from OTAs.
4. Tourism areas with many foreign guests: Alaçatı, Cappadocia, Kaş/Kalkan, Istanbul old city,
   Assos/Ayvalık, Bodrum, Şirince; abroad Greek islands and Portugal.
5. Language: Turkish for hotels in Turkey (English when the hotel is foreign-run), English abroad.
6. Skip countries that require prior consent for B2B email (e.g. Germany, Austria, Spain, Italy).
7. Lower priority if the site already has a chatbot or live chat; a plain WhatsApp link is a good sign
   (messages wait for a person).

## Greece targeting (from 26 Dec 2026)
- Who: boutique hotels of 15–50 rooms, apart hotels, villa rental companies (multi-property → Kurumsal),
  places with a small or no 24h reception, hotels taking bookings over WhatsApp, hotels with many foreign guests.
- 50–100 rooms only once our Booking.com/Expedia connection is live; until then skip them.
- A booking engine on the site is NOT a reason to skip a Greek hotel. Pitch: "alongside your current system:
  a 24/7 WhatsApp assistant in every language and one inbox". Never claim we replace their channel manager.
- Multilingual: the WhatsApp assistant answers guests in any language; the PMS screens are Turkish/English
  only. Never promise a Greek panel.
- Hotel-domain addresses (info@hotel.gr) stay MEDIUM/HIGH: no email. Prepare a WhatsApp or phone draft instead
  (sent only when the user says "gönder").

- **Before any email (draft or send) run** `python3 outreach/tools/mail_kontrol.py <address>`.
  Only LOW (DÜŞÜK) addresses get an email. MEDIUM/HIGH → WhatsApp or phone instead, never email.
  In practice only the hotel's Gmail/Hotmail/Yahoo/Yandex address is LOW. Any address on the hotel's
  own domain is at best MEDIUM, even on Google (FalconHome 18.12: Google-hosted, info@ never created). Never pick a hotel only because it has a risky address.
  Why: 4 of our first 13 sends failed (FalconHome added 18.12) (Cunda Mavi: no such user; Adabella: mailbox never set up on
  Hostinger; Garavilla: no MX record). All three were the hotel's own small-host domain.
- A bounced address is never mailed again; switch that hotel to phone/WhatsApp (status `bounced`).
- One hotel per email, written to its own address; one honest sentence about that hotel.
- Every email names the sender and offers opting out ("çıkar" / "unsubscribe").
  An opt-out reply → status `optout`, never contact again.
- No follow-up sooner than 5 working days; at most one follow-up.
- Status values: draft, sent, replied, demo, optout, bounced.

## Before sending in bulk
axonaisystems.com must resolve with MX, SPF, DKIM and DMARC records, otherwise mail lands in spam
and replies never arrive.
