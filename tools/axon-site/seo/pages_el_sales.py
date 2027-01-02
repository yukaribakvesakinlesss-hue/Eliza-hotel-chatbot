"""Greek sales pages: /el (home), /el/pms-xenodocheiou, /el/times, /el/demo.

Same rules as pages_el.py: no em dashes, prices only as on the home page, Booking.com and Expedia
automatic connection is NOT live, the interface is English (and Turkish), no invented customers or numbers.
Screenshots are real AXON PMS screens (demo hotel data), stored in axon/images/pms/en/.
"""
import urllib.parse


def fig(name, w, h, alt, cap):
    return ('<figure><img src="/images/pms/en/%s.webp" width="%d" height="%d" loading="lazy" alt="%s">'
            '<figcaption>%s</figcaption></figure>' % (name, w, h, alt, cap))


DEMO_URL = 'https://axon-pms-demo.vercel.app/rooms'
WA_DEMO = urllib.parse.quote('Γεια σας AXON, θα ήθελα ένα demo 15 λεπτών του AXON PMS. Κατάλυμα: ... Δωμάτια: ... Ώρες που με βολεύουν: ...')

OTA_HONEST = '''
<h2 id="booking">Booking.com και Expedia: τι ισχύει σήμερα, με ειλικρίνεια</h2>
<p>Η αυτόματη αμφίδρομη σύνδεση με το Booking.com και το Expedia <strong>δεν είναι ακόμη ενεργή</strong>. Για να γίνει, κάθε κανάλι πρέπει να εγκρίνει τον συνεργάτη που συνδέεται, και αυτή η διαδικασία δεν έχει ολοκληρωθεί. Δεν θα σας πούμε κάτι άλλο για να κλείσουμε μια πώληση.</p>
<p>Τι σημαίνει αυτό στην καθημερινή δουλειά:</p>
<ul>
<li><strong>Όλες οι κρατήσεις σε ένα ημερολόγιο.</strong> Οι κρατήσεις από Booking.com, Expedia, τηλέφωνο, email και WhatsApp καταχωρούνται στο ίδιο ημερολόγιο, με το κανάλι και την προμήθειά του. Το AXON δεν αφήνει να κρατηθεί δύο φορές ένα κατειλημμένο δωμάτιο.</li>
<li><strong>Η διαθεσιμότητα στο κανάλι κλείνει με το χέρι.</strong> Όταν πουλάτε ένα δωμάτιο απευθείας, το κλείνετε στο extranet του Booking.com, όπως κάνουν σήμερα πολλά ενοικιαζόμενα δωμάτια. Μια κράτηση από το Booking.com περνά στο AXON με λίγα κλικ.</li>
<li><strong>Περισσότερες απευθείας κρατήσεις, χωρίς προμήθεια.</strong> Με το πακέτο Suite, ο AI βοηθός απαντά αμέσως σε WhatsApp, Instagram και web chat, με την πραγματική διαθεσιμότητα και τιμή, και ετοιμάζει το αίτημα κράτησης. Κάθε επισκέπτης που κλείνει απευθείας αντί μέσω καναλιού είναι μια προμήθεια που μένει σε εσάς. Παράδειγμα: με προμήθεια 15%, μια διαμονή 400 € αφήνει 60 € στο κανάλι.</li>
</ul>
<p><strong>Ποιον δεν εξυπηρετεί σήμερα:</strong> αν χρησιμοποιείτε ήδη channel manager και πουλάτε τα ίδια δωμάτια σε πολλά κανάλια με συχνές αλλαγές τιμών, το AXON PMS δεν είναι ακόμη η σωστή επιλογή για εσάς. Γράψτε μας και θα σας ενημερώσουμε όταν η σύνδεση λειτουργεί και έχει δοκιμαστεί.</p>
'''

HOME_BODY = fig('dashboard', 1260, 1000, 'Οθόνη κατάστασης δωματίων του AXON PMS: ελεύθερα, κατειλημμένα, για καθάρισμα, εκτός λειτουργίας',
                'Κατάσταση δωματίων με μια ματιά. Πραγματική οθόνη του AXON PMS με δεδομένα ενός δοκιμαστικού ξενοδοχείου.') + '''
<h2>Για ποιον είναι</h2>
<ul>
<li>Ενοικιαζόμενα δωμάτια, μικρά και boutique ξενοδοχεία, βίλες και διαμερίσματα.</li>
<li>Καταλύματα όπου οι κρατήσεις έρχονται από Booking.com, τηλέφωνο, email και WhatsApp μαζί.</li>
<li>Ιδιοκτήτες που σήμερα δουλεύουν με τετράδιο, Excel ή μόνο με το extranet του Booking.com.</li>
</ul>

<h2>Τι κάνει κάθε μέρα</h2>
<ol>
<li><strong>Ημερολόγιο κρατήσεων</strong> για όλα τα δωμάτια, από όποιο κανάλι κι αν ήρθε η κράτηση.</li>
<li><strong>Check-in και check-out</strong> με τα στοιχεία του επισκέπτη καταχωρημένα μία φορά.</li>
<li><strong>Καθαριότητα:</strong> η ομάδα βλέπει στο κινητό ποια δωμάτια καθαρίζει σήμερα και τα σημειώνει έτοιμα.</li>
<li><strong>Λογαριασμός επισκέπτη:</strong> διανυκτερεύσεις, έξτρα, φόροι και πληρωμές, με το υπόλοιπο πάντα ορατό.</li>
<li><strong>Προφίλ επισκεπτών:</strong> προτιμήσεις, ιστορικό διαμονών και μηνυμάτων, με εργαλεία για τον GDPR.</li>
<li><strong>Αναφορές:</strong> πληρότητα, μέση τιμή δωματίου και έσοδα ανά διαθέσιμο δωμάτιο.</li>
</ol>
<p>Δείτε όλες τις οθόνες στη σελίδα <a href="/el/pms-xenodocheiou">AXON PMS για μικρά ξενοδοχεία</a>.</p>

<h2>AI βοηθός για WhatsApp και Instagram</h2>
<p>Με το πακέτο Suite, ένας AI βοηθός απαντά στους επισκέπτες σε WhatsApp, Instagram, web chat και email όλο το 24ωρο, στη γλώσσα τους. Ελέγχει την πραγματική διαθεσιμότητα και τιμή στο AXON PMS πριν απαντήσει, και όταν ο επισκέπτης θέλει να κλείσει, ετοιμάζει το αίτημα κράτησης για επιβεβαίωση με ένα κλικ.</p>

<h2>Booking.com και Expedia</h2>
<p>Οι κρατήσεις τους καταχωρούνται στο ίδιο ημερολόγιο, αλλά η αυτόματη σύνδεση <strong>δεν είναι ακόμη ενεργή</strong>. <a href="/el/pms-xenodocheiou#booking">Τι σημαίνει αυτό στην πράξη</a>.</p>

<h2>Τιμές</h2>
<p>AXON PMS 79 $ τον μήνα, Suite (PMS και AI βοηθός) 129 $ τον μήνα, εγκατάσταση 100 $ εφάπαξ. Χωρίς ΦΠΑ, μηνιαία χρέωση, ακύρωση όποτε θέλετε. <a href="/el/times">Όλες οι τιμές και τι περιλαμβάνουν</a>.</p>

<h2>Δοκιμάστε το</h2>
<p><a href="''' + DEMO_URL + '''" rel="noopener">Ανοίξτε το live demo</a> με ένα δοκιμαστικό ξενοδοχείο, χωρίς εγγραφή, ή <a href="/el/demo">κλείστε ένα demo 15 λεπτών</a> με τα δικά σας δωμάτια. Νέος στα PMS; Ξεκινήστε από τον οδηγό <a href="/el/ti-einai-pms">τι είναι το PMS ξενοδοχείου</a>.</p>
'''

DEMO_FORM = """
<h2 id="forma">Φόρμα για δωρεάν demo</h2>
<p>Συμπληρώστε τη φόρμα και γράψτε τι σας ενδιαφέρει και ποια μέρα και ώρα σας βολεύει. Απαντάμε μέσα σε μία εργάσιμη μέρα.</p>
<style>
.dform{display:grid;gap:14px;max-width:560px;margin:18px 0 28px}
.dform label{display:grid;gap:6px;font-weight:600;font-size:15px}
.dform input,.dform select,.dform textarea{font:inherit;font-weight:400;padding:11px 12px;border-radius:10px;border:1px solid rgba(127,127,127,.45);background:transparent;color:inherit}
.dform select option{color:#111}
.dform textarea{min-height:110px}
.dform .hint{font-weight:400;font-size:13px;opacity:.75}
.dform .err{display:none;color:#e5484d;font-weight:400;font-size:13px}
.dform [aria-invalid=true]{border-color:#e5484d}
.dform [aria-invalid=true]+.err{display:block}
.dform button{font:inherit;font-weight:700;padding:13px 18px;border-radius:999px;border:0;background:#d4a64a;color:#111;cursor:pointer}
.dform button[disabled]{opacity:.6;cursor:wait}
.dform .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
#dResult{padding:14px 16px;border-radius:12px;border:1px solid rgba(127,127,127,.4);display:none}
#dResult.show{display:block}
</style>
<form class="dform" id="demoForm" novalidate>
<label>Ονοματεπώνυμο<input name="name" autocomplete="name" required maxlength="100"><span class="err">Γράψτε το όνομά σας.</span></label>
<label>Email<input name="email" type="email" autocomplete="email" required maxlength="200"><span class="err">Γράψτε ένα έγκυρο email.</span></label>
<label>Όνομα καταλύματος<input name="hotel" autocomplete="organization" required maxlength="150"><span class="err">Γράψτε το όνομα του καταλύματος.</span></label>
<label>Αριθμός δωματίων<select name="rooms" required><option value="">Επιλέξτε</option><option value="1-20">1–20</option><option value="21-50">21–50</option><option value="51-100">51–100</option><option value="101-200">101–200</option><option value="200+">200+</option></select><span class="err">Επιλέξτε αριθμό δωματίων.</span></label>
<label>Τι σας ενδιαφέρει περισσότερο;<select name="challenge" required><option value="">Επιλέξτε</option><option value="Manual Reservation Management">Οργάνωση κρατήσεων και δωματίων</option><option value="Missed Guest Inquiries">Χαμένα μηνύματα επισκεπτών</option><option value="Slow Response Times">Γρήγορες απαντήσεις 24/7 στο WhatsApp</option><option value="Multilingual Communication">Επικοινωνία σε πολλές γλώσσες</option><option value="High Staff Workload">Λιγότερη δουλειά για τη ρεσεψιόν</option><option value="Other">Κάτι άλλο</option></select><span class="err">Επιλέξτε ένα θέμα.</span></label>
<label>WhatsApp (προαιρετικό)<input name="whatsapp" type="tel" autocomplete="tel" maxlength="20" placeholder="+30 ..."><span class="err">Γράψτε τον αριθμό με κωδικό χώρας, π.χ. +30 69...</span></label>
<label>Ποια μέρα και ώρα σας βολεύει; <span class="hint">(προαιρετικό, ώρα Ελλάδας)</span><input name="when" maxlength="120" placeholder="π.χ. Τρίτη 11:00–13:00"></label>
<label>Τι θέλετε να δείτε ή να ρωτήσετε; <span class="hint">(προαιρετικό)</span><textarea name="message" maxlength="1800"></textarea></label>
<div class="hp" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
<button type="submit" id="demoSubmit">Ζητήστε δωρεάν demo</button>
<p class="hint">Χρησιμοποιούμε τα στοιχεία σας μόνο για να σας απαντήσουμε για το demo. <a href="/privacy">Απόρρητο</a></p>
<div id="dResult" role="status" tabindex="-1"></div>
</form>
<script>
(function(){
var f=document.getElementById('demoForm');if(!f)return;var t0=Date.now(),W='905540248698',E='venus@axonaisystems.com';
var R={name:function(v){return v.trim().length>=2},email:function(v){return /^[^\\s@]{1,64}@[^\\s@]{1,190}\\.[^\\s@]{2,24}$/.test(v.trim())},hotel:function(v){return v.trim().length>=2},rooms:function(v){return !!v},challenge:function(v){return !!v},whatsapp:function(v){return !v.trim()||/^\\+?[0-9 ()-]{7,20}$/.test(v.trim())}};
function chk(n){var el=f.elements[n],ok=R[n](el.value);el.setAttribute('aria-invalid',String(!ok));return ok}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
function first(){try{return JSON.parse(sessionStorage.getItem('axonFirst')||'null')}catch(e){return null}}
function out(h){var r=document.getElementById('dResult');r.innerHTML=h;r.className='show';r.focus()}
function alt(d){var b='Demo AXON PMS\\nΌνομα: '+d.name+'\\nEmail: '+d.email+'\\nΚατάλυμα: '+d.hotel+'\\nΔωμάτια: '+d.rooms+'\\nWhatsApp: '+(d.whatsapp||'-')+'\\n\\n'+d.message;return '<p><a href="mailto:'+E+'?subject='+encodeURIComponent('Demo AXON PMS: '+d.hotel)+'&body='+encodeURIComponent(b)+'">Αποστολή με email</a> · <a target="_blank" rel="noopener" href="https://wa.me/'+W+'?text='+encodeURIComponent(b)+'">Αποστολή στο WhatsApp</a></p>'}
f.addEventListener('submit',function(e){e.preventDefault();var bad=Object.keys(R).filter(function(n){return !chk(n)});if(bad.length){f.elements[bad[0]].focus();return}
var when=f.elements.when.value.trim(),msg=f.elements.message.value.trim();
var d={name:f.elements.name.value.trim(),email:f.elements.email.value.trim(),hotel:f.elements.hotel.value.trim(),rooms:f.elements.rooms.value,challenge:f.elements.challenge.value,whatsapp:f.elements.whatsapp.value.trim(),package:'PMS',message:(when?'Προτιμώμενη ώρα: '+when+'\\n':'')+msg,website:f.elements.website.value,ts:t0,lang:'el',first:first()};
var b=document.getElementById('demoSubmit');b.disabled=true;b.textContent='Αποστολή…';
fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){return{s:r.status,j:j}})}).then(function(x){
if(x.s===200&&x.j.ok){f.reset();t0=Date.now();out('<p><strong>Ευχαριστούμε, λάβαμε το αίτημά σας.</strong></p><p>Θα σας απαντήσουμε στο '+esc(d.email)+' μέσα σε μία εργάσιμη μέρα.</p>');try{window.va&&window.va('event',{name:'demo_form_submit'})}catch(e){}try{window.gtag&&window.AXON_ADS_SEND_TO&&window.gtag('event','conversion',{send_to:window.AXON_ADS_SEND_TO})}catch(e){}}
else if(x.s===400&&x.j.fields){Object.keys(x.j.fields).forEach(function(n){f.elements[n]&&f.elements[n].setAttribute('aria-invalid','true')});out('<p>Ελέγξτε τα πεδία με κόκκινο.</p>')}
else if(x.s===400&&x.j.error==='too_fast'){out('<p>Η αποστολή ήταν πολύ γρήγορη. Περιμένετε λίγα δευτερόλεπτα και στείλτε ξανά.</p>')}
else{out('<p><strong>Το αίτημα δεν στάλθηκε.</strong> Η φόρμα δεν είναι διαθέσιμη αυτή τη στιγμή. Στείλτε τα στοιχεία σας με ένα πάτημα:</p>'+alt(d))}
}).catch(function(){out('<p><strong>Το αίτημα δεν στάλθηκε</strong> λόγω προβλήματος σύνδεσης. Στείλτε τα στοιχεία σας με ένα πάτημα:</p>'+alt(d))}).then(function(){b.disabled=false;b.textContent='Ζητήστε δωρεάν demo'})});
})();
</script>
"""

PMS_BODY = '''
<h2>1. Ημερολόγιο κρατήσεων</h2>
<p>Κάθε γραμμή είναι ένα δωμάτιο, κάθε μπάρα μια κράτηση, από όποιο κανάλι κι αν ήρθε. Η μέρα του check-out μένει ελεύθερη, ώστε ένας νέος επισκέπτης να μπορεί να φτάσει την ίδια μέρα. Ένα κατειλημμένο δωμάτιο δεν μπορεί να κρατηθεί δεύτερη φορά: ο έλεγχος γίνεται στη βάση δεδομένων, όχι μόνο στην οθόνη.</p>
''' + fig('calendar', 1380, 1000, 'Ημερολόγιο κρατήσεων του AXON PMS με δωμάτια και κρατήσεις 14 ημερών',
          'Ημερολόγιο 14 ημερών. Ένα κλικ σε μια κράτηση ανοίγει τα στοιχεία και τον λογαριασμό της.') + '''

<h2>2. Κατάσταση δωματίων</h2>
<p>Η πρώτη οθόνη του πρωινού: πόσα δωμάτια είναι έτοιμα για πώληση, πόσα κατειλημμένα, πόσα θέλουν καθάρισμα και ποιο είναι εκτός λειτουργίας. Φίλτρο ανά όροφο και αναζήτηση δωματίου.</p>
''' + fig('dashboard', 1260, 1000, 'Οθόνη κατάστασης δωματίων του AXON PMS',
          'Διαθεσιμότητα, καθαριότητα και συντήρηση για κάθε δωμάτιο.') + '''

<h2>3. Καθαριότητα</h2>
<p>Η ομάδα καθαρισμού βλέπει στο κινητό τα δωμάτια της ημέρας και ξεκινά ή τελειώνει κάθε εργασία με ένα πάτημα. Αν το θέλετε, ένας υπεύθυνος ελέγχει το δωμάτιο πριν γίνει καθαρό και διαθέσιμο. Ο χρόνος κάθε καθαρισμού καταγράφεται.</p>
''' + fig('housekeeping', 1120, 870, 'Πίνακας καθαριότητας του AXON PMS με δωμάτια που περιμένουν έλεγχο',
          'Δωμάτια που περιμένουν έλεγχο: έγκριση ή επιστροφή για νέο καθάρισμα.') + '''

<h2>4. Λογαριασμός επισκέπτη και πληρωμές</h2>
<p>Κάθε κράτηση έχει τον λογαριασμό της: διανυκτερεύσεις, ΦΠΑ και φόροι, έξτρα όπως μίνι μπαρ ή δείπνο, και πληρωμές με μετρητά, κάρτα ή έμβασμα. Οι εγγραφές δεν σβήνονται· ένα λάθος διορθώνεται με αντιλογισμό, ώστε το ιστορικό να μένει καθαρό για τον λογιστή σας.</p>
''' + fig('folio', 672, 497, 'Λογαριασμός επισκέπτη στο AXON PMS με διανυκτέρευση, ΦΠΑ, μίνι μπαρ και πληρωμή με κάρτα',
          'Χρεώσεις, πληρωμές και υπόλοιπο. Οι συντελεστές φόρων ρυθμίζονται κατά την εγκατάσταση.') + '''
<p>Σημείωση: το AXON PMS δεν εκδίδει αποδείξεις ή τιμολόγια στο myDATA της ΑΑΔΕ και δεν είναι POS. Τα παραστατικά συνεχίζουν από το σύστημα που χρησιμοποιείτε σήμερα.</p>

<h2>5. Προφίλ επισκέπτη</h2>
<p>Ιστορικό διαμονών, συνολική δαπάνη, προτιμήσεις (π.χ. ψηλός όροφος, πρωινό χωρίς γλουτένη) και μηνύματα σε ένα σημείο. Συγκατάθεση για marketing, εξαγωγή δεδομένων και ανωνυμοποίηση για αιτήματα διαγραφής κατά τον GDPR. Αριθμοί ταυτότητας και διαβατηρίου δεν αποθηκεύονται.</p>
''' + fig('guest', 1000, 1000, 'Προφίλ επισκέπτη στο AXON PMS με ιστορικό διαμονών και δαπάνη',
          'Διαμονές, δαπάνη και το κανάλι κάθε κράτησης.') + '''

<h2>6. AI βοηθός επισκεπτών (πακέτο Suite)</h2>
<p>Ο επισκέπτης γράφει στο WhatsApp: «Έχετε δωμάτιο για δύο, 12 με 15 Μαρτίου;». Ο βοηθός ελέγχει τη διαθεσιμότητα στο AXON PMS, απαντά με τους διαθέσιμους τύπους δωματίων και την τελική τιμή, και αν ο επισκέπτης θέλει να κλείσει, δημιουργεί αίτημα κράτησης. Εσείς το επιβεβαιώνετε με ένα κλικ· τίποτα δεν γίνεται κράτηση χωρίς εσάς. Όταν μια ερώτηση θέλει άνθρωπο, η συζήτηση περνά στη ρεσεψιόν.</p>
''' + fig('assistant', 1380, 945, 'Εισερχόμενα του AXON PMS: ο AI βοηθός απαντά με διαθεσιμότητα και τιμές και δημιουργεί αίτημα κράτησης',
          'WhatsApp, Instagram και web chat σε ένα inbox. Η απάντηση βασίζεται στη βάση δεδομένων· η κράτηση επιβεβαιώνεται με ένα κλικ.') + '''
<p>Δοκιμάστε το μόνοι σας στο <a href="''' + DEMO_URL + '''" rel="noopener">live demo</a>: ανοίξτε το Inbox και γράψτε ως επισκέπτης στο Simulator.</p>
''' + OTA_HONEST + '''
<h2>Ρύθμιση, δεδομένα, υποστήριξη</h2>
<ul>
<li><strong>Ρύθμιση από εμάς:</strong> δωμάτια, τιμές, φόροι, μεταφορά των μελλοντικών κρατήσεων, δοκιμές και εκπαίδευση της ομάδας, εξ αποστάσεως.</li>
<li><strong>Δεδομένα στην ΕΕ:</strong> βάση δεδομένων στη Φρανκφούρτη, με καθημερινό αντίγραφο ασφαλείας.</li>
<li><strong>Ρόλοι προσωπικού:</strong> ιδιοκτήτης, διευθυντής, ρεσεψιόν, καθαριότητα· ο καθένας βλέπει ό,τι χρειάζεται.</li>
<li><strong>Γλώσσα:</strong> το πρόγραμμα είναι στα αγγλικά και η υποστήριξη γίνεται στα αγγλικά.</li>
</ul>
<p>AXON PMS 79 $ τον μήνα, Suite 129 $ τον μήνα, εγκατάσταση 100 $. <a href="/el/times">Αναλυτικά οι τιμές</a> · <a href="#forma">Κλείστε demo</a></p>
''' + DEMO_FORM

PRICES_BODY = '''
<table>
<thead><tr><th>Πακέτο</th><th>Μηνιαίως</th><th>Εγκατάσταση</th><th>Για ποιον</th></tr></thead>
<tbody>
<tr><td>AXON PMS</td><td>79 $</td><td>100 $ εφάπαξ</td><td>Ένα κατάλυμα που θέλει κρατήσεις, δωμάτια, καθαριότητα και λογαριασμούς σε μία οθόνη</td></tr>
<tr><td>Suite</td><td>129 $</td><td>100 $ εφάπαξ</td><td>Όσοι δέχονται πολλά μηνύματα σε WhatsApp και Instagram και θέλουν απαντήσεις όλο το 24ωρο</td></tr>
<tr><td>Enterprise</td><td>350 $</td><td>Γραπτή προσφορά</td><td>Περισσότερα από ένα καταλύματα ή ειδικές διασυνδέσεις</td></tr>
</tbody>
</table>

<h2>Τι περιλαμβάνει κάθε πακέτο</h2>
<h3>AXON PMS · 79 $ τον μήνα</h3>
<ul>
<li>Ημερολόγιο κρατήσεων, check-in και check-out</li>
<li>Κατάσταση δωματίων και καθαριότητα στο κινητό</li>
<li>Λογαριασμός επισκέπτη με φόρους και πληρωμές</li>
<li>Προφίλ επισκεπτών, αναφορές, ρόλοι προσωπικού, ιστορικό αλλαγών</li>
</ul>
<h3>Suite · 129 $ τον μήνα</h3>
<ul>
<li>Όλα του AXON PMS</li>
<li>AI βοηθός για WhatsApp, Instagram, web chat και email, όλο το 24ωρο, στη γλώσσα του επισκέπτη</li>
<li>Απαντήσεις με την πραγματική διαθεσιμότητα και τιμή, και αιτήματα κράτησης για επιβεβαίωση με ένα κλικ</li>
<li>Η χρήση του server και του AI περιλαμβάνεται</li>
</ul>
<h3>Enterprise · 350 $ τον μήνα</h3>
<ul>
<li>Όλα του Suite, για πολλά καταλύματα</li>
<li>Ειδικές διασυνδέσεις και προτεραιότητα στην υποστήριξη</li>
<li>Σύνδεση με Booking.com και Expedia μόλις εγκριθεί από τα κανάλια (<strong>δεν είναι ακόμη ενεργή</strong>)</li>
</ul>

<h2>Πώς λειτουργεί η χρέωση</h2>
<ol>
<li><strong>Εγκατάσταση, μία φορά:</strong> 100 $ για AXON PMS και Suite. Περιλαμβάνει τη ρύθμιση των δωματίων, των τιμών και των φόρων σας, τη μεταφορά των μελλοντικών κρατήσεων, δοκιμές και εκπαίδευση της ομάδας. Για το Enterprise δίνεται γραπτή προσφορά.</li>
<li><strong>Μηνιαίο πακέτο:</strong> παρακολούθηση, συντήρηση, διορθώσεις, ενημερώσεις και υποστήριξη. Μηνιαία χρέωση, ακύρωση όποτε θέλετε.</li>
<li><strong>Κόστη χρήσης:</strong> οι χρεώσεις μηνυμάτων WhatsApp της Meta και τα SMS εξαρτώνται από τον όγκο σας και φαίνονται χωριστά στην προσφορά.</li>
</ol>

<h2>Ένα απλό παράδειγμα</h2>
<p>Ένα κατάλυμα με το πακέτο Suite πληρώνει 100 $ την πρώτη φορά και 129 $ τον μήνα, συν ΦΠΑ. Αν ο AI βοηθός κάνει απευθείας κράτηση μία μόνο διαμονή 400 € τον μήνα, που αλλιώς θα περνούσε από κανάλι με προμήθεια 15%, μένουν σε εσάς τα 60 € της προμήθειας. Δεν υποσχόμαστε αριθμό κρατήσεων· το παράδειγμα δείχνει μόνο πώς να κάνετε τον λογαριασμό με τα δικά σας νούμερα.</p>

<h2>Πριν αποφασίσετε</h2>
<p>Η αυτόματη σύνδεση με Booking.com και Expedia δεν είναι ακόμη ενεργή, και το πρόγραμμα είναι στα αγγλικά. <a href="/el/pms-xenodocheiou#booking">Τι σημαίνει αυτό στην πράξη</a>. Δείτε τις <a href="/el/pms-xenodocheiou">οθόνες του προγράμματος</a> ή <a href="/el/demo">κλείστε ένα demo 15 λεπτών</a>.</p>
'''


DEMO_BODY = DEMO_FORM + '''
<h2>Ή γράψτε μας στο WhatsApp</h2>
<p>Στείλτε μας το όνομα του καταλύματος, τον αριθμό δωματίων και δύο ώρες που σας βολεύουν. Απαντάμε την ίδια ή την επόμενη εργάσιμη μέρα.</p>
<p><a href="https://wa.me/905540248698?text=''' + WA_DEMO + '''" target="_blank" rel="noopener">Γράψτε μας στο WhatsApp</a> · ή με email στο <a href="mailto:venus@axonaisystems.com?subject=Demo%20AXON%20PMS">venus@axonaisystems.com</a></p>

<h2>Τι θα δείτε στα 15 λεπτά</h2>
<ol>
<li>Το ημερολόγιο κρατήσεων και την κατάσταση δωματίων με τους δικούς σας τύπους δωματίων.</li>
<li>Πώς κυλά μια μέρα: άφιξη, καθαριότητα, λογαριασμός και check-out.</li>
<li>Τον AI βοηθό να απαντά σε ερώτηση διαθεσιμότητας στο WhatsApp (πακέτο Suite).</li>
<li>Τι ισχύει σήμερα για Booking.com και Expedia, και αν το AXON ταιριάζει στο κατάλυμά σας.</li>
</ol>

<h2>Θέλετε να το δείτε πρώτα μόνοι σας;</h2>
<p>Το <a href="''' + DEMO_URL + '''" rel="noopener">live demo</a> ανοίγει χωρίς εγγραφή, με ένα δοκιμαστικό ξενοδοχείο 24 δωματίων. Οι αλλαγές μένουν μόνο στον browser σας. Το πρόγραμμα είναι στα αγγλικά.</p>
''' + fig('calendar', 1380, 1000, 'Ημερολόγιο κρατήσεων του AXON PMS', 'Το ημερολόγιο κρατήσεων όπως θα το δείτε στο demo.') + '''

<h2>Πριν από την κλήση</h2>
<ul>
<li><a href="/el/pms-xenodocheiou">Οι οθόνες του AXON PMS</a></li>
<li><a href="/el/times">Τιμές και πακέτα</a></li>
<li><a href="/el/ti-einai-pms">Τι είναι το PMS ξενοδοχείου</a></li>
</ul>
'''

SALES = [
    {
        'slug': 'el',
        'lang': 'el',
        'related': ['el/pms-xenodocheiou', 'el/times', 'el/demo', 'el/ti-einai-pms'],
        'title': 'AXON PMS: πρόγραμμα διαχείρισης για μικρά ξενοδοχεία και ενοικιαζόμενα δωμάτια',
        'description': 'Cloud PMS για μικρά ξενοδοχεία, ενοικιαζόμενα δωμάτια και βίλες: κρατήσεις, κατάσταση δωματίων, καθαριότητα, λογαριασμοί επισκεπτών και AI βοηθός για WhatsApp. Από 79 $ τον μήνα.',
        'eyebrow': 'AXON PMS',
        'h1': 'Το πρόγραμμα διαχείρισης για το μικρό σας ξενοδοχείο',
        'lead': 'Το AXON PMS βάζει σε μία οθόνη τις κρατήσεις, τα δωμάτια, την καθαριότητα και τους λογαριασμούς των επισκεπτών. Λειτουργεί στο κινητό και στον υπολογιστή, το στήνουμε εμείς με τα δικά σας δωμάτια και εκπαιδεύουμε την ομάδα σας.',
        'body': HOME_BODY,
        'faq': [
            ('Είναι το πρόγραμμα στα ελληνικά;', 'Το περιβάλλον του προγράμματος είναι στα αγγλικά (και στα τουρκικά). Ο AI βοηθός απαντά στους επισκέπτες στη γλώσσα τους, και στα ελληνικά.'),
            ('Χρειάζεται εγκατάσταση σε υπολογιστή;', 'Όχι. Το AXON PMS λειτουργεί στον browser, σε κινητό, tablet και υπολογιστή.'),
            ('Συνδέεται αυτόματα με το Booking.com;', 'Όχι ακόμη. Οι κρατήσεις του Booking.com καταχωρούνται στο ίδιο ημερολόγιο και η διαθεσιμότητα κλείνει στο extranet. Η αυτόματη σύνδεση δεν είναι ενεργή.'),
        ],
    },
    {
        'slug': 'el/pms-xenodocheiou',
        'lang': 'el',
        'related': ['el/times', 'el/demo', 'el/ti-einai-pms'],
        'title': 'PMS ξενοδοχείου για μικρά ξενοδοχεία: οθόνες, λειτουργίες, τιμές | AXON PMS',
        'description': 'Δείτε πώς δουλεύει το AXON PMS: ημερολόγιο κρατήσεων, κατάσταση δωματίων, καθαριότητα, λογαριασμός επισκέπτη και AI βοηθός. Ειλικρινά για Booking.com και Expedia. Από 79 $ τον μήνα.',
        'eyebrow': 'PMS ξενοδοχείου',
        'h1': 'PMS ξενοδοχείου για μικρά ξενοδοχεία και ενοικιαζόμενα δωμάτια',
        'lead': 'Αυτή η σελίδα δεν εξηγεί τι είναι ένα PMS. Σας δείχνει πώς δουλεύει το AXON PMS, με πραγματικές οθόνες του προγράμματος και δεδομένα ενός δοκιμαστικού ξενοδοχείου. Το περιβάλλον του προγράμματος είναι στα αγγλικά.',
        'body': PMS_BODY,
        'faq': [
            ('Μπορώ να το δω πριν μιλήσω μαζί σας;', 'Ναι. Το live demo ανοίγει χωρίς εγγραφή, με ένα δοκιμαστικό ξενοδοχείο, στη διεύθυνση axon-pms-demo.vercel.app.'),
            ('Λειτουργεί η σύνδεση με Booking.com και Expedia;', 'Όχι ακόμη. Οι κρατήσεις τους καταχωρούνται στο ίδιο ημερολόγιο, αλλά η αυτόματη σύνδεση δεν είναι ενεργή και η διαθεσιμότητα κλείνει στο extranet του καναλιού.'),
            ('Εκδίδει αποδείξεις ή τιμολόγια στο myDATA;', 'Όχι. Το AXON PMS κρατά τον λογαριασμό του επισκέπτη· τα παραστατικά συνεχίζουν από το σύστημα που χρησιμοποιείτε σήμερα.'),
            ('Πόσο χρόνο παίρνει η εγκατάσταση;', 'Εξαρτάται από τον αριθμό δωματίων και κρατήσεων που μεταφέρουμε. Σας δίνουμε ημερομηνία στο demo, αφού δούμε τα δωμάτιά σας.'),
            ('Τι γίνεται αν θέλω να σταματήσω;', 'Η χρέωση είναι μηνιαία και μπορείτε να ακυρώσετε όποτε θέλετε.'),
        ],
    },
    {
        'slug': 'el/times',
        'lang': 'el',
        'offers': True,
        'related': ['el/pms-xenodocheiou', 'el/demo', 'el/ti-einai-pms'],
        'title': 'Τιμές AXON PMS: από 79 $ τον μήνα για μικρά ξενοδοχεία | AXON Systems',
        'description': 'Τιμές AXON PMS: 79 $ τον μήνα για το PMS, 129 $ με τον AI βοηθό, 350 $ για πολλά καταλύματα. Εγκατάσταση 100 $ εφάπαξ, χωρίς ΦΠΑ, ακύρωση όποτε θέλετε.',
        'eyebrow': 'Τιμές',
        'h1': 'Τιμές AXON PMS',
        'lead': 'Τρία πακέτα με σταθερή μηνιαία τιμή, μία εφάπαξ χρέωση εγκατάστασης και χωρίς δέσμευση. Οι τιμές είναι σε δολάρια ΗΠΑ χωρίς ΦΠΑ.',
        'body': PRICES_BODY,
        'faq': [
            ('Υπάρχει δέσμευση ή ετήσιο συμβόλαιο;', 'Όχι. Η χρέωση είναι μηνιαία και μπορείτε να ακυρώσετε όποτε θέλετε.'),
            ('Οι τιμές περιλαμβάνουν ΦΠΑ;', 'Όχι. Οι τιμές είναι σε δολάρια ΗΠΑ χωρίς ΦΠΑ.'),
            ('Πληρώνω επιπλέον για το AI;', 'Στα πακέτα Suite και Enterprise η χρήση του server και του AI περιλαμβάνεται. Οι χρεώσεις μηνυμάτων WhatsApp της Meta φαίνονται χωριστά.'),
            ('Μπορώ να ξεκινήσω με το AXON PMS και να περάσω στο Suite αργότερα;', 'Ναι. Ο AI βοηθός προστίθεται στο ίδιο σύστημα, χωρίς νέα ρύθμιση των δωματίων.'),
        ],
    },
    {
        'slug': 'el/demo',
        'lang': 'el',
        'related': ['el/pms-xenodocheiou', 'el/times', 'el/ti-einai-pms'],
        'title': 'Κλείστε δωρεάν demo του AXON PMS (15 λεπτά) | AXON Systems',
        'description': 'Δωρεάν demo 15 λεπτών του AXON PMS με τα δικά σας δωμάτια, σε βιντεοκλήση. Γράψτε μας στο WhatsApp ή με email, ή ανοίξτε τώρα το live demo χωρίς εγγραφή.',
        'eyebrow': 'Demo',
        'h1': 'Κλείστε ένα δωρεάν demo 15 λεπτών',
        'lead': 'Σε μια σύντομη βιντεοκλήση σας δείχνουμε το AXON PMS με τους τύπους δωματίων σας και απαντάμε σε ό,τι ρωτήσετε, και για το Booking.com. Χωρίς δέσμευση.',
        'body': DEMO_BODY,
        'faq': [
            ('Κοστίζει το demo;', 'Όχι. Το demo είναι δωρεάν και χωρίς δέσμευση.'),
            ('Σε ποια γλώσσα γίνεται;', 'Στα αγγλικά. Το πρόγραμμα είναι επίσης στα αγγλικά.'),
            ('Τι πρέπει να ετοιμάσω;', 'Τίποτα υποχρεωτικό. Βοηθά να ξέρουμε τον αριθμό και τους τύπους δωματίων σας και από πού έρχονται σήμερα οι κρατήσεις.'),
        ],
    },
]
