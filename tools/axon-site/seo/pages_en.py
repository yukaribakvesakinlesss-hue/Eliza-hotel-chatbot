"""English SEO guide pages for the AXON site, served under /en/.

Same shape as pages.py, plus 'lang': 'en'. 'alt' names the Turkish page with the same topic (hreflang pair).
Rules: no em dashes, prices only as on the home page (79 $ / 129 $ / Enterprise 350 $, setup 100 $, excl. VAT),
Booking.com and Expedia automatic connection is not live yet, no invented customers or numbers.
"""

PAGES_EN = [
    {
        'slug': 'en/hotel-management-software',
        'lang': 'en',
        'alt': 'otel-programi',
        'related': ['en/what-is-a-pms', 'en/prevent-double-bookings'],
        'title': 'Hotel Management Software for Small Hotels, Guesthouses and Villas | AXON PMS',
        'description': 'Simple hotel management software (PMS) for small hotels, guesthouses and villas: reservations, room status, housekeeping and guest bills on one screen. From 79 $ a month, setup included.',
        'eyebrow': 'Hotel management software',
        'h1': 'Hotel management software for small hotels, guesthouses and villas',
        'lead': 'Most hotel software is built for large hotels with a front office team. A guesthouse with eight rooms, or a villa with a manager who is also the receptionist, needs something simpler that still keeps every booking in one place. This guide explains what to look for and what it should cost.',
        'body': '''
<h2>What a small property actually needs</h2>
<p>In a small hotel, bookings arrive from four places at once: phone calls, WhatsApp, email and online travel agencies such as Booking.com. The owner or manager is often also the receptionist, the person who checks the rooms and the one who answers guests at night. Good software for this kind of property does a few things very well instead of everything at once.</p>
<ul>
<li><strong>One reservation calendar:</strong> every booking, from every channel, on the same calendar.</li>
<li><strong>Protection against double bookings:</strong> a room that is taken for certain nights cannot be sold again for the same nights.</li>
<li><strong>Room status:</strong> occupied, free, to clean and ready, visible at a glance.</li>
<li><strong>Housekeeping:</strong> the cleaning team marks a room as ready from their phone.</li>
<li><strong>Check-in and check-out:</strong> guest details are entered once and used everywhere.</li>
<li><strong>Guest bill:</strong> the stay and extras such as breakfast, transfers or scooter rental are added during the stay, not remembered at checkout.</li>
<li><strong>Staff roles:</strong> each person sees only the screens they need.</li>
<li><strong>Works on a phone:</strong> in a small property, the front desk is usually in your pocket.</li>
</ul>

<h2>Signs you have outgrown spreadsheets</h2>
<ol>
<li>You have sold the same room twice, or nearly did.</li>
<li>Answering "do you have a room for these dates?" means opening a notebook, a spreadsheet and the Booking.com extranet.</li>
<li>A WhatsApp request that came in at night was forgotten by the morning.</li>
<li>Extras are worked out at checkout and some are missed.</li>
<li>Only one person really knows where everything is.</li>
</ol>
<p>If two or more of these sound familiar, a simple property management system (PMS) will save you time every day. Read <a href="/en/what-is-a-pms">what a PMS is</a> for the basics.</p>

<h2>Questions to ask before you choose</h2>
<ol>
<li>Can I use it comfortably on my phone?</li>
<li>Do bookings from every channel go into the same calendar?</li>
<li>Who sets up my rooms, room types and prices?</li>
<li>Can the cleaning team update room status themselves?</li>
<li>Where is my data stored and is it backed up?</li>
<li>What is the full price: monthly fee, setup, training, support and tax?</li>
<li>If the software says it connects to Booking.com or Expedia, is that connection live and certified today, or planned?</li>
</ol>

<h2>An honest note about Booking.com and Expedia</h2>
<p>An automatic two-way connection with Booking.com or Expedia needs a partner approval from each channel. AXON PMS keeps Booking.com and Expedia bookings in the same calendar, and a taken room cannot be booked twice, but the automatic connection is <strong>not live yet</strong>. We switch it on for your property only once the channels approve it and we have tested it. Until then, bookings from those channels are entered into the calendar by hand, and availability is closed in the channel's own extranet.</p>

<h2>For small properties in Bali and Southeast Asia</h2>
<p>Guesthouses and villas in places like Canggu, Ubud or Uluwatu host guests from many countries, and most first questions arrive on WhatsApp. AXON PMS works in English in the browser, on any phone. With the Suite package, an AI assistant answers guests on WhatsApp, Instagram, web chat and email around the clock, in the guest's own language, using your real availability and prices, and hands confirmed requests to your team.</p>

<h2>What AXON PMS costs</h2>
<table>
<thead><tr><th>Package</th><th>Monthly</th><th>What it includes</th></tr></thead>
<tbody>
<tr><td>AXON PMS</td><td>79 $</td><td>Reservations, room status, housekeeping, check-in and check-out, guest bills, staff roles</td></tr>
<tr><td>Suite</td><td>129 $</td><td>Everything in AXON PMS plus the AI guest assistant for WhatsApp, Instagram, web chat and email</td></tr>
<tr><td>Enterprise</td><td>350 $</td><td>Everything in Suite plus several properties, Booking.com and Expedia connection once the channels approve it (not live yet), custom integrations, priority support</td></tr>
</tbody>
</table>
<p>Setup is a one-time 100 $ for AXON PMS and Suite; for Enterprise it is quoted in writing. It includes configuring your rooms and prices, moving your existing future bookings, testing and team training. Prices are in US dollars and exclude VAT.</p>
''',
        'faq': [
            ('Do I need to install anything?', 'No. AXON PMS runs in the browser on a phone, tablet or computer.'),
            ('How many rooms is it for?', 'It is designed for small properties: from a few rooms or villas up to about forty rooms.'),
            ('Where is my data stored?', 'In a PostgreSQL database run by Supabase in Frankfurt, Germany, inside the EU. It is backed up automatically every day and backups are kept for 7 days. ID and passport numbers are not stored.'),
            ('Is the Booking.com connection automatic?', 'Not yet. The automatic connection needs partner approval from Booking.com and Expedia. Until it is approved and tested for your property, those bookings go into the same calendar by hand.'),
            ('How does the demo work?', 'We show you a screen prepared with your own rooms in a 15-minute video call. Leave a request with the form on the home page or message us on WhatsApp.'),
        ],
    },
    {
        'slug': 'en/what-is-a-pms',
        'lang': 'en',
        'alt': 'pms-nedir',
        'related': ['en/hotel-management-software', 'en/prevent-double-bookings'],
        'title': 'What Is a Hotel PMS System? A Plain-English Guide for Small Hotels | AXON PMS',
        'description': 'What a hotel PMS system (property management system) is, its six daily jobs, how it differs from a channel manager and a booking engine, and how a small hotel should choose one.',
        'eyebrow': 'What is a PMS',
        'h1': 'What is a hotel PMS system? A plain-English guide',
        'lead': 'PMS stands for property management system. A hotel PMS system is the software that runs the daily work of a hotel: who is arriving, which room is free, which room needs cleaning and how much each guest owes. This guide explains it without jargon.',
        'body': '''
<h2>The short answer</h2>
<p>A PMS replaces the notebook, the spreadsheet and the stream of messages that tell you what is happening in your property. Everything that used to live in several places is on one screen, and everyone on the team looks at the same information.</p>

<h2>The six daily jobs of a PMS</h2>
<ol>
<li><strong>Reservations:</strong> a calendar of every room and every booking, whatever channel it came from.</li>
<li><strong>Front desk:</strong> check-in and check-out, with guest details entered once.</li>
<li><strong>Room status:</strong> occupied, free, to clean, ready or out of order.</li>
<li><strong>Housekeeping:</strong> the list of rooms to clean today, updated by the cleaning team.</li>
<li><strong>Guest bill:</strong> nights, extras and payments added during the stay.</li>
<li><strong>Records:</strong> a log of who changed what, so nothing disappears.</li>
</ol>

<h2>PMS, channel manager and booking engine: what is the difference?</h2>
<table>
<thead><tr><th>Tool</th><th>What it does</th><th>Who sees it</th></tr></thead>
<tbody>
<tr><td>PMS</td><td>Runs the property: bookings, rooms, cleaning, bills</td><td>Your team</td></tr>
<tr><td>Channel manager</td><td>Sends availability and prices to Booking.com, Expedia and others, and brings their bookings back</td><td>Your team, in the background</td></tr>
<tr><td>Booking engine</td><td>Lets guests book directly on your own website</td><td>Guests</td></tr>
</tbody>
</table>
<p>A small property can start with a PMS alone. A channel manager becomes useful when you sell the same rooms on several online channels and closing availability by hand takes too much time.</p>

<h2>Cloud PMS or installed software?</h2>
<p>Older hotel systems are installed on a computer at the front desk. A cloud PMS runs in the browser, so you can open it from your phone, nothing needs installing and updates arrive without a technician. For a small property where the manager is rarely sitting at a desk, a cloud PMS is usually the better fit.</p>

<h2>When does a small hotel need a PMS?</h2>
<p>When bookings come from more than one channel, when more than one person takes bookings, or when you have sold a room twice. Below that, a careful notebook can work. Above it, the time a PMS saves usually pays for it within the first weeks.</p>

<h2>How to choose a hotel PMS system</h2>
<p>Most PMS systems are built for large hotels with a front office team. For a small hotel, guesthouse or villa, check these points before you sign up:</p>
<ol>
<li><strong>It works on a phone.</strong> In a small property, the front desk is usually in your pocket.</li>
<li><strong>One calendar for every channel.</strong> Phone, WhatsApp, email, Booking.com and walk-in bookings all land in the same place. See <a href="/en/prevent-double-bookings">how to prevent double bookings</a>.</li>
<li><strong>Room status your cleaning team can update.</strong> Front desk staff can check the PMS to see if a room is ready, without calling anyone.</li>
<li><strong>Guest bills during the stay.</strong> Extras such as breakfast or transfers are added when they happen, not remembered at checkout.</li>
<li><strong>Honest channel connections.</strong> Ask whether the Booking.com or Expedia connection is live and certified today, or only planned.</li>
<li><strong>Setup and training included.</strong> Someone should configure your rooms and prices with you and move your existing bookings.</li>
<li><strong>A clear full price.</strong> Monthly fee, setup, support and tax, in writing.</li>
</ol>
<p>For a longer checklist and price comparison, read <a href="/en/hotel-management-software">how to choose hotel management software for a small property</a>.</p>

<h2>Where AXON PMS fits</h2>
<p>AXON PMS is a cloud PMS made for small hotels, guesthouses and villas. It covers the six daily jobs above, works on a phone, and we do the setup and training. It costs 79 $ a month, or 129 $ with the AI guest assistant, plus a one-time setup of 100 $ (excl. VAT). See <a href="/en/hotel-management-software">how to choose hotel software for a small property</a>.</p>
''',
        'faq': [
            ('What does PMS stand for?', 'Property management system. In hotels it means the software that runs reservations, rooms, housekeeping and guest bills.'),
            ('Is a PMS the same as a channel manager?', 'No. A PMS runs your property. A channel manager connects your availability to online travel agencies. Some products do both.'),
            ('Can a guesthouse with five rooms use a PMS?', 'Yes. A simple PMS is useful as soon as bookings come from more than one place or more than one person takes them.'),
            ('Do I need special hardware?', 'Not for a cloud PMS such as AXON PMS. A phone, tablet or computer with a browser is enough.'),
            ('What is the best PMS system for a small hotel?', 'The one your team will actually use every day: it works on a phone, keeps every booking in one calendar, lets housekeeping update room status and has a clear full price. Ask for a demo with your own rooms before you decide.'),
        ],
    },
    {
        'slug': 'en/prevent-double-bookings',
        'lang': 'en',
        'alt': 'cift-rezervasyon-onleme',
        'related': ['en/hotel-management-software', 'en/what-is-a-pms'],
        'title': 'How to Prevent Double Bookings in a Small Hotel | AXON PMS',
        'description': 'Why small hotels and guesthouses sell the same room twice, five rules that prevent it, what to do when it happens, and how hotel software protects you.',
        'eyebrow': 'Double bookings',
        'h1': 'How to prevent double bookings in a small hotel',
        'lead': 'A double booking means the same room is sold to two guests for the same nights. Large hotels sometimes overbook on purpose. In a small property it is almost always a tracking mistake, and it costs you a guest, a review and often the price of a room somewhere else.',
        'body': '''
<h2>Why it happens in small properties</h2>
<ul>
<li>Bookings are kept in several places: a notebook, a spreadsheet, WhatsApp and the Booking.com extranet.</li>
<li>A room promised on the phone is not written down straight away, and meanwhile it sells on another channel.</li>
<li>Someone forgets to close availability on an online channel.</li>
<li>Two people take bookings and neither knows what the other sold.</li>
</ul>

<h2>Five rules that prevent it</h2>
<ol>
<li><strong>One place for every booking:</strong> all bookings live in one calendar.</li>
<li><strong>Write it down immediately:</strong> a booking is entered as soon as the conversation ends.</li>
<li><strong>Keep channels in step:</strong> when a room sells, close it on the other channels.</li>
<li><strong>One shared screen:</strong> everyone who takes bookings looks at the same calendar.</li>
<li><strong>A daily check:</strong> every morning, check today's and tomorrow's arrivals.</li>
</ol>

<h2>The real cost of one double booking</h2>
<ul>
<li>A room for the guest at a similar property nearby, often at a higher last-minute price.</li>
<li>Transport to that property.</li>
<li>A likely low review, which affects future bookings.</li>
<li>The time and stress of fixing it, usually at the busiest moment of the day.</li>
</ul>

<h2>What to do if it happens</h2>
<p>Find the booking that came in second and contact that guest at once. Arrange a comparable room nearby and cover the difference. Explaining the situation honestly and early reduces the chance of a bad review far more than a late apology at the door.</p>

<h2>How software protects you</h2>
<p>In AXON PMS, once a room is booked for certain nights, those nights are taken and a second booking for the same room cannot be saved. The rule is enforced in the database itself, not only on the screen. Bookings from phone, WhatsApp, email and Booking.com sit in the same calendar, so you check occupancy in one place. The automatic Booking.com and Expedia connection is not live yet; until it is, close sold rooms in the channel's extranet as well.</p>
''',
        'faq': [
            ('Is overbooking the same as a double booking?', 'In everyday use, yes: selling more rooms than you have. In small hotels it usually means the same room sold twice.'),
            ('Do I still need to close availability on Booking.com by hand?', 'Without an automatic connection, yes. AXON PMS stops a second booking for a taken room inside the PMS; the automatic channel connection is not live yet.'),
            ('What if two staff members take bookings?', 'When everyone uses the same calendar, a room one person sells shows as taken on the other person\'s screen straight away.'),
        ],
    },
]
