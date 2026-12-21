/* Quella — soft wellness app (vanilla JS, localStorage) */
(function(){
'use strict';

/* ---------------- helpers ---------------- */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const LS = 'quella.v1';
const MESI = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const GIORNI = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
const EMO = ['😞','😕','🙂','😊','🤩'];
const emof = v => EMO[Math.max(0, Math.min(4, Math.round(v)))];
const pad = n => String(n).padStart(2,'0');
const dkey = (d=new Date()) => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parseKey = k => { const p = k.split('-').map(Number); return new Date(p[0], p[1]-1, p[2]); };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate()+n); return x; };
const diffDays = (a,b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
const fmtDay = d => GIORNI[d.getDay()] + ' ' + d.getDate() + ' ' + MESI[d.getMonth()];
const fmtShort = k => { const d = parseKey(k); return d.getDate() + ' ' + MESI[d.getMonth()].slice(0,3); };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2,10);
const dayOfYear = () => Math.floor((new Date() - new Date(new Date().getFullYear(),0,0)) / 86400000);
const mmss = s => pad(Math.floor(s/60)) + ':' + pad(s%60);

function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove('show'), 2300); }
function haptic(p){ try{ if(navigator.vibrate) navigator.vibrate(p || 8); }catch(e){} }

/* confetti */
function burst(n){
  const cv = $('#fx'); if(!cv) return;
  const ctx = cv.getContext('2d');
  cv.width = window.innerWidth; cv.height = window.innerHeight;
  const cols = ['#C4786E','#D6A25C','#E8C9B8','#A9B7A2','#F5E3DB','#8F76B6'];
  const parts = Array.from({length: n || 40}, () => ({
    x: cv.width/2 + (Math.random()-.5)*140, y: cv.height*0.38 + (Math.random()-.5)*40,
    vx: (Math.random()-.5)*8, vy: -Math.random()*10-2, r: 3+Math.random()*4,
    c: cols[(Math.random()*cols.length)|0], a: 1, rot: Math.random()*6, vr: (Math.random()-.5)*.3
  }));
  let last = 0, t0 = 0;
  const frame = t => {
    if(!t0) t0 = t;
    const dt = Math.min(34, t - (last || t)); last = t;
    ctx.clearRect(0,0,cv.width,cv.height);
    parts.forEach(p => {
      p.vy += 0.02*dt; p.x += p.vx*dt/16; p.y += p.vy*dt/16; p.a -= 0.007*dt/16; p.rot += p.vr;
      ctx.globalAlpha = Math.max(0, p.a); ctx.fillStyle = p.c;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r/2, -p.r/2, p.r, p.r*1.7); ctx.restore();
    });
    if(t - t0 < 1700) requestAnimationFrame(frame); else ctx.clearRect(0,0,cv.width,cv.height);
  };
  requestAnimationFrame(frame);
}

/* ---------------- content ---------------- */
const AFFIRMATIONS = [
  'Quando mi tratto con dolcezza, trovo più spazio per crescere di quanto ne trovi spingendo dalla paura.',
  'Non devo essere perfetta per essere pronta.',
  'Il mio ritmo è abbastanza.',
  'Scelgo me stessa senza chiedere scusa.',
  'Le piccole cose ripetute sono la mia forza tranquilla.',
  'Posso cominciare da dove sono, con quello che ho.',
  'La calma è una forma di potere.',
  'Non tutto merita la mia energia, e va bene così.',
  'Mi fido di ciò che sto costruendo anche quando non si vede.',
  'Oggi mi parlo come parlerei a qualcuno che amo.',
  'Il riposo fa parte del lavoro, non è una ricompensa.',
  'Non devo spiegare a nessuno il mio percorso.',
  'La mia attenzione è preziosa: scelgo dove metterla.',
  'Un passo piccolo fatto è meglio di un piano perfetto.',
  'Ho tutto il tempo di diventare chi sono.',
  'Mi merito la stessa gentilezza che offro agli altri.',
  'I miei confini sono una forma di cura, non un muro.',
  'Non c\u2019è nulla di sbagliato nel volere di più per me.',
  'Sono orgogliosa di come sto provando.',
  'Ogni mattina è una pagina nuova, non una rivincita.',
  'Ciò che sento è un\u2019informazione, non un ordine.',
  'La disciplina può essere dolce.',
  'Non devo vincere la giornata: basta abitarla.',
  'Sto diventando quella ragazza, una piccola abitudine alla volta.'
];

const PROMPTS = [
  'Di cosa sono orgogliosa oggi?',
  'Cosa mi ha fatto sentire bene, anche per un minuto?',
  'Cosa mi pesa sulla mente e cosa posso lasciare andare?',
  'Quale versione di me vuole uscire domani?',
  'Cosa ho notato di bello che quasi mi sfuggiva?',
  'A cosa ho detto no, e come è stato?',
  'Di cosa ho bisogno in questo momento?',
  'Cosa direi a me stessa di un anno fa?',
  'Quale piccola abitudine mi fa davvero stare meglio?',
  'Cosa mi ha dato energia e cosa me l\u2019ha tolta?',
  'Una cosa che voglio ricordare di oggi.',
  'Dove sono stata gentile con me stessa?',
  'Cosa sto evitando di guardare?'
];

const CHALLENGES = [
  { id:'glow', emoji:'🌷', title:'Settimana glow-up', days:7,
    desc:'Sette giorni di pelle, sonno e piccoli gesti di rispetto per te.',
    tasks:['Togli lo strucco, anche quando non ti va','Bevi due litri d\u2019acqua','A letto prima delle 23','Pulizia viso: tonico e crema','Dodici minuti di movimento','Zero paragoni sui social','Scrivi tre cose che ammiri di te'] },
  { id:'morning', emoji:'🌅', title:'Diventa mattiniera', days:14,
    desc:'Due settimane per un risveglio lento e tutto tuo.',
    tasks:['Sveglia 15 minuti prima','Niente telefono per 10 minuti','Rifai il letto','Un bicchiere d\u2019acqua appena sveglia','Allunga la schiena per 5 minuti','Scrivi l\u2019intenzione del giorno','Apri la finestra','Colazione con calma, seduta','Scegli i vestiti con cura','Dieci minuti d\u2019aria fresca','Silenzio, niente cuffiette','Leggi due pagine','Prepara il giorno dopo prima di dormire','A letto 20 minuti prima'] },
  { id:'detox', emoji:'🌿', title:'Mese detox', days:30,
    desc:'Un mese di cibo pulito, sonno profondo e silenzio digitale.',
    tasks:['Niente social per tutta la giornata','Un pasto cucinato da te','Acqua al posto delle bibite','Venti minuti a piedi fuori','Notifiche silenziate','Niente schermi a tavola','Tè invece di caffè nel pomeriggio','Un frutto in più','Zero zuccheri aggiunti','A letto entro un\u2019ora fissa','Dieci minuti di riordino','Ferie dai salvataggi inutili','25 minuti senza telefono','Due litri d\u2019acqua','Cucina con ingredienti freschi','Zero fast food','Respiro a quattro tempi per 5 minuti','Diario: cosa ho notato oggi','Una giornata a colori pieni','Un podcast, zero scrolling','Un giorno senza carne','Schermi spenti 30 minuti prima di dormire','Pomeriggio all\u2019aria aperta','Cucina in anticipo per domani','Un capitolo di libro','Zero sigarette o vape','Cena leggera e presto','Domenica senza shopping','Cambia la federa','Tira le somme del mese'] },
  { id:'book', emoji:'📖', title:'Stagione lettrice', days:21,
    desc:'Venti minuti al giorno per tre settimane. Finisci un libro.',
    tasks:['20 minuti di lettura','20 minuti di lettura, telefono in un\u2019altra stanza','Scegli il prossimo libro','Sfoglia e segna la parte più bella','20 minuti in un posto diverso','Condividi una frase','Leggi ad alta voce','Chiudi il libro alle 22:30','Racconta a qualcuno cosa stai leggendo','20 minuti di nuovo','Sfida: un capitolo in più','20 minuti di mattina','Un bagno caldo e un capitolo','Leggi al parco o in pausa','Ripensa al libro','Riassumi in diario','20 minuti e una matita in mano','Appunta una citazione','Due capitoli di fila','Prossimo libro scelto','Chiudi la sfida: scrivi cosa ti resta'] }
];

/* ---------------- quiz & piano personale ---------------- */
const QUIZ = [
  {id:'state', kind:'single', title:'Dove sei, adesso?', sub:'Una fotografia onesta, non un giudizio.', options:[
    {v:'spenta', label:'Mi sento spenta', hint:'Poca energia, giorni tutti uguali'},
    {v:'caos', label:'Ho la testa piena', hint:'Tante cose, poca calma'},
    {v:'ripresa', label:'Sto ripartendo', hint:'Voglio ricominciare da me'},
    {v:'bene', label:'Sto bene, voglio di più', hint:'Ho già una base, la voglio rifinire'}]},
  {id:'areas', kind:'multi', title:'Cosa vuoi coltivare?', sub:'Scegli tutto quello che senti tuo. Anche tutto.', options:[
    {v:'mattina', label:'Le mie mattine', hint:'Svegliarmi con calma, non di corsa'},
    {v:'sonno', label:'Il mio sonno', hint:'Sera più lenta, notti più profonde'},
    {v:'pelle', label:'Pelle e cura', hint:'Piccoli gesti di bellezza'},
    {v:'movimento', label:'Muovermi', hint:'Dieci minuti, ogni giorno'},
    {v:'mente', label:'Mente e diario', hint:'Scrivere, respirare, stare con me'},
    {v:'alimentazione', label:'Cibo e acqua', hint:'Mangiare e bere meglio'},
    {v:'digitale', label:'Meno schermo', hint:'Riprendermi il tempo'},
    {v:'casa', label:'La mia casa', hint:'Ordine, luce, respiro negli spazi'}]},
  {id:'time', kind:'single', title:'Quanto tempo hai, davvero?', sub:'Meglio poco e fatto che tanto e rimandato.', options:[
    {v:'5', label:'Cinque minuti', hint:'La giornata è piena, ma voglio provarci'},
    {v:'15', label:'Un quarto d\u2019ora', hint:'Il tempo di un caffè e qualcosa in più'},
    {v:'30', label:'Mezz\u2019ora o più', hint:'Ho spazio e voglio usarlo bene'}]},
  {id:'when', kind:'single', title:'Quale momento vuoi cambiare?', sub:'Partiamo da lì.', options:[
    {v:'mattina', label:'La mattina'},{v:'sera', label:'La sera'},{v:'entrambi', label:'Tutta la giornata'}]},
  {id:'chrono', kind:'single', title:'Come ti alzi la mattina?', sub:'Per capire dove mettere i tuoi rituali.', options:[
    {v:'gufo', label:'Sono un animale notturno', hint:'La mattina non parlo con nessuno'},
    {v:'allodola', label:'Mi sveglio presto volentieri', hint:'Le mie ore migliori sono le prime'},
    {v:'boh', label:'Dipende dai giorni'}]},
  {id:'feeling', kind:'single', title:'Cosa vuoi sentire a fine giornata?', sub:'Quella sensazione, ogni sera.', options:[
    {v:'calma', label:'Calma'},{v:'forza', label:'Forza'},{v:'leggerezza', label:'Leggerezza'},{v:'orgoglio', label:'Orgoglio'}]},
  {id:'baseline', kind:'single', title:'Da quanto ci provi?', sub:'Serve a tarare la difficoltà.', options:[
    {v:'mai', label:'Sto iniziando da zero', hint:'Mai avuta una routine'},
    {v:'prove', label:'Ho già provato, poi mollo', hint:'Mi serve qualcosa che regga davvero'},
    {v:'costanza', label:'Ho una base, mi manca la costanza'}]}
];

const RITUAL_POOL = [
  {l:'Bevi un bicchiere d\u2019acqua appena sveglia', w:'mattina', d:1, a:['mattina','alimentazione']},
  {l:'Scegli un\u2019intenzione per oggi', w:'mattina', d:1, a:['mattina','mente']},
  {l:'Niente telefono per i primi 10 minuti', w:'mattina', d:1, a:['mattina','digitale']},
  {l:'Apri la finestra e respira', w:'mattina', d:1, a:['mattina','casa']},
  {l:'Rifai il letto', w:'mattina', d:1, a:['mattina','casa']},
  {l:'Dieci minuti di movimento', w:'mattina', d:2, a:['movimento']},
  {l:'Colazione seduta, con calma', w:'mattina', d:2, a:['mattina','alimentazione']},
  {l:'Due minuti di respiro', w:'pomeriggio', d:1, a:['mente']},
  {l:'Una pausa senza telefono', w:'pomeriggio', d:1, a:['digitale']},
  {l:'Dieci minuti a piedi fuori', w:'pomeriggio', d:2, a:['movimento']},
  {l:'Un bicchiere d\u2019acqua e uno sguardo fuori', w:'pomeriggio', d:1, a:['alimentazione','mente']},
  {l:'Scrivi cosa hai notato oggi', w:'pomeriggio', d:2, a:['mente']},
  {l:'Cinque minuti di ordine in una stanza', w:'pomeriggio', d:1, a:['casa']},
  {l:'Togli lo strucco e prenditi cura della pelle', w:'sera', d:1, a:['pelle']},
  {l:'Schermi spenti 30 minuti prima di dormire', w:'sera', d:2, a:['sonno','digitale']},
  {l:'Tre cose per cui sei grata', w:'sera', d:1, a:['mente']},
  {l:'Prepara i vestiti di domani', w:'sera', d:1, a:['mattina','sonno']},
  {l:'Cena leggera, senza schermi', w:'sera', d:2, a:['alimentazione','sonno']},
  {l:'Diario: com\u2019è andata oggi', w:'sera', d:2, a:['mente']},
  {l:'Dieci respiri lenti sul cuscino', w:'sera', d:1, a:['sonno','mente']},
  {l:'Leggi due pagine di un libro', w:'sera', d:1, a:['mente','digitale']}
];

const STATE_LINE = {
  spenta:'Da dove sei, partiamo piano: pochi gesti, tutti facili, per ritrovare energia.',
  caos:'Il tuo percorso mette ordine: respiro, pause, una cosa alla volta.',
  ripresa:'Ripartire è già un passo. I tuoi rituali sono piccoli e quotidiani.',
  bene:'Hai già una base: adesso la rifiniamo con qualche gesto in più.'
};
const BASELINE_LINE = {
  mai:'Mai fatto prima: niente di impegnativo, solo l\u2019inizio.',
  prove:'Hai già provato: stavolta sono pochi e scelti su di te.',
  costanza:'La base c\u2019è: aggiungiamo struttura per tenerla.'
};
const FEELING_LINE = {
  calma:'A fine giornata cerchi calma: il percorso rallenta dove serve.',
  forza:'A fine giornata vuoi forza: pochi gesti, ripetuti, che si sentono.',
  leggerezza:'A fine giornata vuoi leggerezza: il percorso toglie, non aggiunge.',
  orgoglio:'A fine giornata vuoi orgoglio: ogni segno fatto è per te.'
};
const CHALLENGE_WHY = {
  glow:'Sette giorni per rimettere cura e sonno al centro.',
  morning:'Svegliarti con calma: il tuo percorso parte da qui.',
  detox:'Cibo, sonno e schermo: il detox cucito su di te.',
  book:'Venti minuti al giorno tutti per te.'
};

function buildPlan(a){
  const areas = a.areas || [];
  const N = a.time === '5' ? 4 : a.time === '15' ? 6 : 8;
  const scored = RITUAL_POOL.map(it => {
    let sc = 0;
    it.a.forEach(x => { if(areas.includes(x)) sc += 2; });
    if(a.when === 'entrambi') sc += 0.8;
    else if(it.w === a.when) sc += 2;
    if(a.chrono === 'gufo'){ if(it.w === 'sera') sc += 1.5; if(it.w === 'mattina') sc -= 0.6; }
    if(a.chrono === 'allodola' && it.w === 'mattina') sc += 1.5;
    if(a.baseline === 'mai') sc -= (it.d - 1) * 1.2;
    if(a.baseline === 'costanza') sc += (it.d - 1) * 0.5;
    if(a.state === 'spenta') sc -= (it.d - 1) * 0.6;
    return {it, sc: sc + Math.random()*0.5};
  });
  const quota = {mattina:0, pomeriggio:0, sera:0};
  if(a.when === 'entrambi'){
    quota.mattina = Math.max(1, Math.round(N*0.35));
    quota.sera = Math.max(1, Math.round(N*0.45));
    quota.pomeriggio = Math.max(0, N - quota.mattina - quota.sera);
    if(quota.pomeriggio === 0 && N >= 6){ quota.sera--; quota.pomeriggio = 1; }
  } else if(a.when === 'mattina'){
    quota.sera = Math.max(1, Math.round(N*0.2));
    quota.pomeriggio = N >= 6 ? 1 : 0;
    quota.mattina = N - quota.sera - quota.pomeriggio;
  } else {
    quota.mattina = Math.max(1, Math.round(N*0.15));
    quota.pomeriggio = N >= 6 ? 1 : 0;
    quota.sera = N - quota.mattina - quota.pomeriggio;
  }
  const picked = [];
  ['mattina','pomeriggio','sera'].forEach(w => {
    const list = scored.filter(x => x.it.w === w).sort((x,y) => y.sc - x.sc).slice(0, quota[w]);
    list.forEach(x => picked.push(x.it));
  });
  picked.sort((x,y) => ['mattina','pomeriggio','sera'].indexOf(x.w) - ['mattina','pomeriggio','sera'].indexOf(y.w));

  const cs = {
    glow: (areas.includes('pelle')?2:0) + (areas.includes('sonno')?2:0) + (areas.includes('movimento')?1:0) + (a.feeling==='orgoglio'?1:0) + (areas.includes('casa')?1:0),
    morning: (areas.includes('mattina')?3:0) + (a.when==='mattina'?1:0) + (a.chrono==='allodola'?1:0) + (areas.includes('sonno')?1:0),
    detox: (areas.includes('alimentazione')?2:0) + (areas.includes('digitale')?2:0) + (areas.includes('sonno')?1:0),
    book: (areas.includes('mente')?1:0) + (areas.includes('digitale')?1:0) + (a.feeling==='calma'?1:0)
  };
  let challenge = 'glow', best = -1;
  Object.keys(cs).forEach(k => { if(cs[k] > best){ best = cs[k]; challenge = k; } });

  const lines = [STATE_LINE[a.state] || '', BASELINE_LINE[a.baseline] || '', FEELING_LINE[a.feeling] || ''].filter(Boolean);
  return {
    rituals: picked.map(it => ({id:uid(), label:it.l, when:it.w})),
    challenge,
    challengeWhy: CHALLENGE_WHY[challenge],
    lines
  };
}

/* ---------------- state ---------------- */
const DEFAULT_SETTINGS = {vibe:'albicocca', remindAm:'08:00', remindPm:'22:00', sound:true, notif:false};
function defaultState(name){
  return {
    v:1, name:name||'', created:dkey(),
    rituals:[
      {id:uid(), label:'Bevi un bicchiere d\u2019acqua', when:'mattina'},
      {id:uid(), label:'Muoviti per 10 minuti', when:'mattina'},
      {id:uid(), label:'Scegli un\u2019intenzione per oggi', when:'mattina'},
      {id:uid(), label:'Due minuti di respiro', when:'pomeriggio'},
      {id:uid(), label:'Una pausa senza telefono', when:'pomeriggio'},
      {id:uid(), label:'Schermi spenti 30 minuti prima', when:'sera'},
      {id:uid(), label:'Tre cose per cui sei grata', when:'sera'}
    ],
    log:{}, journal:[], challenges:{}, moments:[], favAff:[], profile:null,
    xp:0, waterGoal:8, settings:Object.assign({}, DEFAULT_SETTINGS), vision:[], resets:[], badges:[], customChallenges:[]
  };
}
function normalize(s){
  const base = defaultState(s.name);
  const out = Object.assign(base, s);
  out.settings = Object.assign({}, DEFAULT_SETTINGS, s.settings || {});
  if(!Array.isArray(out.vision)) out.vision = [];
  if(!Array.isArray(out.resets)) out.resets = [];
  if(!Array.isArray(out.badges)) out.badges = [];
  if(!Array.isArray(out.journal)) out.journal = [];
  if(!Array.isArray(out.moments)) out.moments = [];
  if(!Array.isArray(out.customChallenges)) out.customChallenges = [];
  if(typeof out.xp !== 'number') out.xp = 0;
  if(typeof out.waterGoal !== 'number') out.waterGoal = 8;
  return out;
}
let S = null;
function load(){
  try { const raw = localStorage.getItem(LS); if(!raw) return null; const s = JSON.parse(raw); if(!s || s.v!==1) return null; return normalize(s); }
  catch(e){ return null; }
}
function save(){ try{ localStorage.setItem(LS, JSON.stringify(S)); }catch(e){ toast('Spazio pieno: elimina qualche ricordo'); } }
function logToday(){ const k = dkey(); if(!S.log[k]) S.log[k] = {}; return S.log[k]; }

/* ---------------- ui state ---------------- */
let tab = 'oggi';
let adding = null;
let writing = null;
let openCh = null;
let seg = 'ricordi';

/* ---------------- derived ---------------- */
function allChallenges(){ return CHALLENGES.concat((S && S.customChallenges) ? S.customChallenges : []); }
function ritualsOf(when){ return S.rituals.filter(r => r.when === when); }
function todayDone(){ const l = S.log[dkey()]; return (l && l.rituals) || []; }
function pctToday(){
  const total = S.rituals.length; if(!total) return 0;
  const done = todayDone().filter(id => S.rituals.some(r=>r.id===id)).length;
  return Math.round(done/total*100);
}
function hasActivity(k){
  const l = S.log[k]; if(!l) return false;
  if(l.rituals && l.rituals.length) return true;
  if(l.grat && l.grat.trim()) return true;
  if(l.mood && (l.mood.am != null || l.mood.pm != null)) return true;
  if(l.water) return true;
  if(l.awards && Object.keys(l.awards).length) return true;
  return S.journal.some(j => j.date === k);
}
function streak(){
  let d = new Date();
  if(!hasActivity(dkey(d))) d = addDays(d,-1);
  let n = 0;
  while(hasActivity(dkey(d))){ n++; d = addDays(d,-1); }
  return n;
}
function totalDays(){
  const keys = new Set(Object.keys(S.log).filter(hasActivity));
  S.journal.forEach(j => keys.add(j.date));
  return keys.size;
}
function affIdx(){ return dayOfYear() % AFFIRMATIONS.length; }
function anyAward(k){ return Object.values(S.log).some(l => l.awards && l.awards[k]); }

/* ---------------- xp, livelli, traguardi ---------------- */
const LEVEL_NAMES = ['Seme','Germoglio','Bocciolo','Prima luce','Rugiada','Luna crescente','Fiorita','TROIA'];
function levelInfo(xp){
  let l = 1;
  while(xp >= 100*l*(l+1)/2) l++;
  const prev = 100*(l-1)*l/2, next = 100*l*(l+1)/2;
  return {level:l, name:LEVEL_NAMES[Math.min(l-1, LEVEL_NAMES.length-1)], cur:xp-prev, need:next-prev};
}
function addXP(pts){
  const before = levelInfo(S.xp).level;
  S.xp += pts;
  const after = levelInfo(S.xp);
  if(after.level > before){
    setTimeout(() => { toast('Livello ' + after.level + ' · ' + after.name); burst(60); haptic([12,60,12]); sfx('level'); }, 420);
  }
}
function award(key, pts){
  const l = logToday(); l.awards = l.awards || {};
  if(l.awards[key]) return false;
  l.awards[key] = 1; addXP(pts); save(); return true;
}
const BADGES = [
  {id:'primo', i:'🌱', t:'Primo gesto', f:S => Object.values(S.log).some(l => l.rituals && l.rituals.length)},
  {id:'tre', i:'✨', t:'3 di fila', f:S => streak() >= 3},
  {id:'sette', i:'🌙', t:'7 di fila', f:S => streak() >= 7},
  {id:'diario', i:'✍️', t:'Prima pagina', f:S => S.journal.length >= 1},
  {id:'dieci', i:'📖', t:'Dieci pagine', f:S => S.journal.length >= 10},
  {id:'acqua', i:'💧', t:'Idratata', f:S => Object.values(S.log).some(l => (l.water||0) >= S.waterGoal)},
  {id:'respiro', i:'🫧', t:'Primo respiro', f:S => anyAward('breath')},
  {id:'focus', i:'⏳', t:'Concentrazione', f:S => anyAward('focus')},
  {id:'sfida', i:'🏁', t:'Sfida iniziata', f:S => Object.keys(S.challenges).length >= 1},
  {id:'ricordo', i:'📸', t:'Primo ricordo', f:S => S.moments.length >= 1},
  {id:'visione', i:'🌠', t:'Visione', f:S => S.vision.length >= 1},
  {id:'grat', i:'🪷', t:'Gratitudine', f:S => Object.values(S.log).some(l => l.grat && l.grat.trim())}
];
function checkBadges(){
  if(!S) return;
  const newly = [];
  BADGES.forEach(b => { if(!S.badges.includes(b.id) && b.f(S)){ S.badges.push(b.id); newly.push(b); } });
  if(newly.length){
    save();
    setTimeout(() => { const b = newly[0]; toast('Traguardo: ' + b.i + ' ' + b.t); burst(34); haptic([10,40,10]); }, 300);
  }
}

/* ---------------- suoni ---------------- */
let AC = null;
function ac(){
  if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ AC = null; } }
  if(AC && AC.state === 'suspended'){ try{ AC.resume(); }catch(e){} }
  return AC;
}
function tone(f, t0, dur, vol, type){
  const a = ac(); if(!a) return;
  try{
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    const now = a.currentTime + t0;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol || 0.06, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g).connect(a.destination);
    o.start(now); o.stop(now + dur + 0.06);
  }catch(e){}
}
function sfx(name){
  if(!S || !S.settings || !S.settings.sound) return;
  if(name === 'check'){ tone(660, 0, 0.16, 0.05); tone(990, 0.07, 0.22, 0.04); }
  else if(name === 'water'){ tone(880, 0, 0.09, 0.045); tone(1320, 0.05, 0.12, 0.025); }
  else if(name === 'level'){ tone(523, 0, 0.2, 0.05); tone(659, 0.1, 0.2, 0.05); tone(784, 0.2, 0.28, 0.05); tone(1047, 0.3, 0.45, 0.04); }
  else if(name === 'chime'){ tone(784, 0, 0.5, 0.045); tone(1175, 0.06, 0.6, 0.025); }
  else if(name === 'in'){ tone(392, 0, 0.9, 0.03); }
  else if(name === 'hold'){ tone(330, 0, 0.5, 0.02); }
  else if(name === 'out'){ tone(294, 0, 1.2, 0.03); }
}

/* ---------------- notifiche ---------------- */
function notifSupported(){ return 'Notification' in window; }
function notifGranted(){ return notifSupported() && Notification.permission === 'granted'; }
function showNotif(title, body, tag){
  if(!notifGranted()) return;
  const opts = {body, icon:'icons/icon-192.png', badge:'icons/icon-192.png', tag: tag || 'quella'};
  try{
    if(navigator.serviceWorker && navigator.serviceWorker.ready){
      navigator.serviceWorker.ready.then(reg => reg.showNotification(title, opts)).catch(() => { try{ new Notification(title, opts); }catch(e){} });
    } else {
      new Notification(title, opts);
    }
  }catch(e){}
}
function msUntil(hhmm, tomorrow){
  const p = String(hhmm || '').split(':').map(Number);
  if(p.length < 2 || isNaN(p[0])) return null;
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), p[0], p[1], 0, 0);
  if(d <= now || tomorrow) d.setDate(d.getDate() + 1);
  return d - now;
}
let notifTimer = null;
function scheduleReminders(){
  clearTimeout(notifTimer); notifTimer = null;
  if(!S || !S.settings.notif || !notifGranted()) return;
  const cands = [];
  ['remindAm','remindPm'].forEach(key => {
    const t = S.settings[key]; if(!t) return;
    const a = msUntil(t, false), b = msUntil(t, true);
    if(a != null) cands.push({ms: a, key});
    if(b != null) cands.push({ms: b, key});
  });
  if(!cands.length) return;
  cands.sort((x, y) => x.ms - y.ms);
  const next = cands[0];
  if(next.ms < 0 || next.ms > 86400000) return;
  notifTimer = setTimeout(() => {
    try{
      const k = dkey(); const l = S.log[k] || {};
      if(!l.remindDismiss){
        const doneIds = todayDone();
        const am = ritualsOf('mattina');
        const amDone = !am.length || am.every(r => doneIds.includes(r.id));
        const allDone = !S.rituals.length || S.rituals.every(r => doneIds.includes(r.id));
        const isAm = next.key === 'remindAm';
        if(isAm && !amDone) showNotif('TROIA', 'Buongiorno. I tuoi rituali del mattino ti aspettano.', 'am-' + k);
        else if(!isAm && !allDone) showNotif('TROIA', 'Ultimo giro: chiudi la giornata con un gesto per te.', 'pm-' + k);
      }
    }catch(e){}
    scheduleReminders();
  }, next.ms + 400);
}

/* ---------------- cartolina settimanale ---------------- */
function hexA(h, a){
  h = String(h || '#C4786E').trim().replace('#','');
  if(h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  if(isNaN(n)) return 'rgba(196,120,110,' + a + ')';
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}
function rr(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function spaced(ctx, txt, x, y, sp){
  try{ ctx.letterSpacing = sp + 'px'; }catch(e){}
  ctx.fillText(txt, x, y);
  try{ ctx.letterSpacing = '0px'; }catch(e){}
}
function wrapText(ctx, text, x, y, maxW, lh){
  const words = text.split(' '); let line = ''; let yy = y;
  words.forEach(w => {
    const test = line ? line + ' ' + w : w;
    if(ctx.measureText(test).width > maxW && line){ ctx.fillText(line, x, yy); yy += lh; line = w; }
    else line = test;
  });
  if(line) ctx.fillText(line, x, yy);
  return yy;
}
async function buildPostcard(){
  try{ if(document.fonts && document.fonts.ready) await document.fonts.ready; }catch(e){}
  const W = 1080, H = 1350;
  const cs = getComputedStyle(document.body);
  const v = n => cs.getPropertyValue(n).trim() || '#C4786E';
  const bg = v('--bg'), card = v('--card'), ink = v('--ink'), accent = v('--accent'), muted = v('--muted'), gold = v('--gold'), line = v('--line');
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');

  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  let g = x.createRadialGradient(W*0.92, 30, 10, W*0.92, 30, 980);
  g.addColorStop(0, hexA(accent, .34)); g.addColorStop(1, hexA(accent, 0));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(-30, H, 10, -30, H, 900);
  g.addColorStop(0, hexA(gold, .28)); g.addColorStop(1, hexA(gold, 0));
  x.fillStyle = g; x.fillRect(0, 0, W, H);

  rr(x, 54, 54, W-108, H-108, 60); x.fillStyle = card; x.fill();
  x.strokeStyle = line; x.lineWidth = 2; x.stroke();

  x.textAlign = 'left'; x.textBaseline = 'alphabetic';

  // brand
  x.fillStyle = accent; x.font = '500 26px Jost, sans-serif';
  spaced(x, 'QUELLA', 110, 158, 10);

  // date range
  const end = new Date(), start = addDays(end, -6);
  const range = (start.getDate() + ' ' + MESI[start.getMonth()].slice(0,3) + ' – ' + end.getDate() + ' ' + MESI[end.getMonth()]);
  x.fillStyle = muted; x.font = '400 24px Jost, sans-serif';
  spaced(x, range.toUpperCase(), 110, 202, 4);

  // title
  const rc = weekRecap();
  x.fillStyle = ink; x.font = 'italic 400 74px "Cormorant Garamond", Georgia, serif';
  const endY = wrapText(x, rc.line, 110, 310, W - 230, 86);

  // stats
  let active = 0, ritDone = 0;
  for(let i = 0; i < 7; i++){
    const k = dkey(addDays(new Date(), -i));
    if(hasActivity(k)) active++;
    const l = S.log[k]; if(l && l.rituals) ritDone += l.rituals.length;
  }
  const sy = Math.max(endY + 130, 560);
  const cols = [
    [String(active), 'giorni attivi'],
    [String(ritDone), 'rituali fatti'],
    [rc.avg == null ? '·' : EMO[Math.round(rc.avg)], 'umore medio']
  ];
  cols.forEach((c, i) => {
    const cx = 250 + i * 290;
    x.textAlign = 'center';
    if(i === 2){ x.font = '54px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; x.fillStyle = ink; x.fillText(rc.avg == null ? '·' : emof(rc.avg), cx, sy - 8); }
    else { x.font = '500 108px "Cormorant Garamond", Georgia, serif'; x.fillStyle = ink; x.fillText(c[0], cx, sy); }
    x.font = '400 21px Jost, sans-serif'; x.fillStyle = muted;
    spaced(x, c[1].toUpperCase(), cx, sy + 44, 3);
  });
  x.textAlign = 'left';

  // divider
  const dy = sy + 110;
  x.strokeStyle = line; x.lineWidth = 2; x.beginPath(); x.moveTo(110, dy); x.lineTo(W - 110, dy); x.stroke();

  // mood week
  const my = dy + 40;
  rc.cols.forEach((c, i) => {
    const cx = 110 + (W - 220) * (i + 0.5) / 7;
    x.textAlign = 'center';
    x.font = '46px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    x.globalAlpha = c.val == null ? .25 : 1;
    x.fillText(c.val == null ? '·' : emof(c.val), cx, my + 52);
    x.globalAlpha = 1;
    x.font = '400 21px Jost, sans-serif'; x.fillStyle = (c.today ? accent : muted);
    spaced(x, c.day.toUpperCase(), cx, my + 96, 2);
  });
  x.textAlign = 'left';

  // top ritual
  const ty = my + 190;
  x.fillStyle = muted; x.font = '400 21px Jost, sans-serif';
  spaced(x, 'RITUALE PIÙ FEDELE', 110, ty, 3);
  x.fillStyle = ink; x.font = '500 46px "Cormorant Garamond", Georgia, serif';
  x.fillText(rc.topRit ? rc.topRit.label : '—', 110, ty + 62, W - 230);

  // footer
  x.fillStyle = accent; x.font = '400 30px Jost, sans-serif';
  x.fillText('✦  ' + streak() + (streak() === 1 ? ' giorno di fila' : ' giorni di fila'), 110, H - 170);
  x.fillStyle = muted; x.font = '400 22px Jost, sans-serif';
  x.textAlign = 'right';
  x.fillText('fatta con TROIA', W - 110, H - 170);
  x.textAlign = 'left';

  return cv;
}
function openPostcard(){
  openSheet('<div class="sh"><h2>La tua settimana</h2><button class="icon-btn" id="sh-close" aria-label="Chiudi">×</button></div>'
    + '<img class="preview-img" id="pc-img" style="display:block;border-radius:18px;max-height:none;object-fit:contain" alt="">'
    + '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn" id="pc-dl" style="flex:1">Scarica</button><button class="btn line" id="pc-share">Condividi</button></div>'
    + '<p style="font-size:12px;color:var(--muted);margin:12px 0 0">Immagine 1080×1350, pronta per storie o WhatsApp.</p>', close => {
    buildPostcard().then(cv => {
      $('#pc-img').src = cv.toDataURL('image/jpeg', 0.92);
      $('#pc-dl').addEventListener('click', () => {
        cv.toBlob(b => {
          const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'quella-settimana-' + dkey() + '.jpg';
          document.body.appendChild(a); a.click(); a.remove(); toast('Cartolina salvata');
        }, 'image/jpeg', 0.92);
      });
      $('#pc-share').addEventListener('click', async () => {
        try{
          const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92));
          const file = new File([blob], 'quella-settimana.jpg', {type:'image/jpeg'});
          if(navigator.canShare && navigator.canShare({files: [file]})) await navigator.share({files: [file], title: 'La mia settimana su TROIA'});
          else toast('Condivisione non disponibile qui: scaricala');
        }catch(e){}
      });
    }).catch(() => toast('Non riesco a creare la cartolina'));
  });
}

/* ---------------- shell ---------------- */
function renderShell(){
  const h = new Date().getHours();
  const greet = h < 6 ? 'Ancora sveglia' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  $('#topdate').textContent = fmtDay(new Date());
  $('#tophello').innerHTML = esc(greet) + (S.name ? ', <em>' + esc(S.name) + '</em>' : '');
  const st = streak();
  $('#topstreak').innerHTML = '<span>' + (st>0 ? '✦' : '✧') + '</span> <b>' + st + '</b> ' + (st===1 ? 'giorno' : 'giorni');
  $('#topbar').style.display = '';
  $('#tabbar').style.display = '';
  $$('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  document.body.dataset.vibe = (S && S.settings && S.settings.vibe) || 'albicocca';
}

function render(){
  if(!S || onb.active){ document.body.dataset.vibe = (S && S.settings && S.settings.vibe) || 'albicocca'; renderOnboard(); return; }
  checkBadges();
  renderShell();
  const v = $('#view');
  if(tab === 'oggi') v.innerHTML = viewOggi();
  else if(tab === 'diario') v.innerHTML = viewDiario();
  else if(tab === 'sfide') v.innerHTML = viewSfide();
  else if(tab === 'ricordi') v.innerHTML = viewRicordi();
  else v.innerHTML = viewIo();
  v.classList.remove('view-anim'); void v.offsetWidth; v.classList.add('view-anim');
  wire();
}

/* ---------------- onboarding: quiz ---------------- */
const onb = {step:0, name:'', answers:{areas:[]}, plan:null, edit:false, active:false};

function startQuiz(edit){
  onb.active = true; onb.edit = !!edit; onb.step = 0; onb.plan = null;
  if(edit && S){
    onb.name = S.name || '';
    onb.answers = Object.assign({areas:[]}, (S.profile && S.profile.answers) || {});
    onb.step = 1;
  } else {
    onb.name = ''; onb.answers = {areas:[]}; onb.step = 0;
  }
  render();
}

function renderOnboard(){
  $('#topbar').style.display = 'none';
  $('#tabbar').style.display = 'none';
  const v = $('#view');
  const backBtn = onb.step > 0 && onb.step <= QUIZ.length
    ? '<button class="q-back" id="q-back" aria-label="Indietro">‹</button>'
    : (onb.edit ? '<button class="q-back" id="q-back" aria-label="Chiudi">×</button>' : '<span style="width:36px"></span>');
  const allDots = on => '<div class="q-dots">' + Array.from({length: QUIZ.length + 1}, (_,i) => '<i class="' + (i <= on ? 'on' : '') + '"></i>').join('') + '</div>';
  let body = '';

  if(onb.step === 0){
    body = allDots(0)
      + '<h2 class="q-title">Prima di tutto,<br>come ti chiami?</h2>'
      + '<p class="q-sub">Solo per salutarti bene domani mattina.</p>'
      + '<input id="onb-name" class="q-name" type="text" placeholder="Il tuo nome" maxlength="24" autocomplete="off">'
      + '<div class="q-foot"><button class="btn block" id="onb-go">Continua</button>'
      + '<p style="margin-top:16px;font-size:12px;color:var(--muted);text-align:center">Poi sette domande veloci: il percorso si adatta a te.</p></div>';
  } else if(onb.step <= QUIZ.length){
    const q = QUIZ[onb.step - 1];
    const cur = onb.answers[q.id];
    const sel = val => q.kind === 'multi' ? (cur || []).includes(val) : cur === val;
    const opts = q.options.map(o =>
      '<button class="q-opt' + (sel(o.v) ? ' sel' : '') + '" data-act="q-opt" data-qid="' + q.id + '" data-v="' + o.v + '">'
      + '<span class="mk"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5 10-11"/></svg></span>'
      + '<span class="t"><span class="l">' + esc(o.label) + '</span>' + (o.hint ? '<span class="h">' + esc(o.hint) + '</span>' : '') + '</span></button>'
    ).join('');
    const foot = q.kind === 'multi'
      ? '<div class="q-foot"><div class="q-hintline">' + ((cur || []).length) + (cur && cur.length === 1 ? ' scelta' : ' scelte') + '</div><button class="btn block" id="q-next">Continua</button></div>'
      : '';
    body = allDots(onb.step) + '<h2 class="q-title">' + esc(q.title) + '</h2><p class="q-sub">' + esc(q.sub) + '</p><div class="q-opts">' + opts + '</div>' + foot;
  } else {
    const p = onb.plan;
    const labels = {mattina:'Mattina', pomeriggio:'Pomeriggio', sera:'Sera'};
    const ch = CHALLENGES.find(c => c.id === p.challenge);
    body = allDots(onb.step)
      + '<p class="eyebrow">Il tuo percorso</p>'
      + '<h2 class="q-title">' + esc(onb.name || 'Questa sei tu') + ', ecco da dove partiamo.</h2>'
      + '<p class="q-sub">' + esc(p.lines[0] || '') + ' ' + (p.lines[1] || '') + '</p>'
      + '<ul class="q-plan">' + p.rituals.map(r => '<li><span class="w">' + labels[r.when] + '</span><span>' + esc(r.label) + '</span></li>').join('') + '</ul>'
      + '<div class="q-challenge"><div class="k">Sfida consigliata per te</div><b>' + esc(ch.emoji + ' ' + ch.title) + '</b><span>' + esc(p.challengeWhy) + '</span></div>'
      + '<div class="q-foot"><button class="btn block" id="onb-go">' + (onb.edit ? 'Aggiorna il mio percorso' : 'Inizia adesso') + '</button></div>';
  }

  v.innerHTML = '<div id="quiz"><div class="q-top"><span class="q-brand">TROIA</span>' + backBtn + '</div>' + body + '</div>';

  const back = $('#q-back');
  if(back) back.addEventListener('click', () => {
    haptic(6);
    if(onb.edit && onb.step <= 1){ onb.active = false; onb.edit = false; render(); return; }
    onb.step = Math.max(0, onb.step - 1); if(onb.step > QUIZ.length) onb.step = QUIZ.length; renderOnboard();
  });
  const nameInput = $('#onb-name');
  if(nameInput){
    nameInput.value = onb.name || '';
    nameInput.addEventListener('input', () => { onb.name = nameInput.value; });
    nameInput.addEventListener('keydown', e => { if(e.key === 'Enter') $('#onb-go').click(); });
    setTimeout(() => nameInput.focus(), 80);
  }
  const goBtn = $('#onb-go');
  if(goBtn) goBtn.addEventListener('click', () => {
    haptic(8);
    if(onb.step === 0){
      onb.name = (nameInput.value || '').trim();
      if(!onb.name){ toast('Scrivi il tuo nome'); return; }
      onb.step = 1; renderOnboard(); return;
    }
    if(onb.edit && S){
      S.rituals = onb.plan.rituals;
      S.profile = {answers: onb.answers, challenge: onb.plan.challenge, lines: onb.plan.lines, doneAt: dkey()};
      Object.values(S.log).forEach(l => { if(l.rituals) l.rituals = []; });
      onb.active = false; onb.edit = false;
      save(); toast('Percorso aggiornato ✦'); tab = 'oggi'; render(); return;
    }
    S = defaultState(onb.name);
    S.rituals = onb.plan.rituals;
    S.profile = {answers: onb.answers, challenge: onb.plan.challenge, lines: onb.plan.lines, doneAt: dkey()};
    onb.active = false;
    save(); burst(50); tab = 'oggi'; render();
  });

  $$('#quiz [data-act="q-opt"]').forEach(el => {
    el.addEventListener('click', () => {
      haptic(8);
      const q = QUIZ.find(x => x.id === el.dataset.qid);
      const val = el.dataset.v;
      if(q.kind === 'multi'){
        const arr = onb.answers[q.id] = (onb.answers[q.id] || []).slice();
        const i = arr.indexOf(val);
        if(i >= 0) arr.splice(i,1); else arr.push(val);
        renderOnboard();
      } else {
        onb.answers[q.id] = val;
        if(onb.step === QUIZ.length){ onb.plan = buildPlan(onb.answers); onb.step = QUIZ.length + 1; }
        else onb.step++;
        renderOnboard();
      }
    });
  });

  const nextBtn = $('#q-next');
  if(nextBtn) nextBtn.addEventListener('click', () => {
    haptic(8);
    const q = QUIZ[onb.step - 1];
    const arr = onb.answers[q.id] || [];
    if(!arr.length){ toast('Scegli almeno una cosa'); return; }
    if(onb.step === QUIZ.length){ onb.plan = buildPlan(onb.answers); onb.step = QUIZ.length + 1; }
    else onb.step++;
    renderOnboard();
  });
}

/* ---------------- reminder ---------------- */
function reminderFor(){
  if(!S) return null;
  const k = dkey(); const l = S.log[k] || {};
  if(l.remindDismiss) return null;
  const now = new Date(); const hm = pad(now.getHours()) + ':' + pad(now.getMinutes());
  const doneIds = todayDone();
  const am = ritualsOf('mattina');
  const amDone = !am.length || am.every(r => doneIds.includes(r.id));
  if(S.settings.remindAm && hm >= S.settings.remindAm && hm < '13:00' && !amDone) return {slot:'am', text:'Buongiorno. I tuoi rituali del mattino ti aspettano.'};
  const allDone = !S.rituals.length || S.rituals.every(r => doneIds.includes(r.id));
  if(S.settings.remindPm && hm >= S.settings.remindPm && !allDone) return {slot:'pm', text:'Ultimo giro: chiudi la giornata con un gesto per te.'};
  return null;
}

/* ---------------- OGGI ---------------- */
function viewOggi(){
  const k = dkey(); const l = S.log[k] || {};
  const pct = pctToday();
  const circ = 2 * Math.PI * 44;
  const dash = circ - circ * pct/100;
  const total = S.rituals.length;
  const doneIds = todayDone();
  const done = doneIds.filter(id => S.rituals.some(r=>r.id===id)).length;
  const msg = pct === 0 ? 'Scegli un gesto piccolo. Basta uno.' : pct < 50 ? 'Ci sei. Continua così.' : pct < 100 ? 'Sei quasi arrivata.' : 'Fatto. Sei quella.';
  let html = '';

  const nudge = reminderFor();
  if(nudge) html += '<div class="nudge"><span class="ic">' + (nudge.slot === 'am' ? '🌤️' : '🌙') + '</span><span>' + nudge.text + '</span><button class="x" data-act="nudge-x" aria-label="Chiudi">×</button></div>';

  html += '<section class="card hero">'
    + '<div class="ring"><svg width="104" height="104" viewBox="0 0 104 104">'
    + '<circle cx="52" cy="52" r="44" fill="none" stroke="var(--line)" stroke-width="7"/>'
    + '<circle cx="52" cy="52" r="44" fill="none" stroke="url(#grad)" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dash.toFixed(1) + '" style="transition:stroke-dashoffset .6s"/>'
    + '<defs><linearGradient id="grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--gold)"/></linearGradient></defs>'
    + '</svg><div class="val"><b>' + pct + '<span style="font-size:14px">%</span></b><span>oggi</span></div></div>'
    + '<div class="txt"><p class="big">' + msg + '</p><small>' + done + ' di ' + total + ' rituali fatti</small></div>'
    + '</section>';

  // water
  const water = l.water || 0, goal = S.waterGoal || 8;
  html += '<section class="card"><div class="water-top"><h2 style="margin:0">Acqua</h2><b>' + water + '<small> / ' + goal + '</small></b></div>'
    + '<p class="lead" style="margin:4px 0 10px">Un dito per bicchiere. Tocca l\u2019ultimo per correggere.</p><div class="glasses">';
  for(let i = 0; i < goal; i++) html += '<button class="glass' + (i < water ? ' on' : '') + '" data-act="water" data-i="' + (i+1) + '" aria-label="Bicchiere ' + (i+1) + '"><i></i></button>';
  html += '</div></section>';

  // rituals
  const WHEN = [['mattina','☀️','Mattina'],['pomeriggio','🌤️','Pomeriggio'],['sera','🌙','Sera']];
  html += '<section class="card"><h2>I tuoi rituali</h2><p class="lead">Piccoli gesti, ogni giorno. Tocca per segnare.</p><div class="blocks">';
  WHEN.forEach(([w, ico, lbl]) => {
    const list = ritualsOf(w);
    const nd = list.filter(r => doneIds.includes(r.id)).length;
    html += '<div class="block"><div class="bh"><div class="t"><span class="ico">' + ico + '</span>' + lbl + '</div>'
      + '<div style="display:flex;align-items:center;gap:8px"><span class="c">' + nd + '/' + list.length + '</span>'
      + '<button class="icon-btn" data-act="add-open" data-when="' + w + '" aria-label="Aggiungi rituale">+</button></div></div>';
    list.forEach(r => {
      const d = doneIds.includes(r.id);
      html += '<div class="rit' + (d?' done':'') + '" data-act="rit" data-id="' + r.id + '">'
        + '<div class="box"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5 10-11"/></svg></div>'
        + '<div class="lb">' + esc(r.label) + '</div>'
        + '<button class="del ed" data-act="rit-edit" data-id="' + r.id + '" aria-label="Modifica">✎</button>'
        + '<button class="del" data-act="rit-del" data-id="' + r.id + '" aria-label="Elimina">×</button></div>';
    });
    html += '</div>';
  });
  html += '</div></section>';

  // tools
  html += '<section class="card"><h2>Un momento per te</h2><p class="lead">Due strumenti per cambiare registro.</p><div class="tools">'
    + '<button class="tool" data-act="breath"><b>Respira</b><span>3 respiri guidati</span></button>'
    + '<button class="tool" data-act="focus-open"><b>Messa a fuoco</b><span>timer 10 · 25 · 45</span></button></div></section>';

  // mood
  const mood = l.mood || {};
  html += '<section class="card"><h2>Come stai?<span class="sub">due check-in</span></h2><p class="lead">Nessuna serie da non rompere. Solo come ti senti, adesso.</p><div class="stack">';
  [['am','Mattina'],['pm','Sera']].forEach(([slot, lbl]) => {
    const cur = mood[slot];
    html += '<div class="checkin"><div class="lbl"><span>' + lbl + '</span><span>' + (cur!=null ? EMO[cur] : '—') + '</span></div><div class="emojis">';
    EMO.forEach((e,i) => html += '<button data-act="mood" data-slot="' + slot + '" data-i="' + i + '" class="' + (cur===i?'on':'') + '" aria-label="' + e + '">' + e + '</button>');
    html += '</div></div>';
  });
  html += '</div></section>';

  // gratitude
  html += '<section class="card grat"><h2>Gratitudine</h2><p class="lead">Una piccola cosa, oggi.</p>'
    + '<textarea id="grat" maxlength="400" placeholder="Oggi sono grata per…">' + esc(l.grat || '') + '</textarea>'
    + '<div class="saved-note" id="grat-note"></div></section>';

  // affirmation
  const i = affIdx();
  html += '<section class="card affirm"><p class="eyebrow">Affermazione di oggi</p>'
    + '<blockquote>“' + esc(AFFIRMATIONS[i]) + '”</blockquote>'
    + '<div class="row"><button class="btn" data-act="mirror">Modalità specchio</button>'
    + '<button class="btn ghost" data-act="aff-save">' + (S.favAff.includes(i) ? '♥ Salvata' : '♡ Salva') + '</button></div></section>';

  return html;
}

/* ---------------- DIARIO ---------------- */
function viewDiario(){
  if(writing){
    return '<section class="card journal-write">'
      + '<p class="eyebrow">' + fmtDay(new Date()) + '</p>'
      + '<button class="prompt-btn" style="width:100%;margin-bottom:14px" data-act="write-cancel">' + esc(writing.prompt) + '</button>'
      + '<textarea id="j-text" placeholder="Scrivi, senza giudizio…"></textarea>'
      + '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn" data-act="write-save" style="flex:1">Salva nel diario</button>'
      + '<button class="btn line" data-act="write-cancel">Annulla</button></div></section>';
  }
  const today = dkey();
  const doneToday = S.journal.some(j => j.date === today);
  let html = '';
  html += '<section class="card"><h2>Un piccolo dialogo<span class="sub">con te stessa</span></h2>'
    + '<p class="lead">' + (doneToday ? 'Oggi hai già scritto. Puoi aggiungere altro, se vuoi.' : 'Scegli uno spunto e regalati qualche minuto.') + '</p>'
    + '<div class="prompt-list">';
  const picks = [PROMPTS[(dayOfYear()*3) % PROMPTS.length], PROMPTS[(dayOfYear()*3+5) % PROMPTS.length], PROMPTS[(dayOfYear()*3+9) % PROMPTS.length]];
  picks.forEach(p => html += '<button class="prompt-btn" data-act="write" data-p="' + esc(p) + '">' + esc(p) + '</button>');
  html += '<button class="prompt-btn" style="font-family:var(--sans);font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)" data-act="write" data-p="Pagina libera">Pagina libera</button>';
  html += '</div></section>';

  const list = [...S.journal].sort((a,b) => b.ts - a.ts);
  html += '<section style="display:flex;flex-direction:column;gap:10px">';
  if(!list.length) html += '<div class="card empty"><span class="e">✍️</span>Il diario è ancora bianco.<br>La prima pagina è la più difficile.</div>';
  list.slice(0, 60).forEach(j => {
    html += '<article class="entry"><div class="eh"><span class="d">' + fmtShort(j.date) + '</span><button class="del" data-act="j-del" data-id="' + j.id + '" aria-label="Elimina">×</button></div>'
      + '<div class="q">' + esc(j.prompt) + '</div><div class="body">' + esc(j.text) + '</div></article>';
  });
  html += '</section>';
  return html;
}

/* ---------------- SFIDE ---------------- */
function chProgress(id){
  const c = allChallenges().find(x => x.id === id);
  const st = S.challenges[id];
  if(!st || !c) return 0;
  const d = Object.values(st.done || {}).filter(Boolean).length;
  return Math.min(100, Math.round(d / c.days * 100));
}
function viewSfide(){
  if(openCh){
    const c = allChallenges().find(x => x.id === openCh);
    if(!c || !S.challenges[c.id]){
      // sfida non più valida
      openCh = null;
    } else {
    const st = S.challenges[c.id];
    const dayNow = Math.min(c.days, diffDays(st.start, dkey()) + 1);
    const pct = chProgress(c.id);
    let html = '<button class="btn line sm" style="margin-bottom:4px" data-act="ch-back">← Tutte le sfide</button>';
    html += '<section class="card"><p class="eyebrow">Sfida in corso · giorno ' + dayNow + ' di ' + c.days + '</p>'
      + '<h2>' + c.emoji + ' ' + c.title + '</h2><div class="foot" style="margin:12px 0"><div class="bar"><i style="width:' + pct + '%"></i></div><span class="pct">' + pct + '%</span></div>'
      + '<p class="lead">' + esc(c.desc) + '</p>';
    c.tasks.forEach((t, idx) => {
      const n = idx + 1;
      const done = st.done && st.done[n];
      const locked = n > dayNow;
      html += '<div class="day-task' + (done?' done':'') + (locked?' locked':'') + (n===dayNow && !locked?' today':'') + '" ' + (locked ? '' : 'data-act="ch-day" data-id="' + c.id + '" data-n="' + n + '"') + '>'
        + '<div class="n">' + (done ? '✓' : n) + '</div><div class="t">' + esc(t) + '</div></div>';
    });
    html += '</section>';
    html += '<button class="btn line block" data-act="ch-leave" data-id="' + c.id + '">Lascia la sfida</button>';
    if(c.custom) html += '<button class="btn line block" data-act="ch-del-custom" data-id="' + c.id + '" style="margin-top:10px;color:#B4544D;border-color:#E9CFC9">Elimina questa sfida</button>';
    return html;
    }
  }
  let html = '<section class="card" style="padding-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px"><div><h2>Scegli la tua sfida</h2><p class="lead" style="margin:4px 0 0">Una alla volta, con calma. I giorni si sbloccano uno per giorno.</p></div>'
    + '<button class="btn soft sm" data-act="ch-add">+ Crea</button></section>';
  allChallenges().forEach(c => {
    const st = S.challenges[c.id];
    html += '<div class="challenge">' + (c.custom ? '<button class="ch-x" data-act="ch-del-custom" data-id="' + c.id + '" aria-label="Elimina sfida">×</button>' : '')
      + '<h3>' + c.emoji + ' ' + esc(c.title) + (c.custom ? '<span class="ch-tag">tua</span>' : '') + '</h3><div class="meta">' + c.days + ' giorni' + (S.profile && S.profile.challenge === c.id ? ' · consigliata per te' : '') + '</div><p class="desc">' + esc(c.desc) + '</p>';
    if(st){
      const dayNow = Math.min(c.days, diffDays(st.start, dkey()) + 1);
      const pct = chProgress(c.id);
      html += '<div class="foot"><div class="bar"><i style="width:' + pct + '%"></i></div><span class="pct">' + pct + '%</span></div>'
        + '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn sm" style="flex:1" data-act="ch-open" data-id="' + c.id + '">Continua · giorno ' + dayNow + '</button></div>';
    } else {
      html += '<div class="foot"><span class="pct">' + c.days + ' piccoli passi</span><button class="btn sm" data-act="ch-join" data-id="' + c.id + '">Inizia</button></div>';
    }
    html += '</div>';
  });
  return html;
}

/* ---------------- RICORDI / VISIONE ---------------- */
function viewRicordi(){
  let html = '<div class="seg"><button class="' + (seg==='ricordi'?'on':'') + '" data-act="seg" data-v="ricordi">Ricordi</button>'
    + '<button class="' + (seg==='visione'?'on':'') + '" data-act="seg" data-v="visione">Visione</button></div>';

  if(seg === 'ricordi'){
    const list = [...S.moments].sort((a,b) => (b.date||'').localeCompare(a.date||''));
    html += '<section class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><h2 style="margin:0">La tua settimana</h2><p class="lead" style="margin:4px 0 0">I momenti che vuoi tenere.</p></div>'
      + '<button class="btn sm" data-act="mem-add">+ Ricordo</button></section>';
    if(!list.length){
      html += '<div class="card empty"><span class="e">🕯️</span>Ancora nessun ricordo.<br>Aggiungi una foto o una frase di oggi.</div>';
    } else {
      html += '<div class="mem-grid">';
      list.forEach(m => {
        html += '<div class="mem">' + (m.img ? '<img src="' + m.img + '" alt="">' : '<div class="noimg">✧</div>')
          + '<span class="when">' + fmtShort(m.date) + '</span>'
          + '<button class="del" data-act="mem-del" data-id="' + m.id + '" aria-label="Elimina">×</button>'
          + '<div class="cap">' + esc(m.cap || '') + '</div></div>';
      });
      html += '</div>';
    }
    return html;
  }

  // vision board
  html += '<section class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><h2 style="margin:0">Dove sto andando</h2><p class="lead" style="margin:4px 0 0">Desideri, passi, piccole mete.</p></div>'
    + '<button class="btn sm" data-act="vis-add">+ Desiderio</button></section>';
  if(!S.vision.length){
    html += '<div class="card empty"><span class="e">🌠</span>La tua bacheca è vuota.<br>Scrivi una cosa che vuoi, e i passi per averla.</div>';
    return html;
  }
  S.vision.forEach(v => {
    html += '<div class="vis">' + (v.img ? '<img src="' + v.img + '" alt="">' : '') + '<div class="vb">'
      + '<div class="vh"><span class="d">' + fmtShort(v.date) + '</span><button data-act="vis-del" data-id="' + v.id + '" aria-label="Elimina">×</button></div>'
      + '<h3>' + esc(v.text) + '</h3>';
    (v.steps || []).forEach(s => {
      html += '<div class="step' + (s.done ? ' done' : '') + '" data-act="vis-step" data-id="' + v.id + '" data-sid="' + s.id + '">'
        + '<span class="bx"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5 10-11"/></svg></span><span>' + esc(s.t) + '</span></div>';
    });
    html += '</div></div>';
  });
  return html;
}

/* ---------------- IO ---------------- */
function weekRecap(){
  const cols = [];
  let mSum = 0, mN = 0, jDays = 0;
  for(let i = 6; i >= 0; i--){
    const d = addDays(new Date(), -i), k = dkey(d);
    const l = S.log[k] || {};
    let val = null;
    if(l.mood){
      const v = [l.mood.am, l.mood.pm].filter(x => x != null);
      if(v.length){ val = v.reduce((a,b) => a+b, 0) / v.length; mSum += val; mN++; }
    }
    if(S.journal.some(j => j.date === k)) jDays++;
    cols.push({day: GIORNI[d.getDay()].slice(0,3), val, today: i === 0});
  }
  // top ritual
  const counts = {};
  Object.values(S.log).forEach(l => (l.rituals || []).forEach(id => { counts[id] = (counts[id]||0)+1; }));
  let topId = null, topN = 0;
  Object.keys(counts).forEach(id => { if(counts[id] > topN){ topN = counts[id]; topId = id; } });
  const topRit = topId ? S.rituals.find(r => r.id === topId) : null;
  const avg = mN ? mSum/mN : null;
  let line = 'La settimana è ancora tutta da scrivere.';
  if(mN && avg >= 3.4) line = 'Una settimana luminosa: il tuo umore sta in alto.';
  else if(mN && avg >= 2.4) line = 'Una settimana in equilibrio, con qualche nuvola passeggera.';
  else if(mN) line = 'Una settimana pesante: hai tenuto duro, e conta.';
  return {cols, avg, jDays, topRit, topN, line};
}

function viewIo(){
  const st = streak();
  const li = levelInfo(S.xp);
  const bars = [];
  for(let i = 6; i >= 0; i--){
    const d = addDays(new Date(), -i), k = dkey(d);
    const l = S.log[k];
    const done = l && l.rituals ? l.rituals.length : 0;
    const pct = S.rituals.length ? Math.round(done / S.rituals.length * 100) : 0;
    bars.push('<div class="col' + (i===0?' today':'') + '"><i style="height:' + Math.max(4, pct) + '%"></i><span>' + GIORNI[d.getDay()].slice(0,3) + '</span></div>');
  }
  const rc = weekRecap();
  const favs = S.favAff.map(i => AFFIRMATIONS[i]).filter(Boolean);
  let html = '';

  html += '<section class="card"><h2>Ciao' + (S.name ? ', ' + esc(S.name) : '') + '</h2><p class="lead">Da ' + fmtShort(S.created) + ' stai costruendo la tua versione di te.</p>'
    + '<div class="stats"><div class="stat"><b>' + st + '</b><span>di fila</span></div>'
    + '<div class="stat"><b>' + totalDays() + '</b><span>' + (totalDays()===1 ? 'giorno' : 'giorni') + '</span></div>'
    + '<div class="stat"><b>' + S.journal.length + '</b><span>' + (S.journal.length===1 ? 'pagina' : 'pagine') + '</span></div></div>'
    + '<div class="lvl" style="margin-top:16px"><div class="lvl-head"><b>Livello ' + li.level + ' · ' + li.name + '</b><span>' + li.cur + ' / ' + li.need + ' XP</span></div>'
    + '<div class="bar"><i style="width:' + Math.min(100, Math.round(li.cur/li.need*100)) + '%"></i></div></div></section>';

  if(S.profile){
    const p = S.profile;
    const areaLabel = {mattina:'Mattine', sonno:'Sonno', pelle:'Pelle', movimento:'Movimento', mente:'Mente', alimentazione:'Cibo e acqua', digitale:'Meno schermo', casa:'Casa'};
    const chp = CHALLENGES.find(c => c.id === p.challenge);
    html += '<section class="card"><p class="eyebrow">Il tuo punto di partenza</p>'
      + '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">' + (p.answers.areas||[]).map(a => '<span class="chip on" style="font-size:12px;padding:6px 11px">' + esc(areaLabel[a]||a) + '</span>').join('') + '</div>'
      + '<p class="lead">' + esc((p.lines||[]).join(' ')) + '</p>'
      + (chp ? '<p class="lead" style="margin-bottom:14px">Sfida consigliata: <span style="font-weight:400;color:var(--ink)">' + chp.emoji + ' ' + esc(chp.title) + '</span></p>' : '')
      + '<button class="btn soft sm" data-act="quiz-redo">Rifai il quiz</button></section>';
  }

  // weekly recap
  html += '<section class="card"><h2>Questa settimana</h2><p class="lead">' + esc(rc.line) + '</p>'
    + '<div class="mweek">' + rc.cols.map(c => {
      const h = c.val == null ? 6 : Math.round(18 + c.val * 20);
      return '<div class="col' + (c.today?' today':'') + '"><i style="height:' + h + '%"></i><em>' + (c.val == null ? '·' : emof(c.val)) + '</em><span>' + c.day + '</span></div>';
    }).join('') + '</div>'
    + '<p class="lead" style="margin:12px 0 0">Diario: <b style="font-weight:400;color:var(--ink)">' + rc.jDays + '/7</b> giorni · Rituale più fedele: <b style="font-weight:400;color:var(--ink)">' + (rc.topRit ? esc(rc.topRit.label) + ' (' + rc.topN + ')' : '—') + '</b></p>'
    + '<button class="btn soft sm" data-act="postcard" style="margin-top:14px">Crea la cartolina</button>'
    + '</section>';

  html += '<section class="card"><h2>Rituali della settimana</h2><div class="week">' + bars.join('') + '</div></section>';

  // badges
  html += '<section class="card"><h2>Traguardi<span class="sub">' + S.badges.length + ' di ' + BADGES.length + '</span></h2><div class="badges">'
    + BADGES.map(b => '<div class="badge ' + (S.badges.includes(b.id) ? 'on' : 'off') + '"><i>' + b.i + '</i><span>' + b.t + '</span></div>').join('')
    + '</div></section>';

  // affirmation favs
  html += '<section class="card"><h2>Le tue affermazioni</h2>';
  if(!favs.length) html += '<p class="lead" style="margin:0">Tocca ♡ su un\u2019affermazione in Oggi per ritrovarla qui.</p>';
  else html += favs.map(f => '<blockquote style="font-family:var(--serif);font-style:italic;font-size:18px;line-height:1.4;margin:0 0 10px">“' + esc(f) + '”</blockquote>').join('');
  html += '</section>';

  // monthly reset
  const lastReset = S.resets[0];
  html += '<section class="card"><h2>Reset mensile</h2><p class="lead">Quattro domande per chiudere il mese e aprirne uno nuovo con intenzione.</p>'
    + (lastReset ? '<p class="lead" style="margin-bottom:12px">Ultimo: ' + fmtShort(lastReset.date) + ' — <i>' + esc(lastReset.a[3] || lastReset.a[2] || '') + '</i></p>' : '')
    + '<button class="btn soft sm" data-act="reset-open">Fai il reset</button></section>';

  // vibes
  const VIBES = [['albicocca','#C4786E'],['salvia','#75906C'],['lavanda','#8F76B6'],['notte','#3A3135']];
  html += '<section class="card"><h2>Vibe</h2><p class="lead">Cambia l\u2019umore dell\u2019app.</p><div class="vibes">'
    + VIBES.map(v => '<button class="vibe ' + (S.settings.vibe === v[0] ? 'on' : '') + '" data-act="vibe" data-v="' + v[0] + '"><i style="background:' + v[1] + '"></i>' + v[0] + '</button>').join('')
    + '</div></section>';

  // reminders & sound
  html += '<section class="card"><h2>Promemoria e suoni</h2>'
    + '<div class="sw"><label>Suoni morbidi</label><button class="tgl ' + (S.settings.sound ? 'on' : '') + '" data-act="sound-tgl" aria-label="Suoni"><i></i></button></div>'
    + '<div class="sw"><label>Notifiche</label><button class="tgl ' + ((S.settings.notif && notifGranted()) ? 'on' : '') + '" data-act="notif-tgl" aria-label="Notifiche"><i></i></button></div>'
    + '<p class="lead" style="margin:12px 0 6px">Un pensiero gentile all\u2019ora che scegli.</p>'
    + '<div class="sw"><label>Mattina</label><input type="time" data-rem="remindAm" value="' + esc(S.settings.remindAm || '') + '"></div>'
    + '<div class="sw"><label>Sera</label><input type="time" data-rem="remindPm" value="' + esc(S.settings.remindPm || '') + '"></div>'
    + '<p class="lead" style="margin:12px 0 0;font-size:12px">Le notifiche arrivano anche ad app chiusa quando TROIA è pubblicata in HTTPS e installata in home.</p></section>';

  // data
  html += '<section class="card"><h2>I tuoi dati</h2><p class="lead">Tutto resta su questo telefono. Fai un backup ogni tanto.</p>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn soft sm" data-act="export">Esporta backup</button>'
    + '<button class="btn line sm" data-act="import">Importa backup</button>'
    + '<input type="file" id="imp-file" accept="application/json,.json" style="display:none"></div></section>';

  html += '<section class="card"><h2>Installa sul telefono</h2><p class="lead" style="margin-bottom:8px"><b>iPhone:</b> apri il link in Safari → Condividi → “Aggiungi a Home”.</p>'
    + '<p class="lead" style="margin-bottom:8px"><b>Android:</b> Chrome → menu ⋮ → “Installa app”.</p>'
    + '<p class="lead" style="margin:0">Poi si apre come un\u2019app vera, anche senza internet.</p></section>';

  html += '<section class="card"><h2>Reset</h2><p class="lead">Cancella tutto e ricomincia da zero. Non si torna indietro.</p>'
    + '<button class="btn line sm" data-act="reset" style="color:#B4544D;border-color:#E9CFC9">Cancella tutti i dati</button></section>';

  return html;
}

/* ---------------- overlays ---------------- */
function closeOverlay(){ $('#mirror-root').innerHTML = ''; if(breathState){ clearTimeout(breathState.timer); breathState = null; } if(focusState){ clearInterval(focusState.timer); focusState = null; } }

function openMirror(){
  const i = affIdx();
  $('#mirror-root').innerHTML = '<div id="mirror"><button class="icon-btn m-close" id="m-close" aria-label="Chiudi">×</button>'
    + '<p class="eyebrow" style="color:#C7A79A">Modalità specchio</p>'
    + '<blockquote>“' + esc(AFFIRMATIONS[i]) + '”</blockquote>'
    + '<p class="hint">Dillo ad alta voce, guardandoti negli occhi.</p></div>';
  $('#m-close').addEventListener('click', closeOverlay);
}

let breathState = null;
function openBreath(){
  const root = $('#mirror-root');
  root.innerHTML = '<div id="breath" class="ovl"><button class="icon-btn m-close" id="b-close" aria-label="Chiudi">×</button>'
    + '<p class="eyebrow">Respiro guidato</p>'
    + '<div class="b-circle" id="b-circle"><span id="b-phase">Inspira</span></div>'
    + '<p class="hint" id="b-count">3 respiri</p>'
    + '<div class="ovl-foot"><button class="btn light sm" id="b-add">+1 respiro</button></div></div>';
  const st = {left:3, i:0, timer:null};
  breathState = st;
  const phases = [['Inspira', 4, 'in'], ['Trattieni', 4, 'hold'], ['Espira', 6, 'out']];
  const circle = $('#b-circle'), lab = $('#b-phase'), cnt = $('#b-count');
  const tick = () => {
    if(st.left <= 0){ closeOverlay(); award('breath', 4); sfx('chime'); toast('Respirato ✦'); burst(18); return; }
    const p = phases[st.i];
    lab.textContent = p[0];
    cnt.textContent = st.left + (st.left === 1 ? ' respiro' : ' respiri');
    circle.style.transitionDuration = p[1] + 's';
    circle.style.transform = p[2] === 'out' ? 'scale(.62)' : 'scale(1)';
    haptic(p[2] === 'in' ? 12 : 6);
    sfx(p[2]);
    st.timer = setTimeout(() => {
      if(p[2] === 'out') st.left--;
      st.i = (st.i + 1) % 3;
      tick();
    }, p[1] * 1000);
  };
  $('#b-add').addEventListener('click', () => { st.left++; haptic(8); cnt.textContent = st.left + ' respiri'; });
  $('#b-close').addEventListener('click', closeOverlay);
  tick();
}

let focusState = null;
function openFocus(){
  const root = $('#mirror-root');
  root.innerHTML = '<div id="focus" class="ovl"><button class="icon-btn m-close" id="f-close" aria-label="Chiudi">×</button>'
    + '<p class="eyebrow">Messa a fuoco</p>'
    + '<div class="f-time" id="f-time">25:00</div>'
    + '<p class="hint" id="f-sub">Scegli quanto tempo. Poi il mondo può aspettare.</p>'
    + '<div class="f-opts" id="f-opts">'
    + '<button class="btn light sm" data-min="10">10 min</button>'
    + '<button class="btn light sm" data-min="25">25 min</button>'
    + '<button class="btn light sm" data-min="45">45 min</button></div>'
    + '<div class="ovl-foot" id="f-ctrl" style="display:none"><button class="btn light sm" id="f-pause">Pausa</button><button class="btn light sm" id="f-stop">Ferma</button></div></div>';
  const timeEl = $('#f-time');
  $('#f-close').addEventListener('click', closeOverlay);
  $$('#f-opts [data-min]').forEach(b => b.addEventListener('click', () => {
    const mins = Number(b.dataset.min);
    const st = {left: mins*60, total: mins*60, paused:false, timer:null};
    focusState = st;
    haptic(10);
    $('#f-opts').style.display = 'none';
    $('#f-ctrl').style.display = 'flex';
    $('#f-sub').textContent = 'Respira. Sei nel tuo tempo.';
    const renderT = () => { timeEl.textContent = mmss(st.left); };
    renderT();
    st.timer = setInterval(() => {
      if(st.paused) return;
      st.left--;
      renderT();
      if(st.left <= 0){
        clearInterval(st.timer);
        closeOverlay();
        award('focus', 8);
        sfx('chime');
        toast('Sessione chiusa ✦');
        burst(30);
        haptic([10,50,10]);
      }
    }, 1000);
    $('#f-pause').addEventListener('click', () => {
      st.paused = !st.paused;
      $('#f-pause').textContent = st.paused ? 'Riprendi' : 'Pausa';
      haptic(6);
    });
    $('#f-stop').addEventListener('click', () => { if(st.left < st.total) award('focus', 4); closeOverlay(); });
  }));
}

/* ---------------- sheets ---------------- */
function openSheet(html, onOpen){
  $('#sheet').innerHTML = html;
  $('#sheet-wrap').classList.add('open');
  const close = () => { $('#sheet-wrap').classList.remove('open'); $('#sheet').innerHTML = ''; };
  const c = $('#sh-close'); if(c) c.addEventListener('click', close);
  if(onOpen) onOpen(close);
  return close;
}
$('#sheet-wrap').addEventListener('click', e => { if(e.target.id === 'sheet-wrap'){ e.currentTarget.classList.remove('open'); $('#sheet').innerHTML = ''; } });

function pickImage(inputId, prevId, cb){
  const inp = $('#' + inputId);
  inp.addEventListener('change', e => {
    const f = e.target.files && e.target.files[0]; if(!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const max = 640, sc = Math.min(1, max / Math.max(im.width, im.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        const data = cv.toDataURL('image/jpeg', 0.6);
        cb(data);
        const pr = $('#' + prevId); if(pr){ pr.src = data; pr.style.display = 'block'; }
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
  });
}

function openMemSheet(){
  let imgData = null;
  openSheet('<div class="sh"><h2>Un ricordo</h2><button class="icon-btn" id="sh-close" aria-label="Chiudi">×</button></div>'
    + '<div class="field"><label>Una foto (facoltativa)</label><input type="file" id="mem-img" accept="image/*"></div>'
    + '<img class="preview-img" id="mem-prev" alt="">'
    + '<div class="field"><label>Cosa vuoi ricordare</label><textarea id="mem-cap" maxlength="140" placeholder="Un momento, una frase, un odore…"></textarea></div>'
    + '<button class="btn block" id="mem-save">Tieni questo ricordo</button>', close => {
    pickImage('mem-img', 'mem-prev', d => { imgData = d; });
    $('#mem-save').addEventListener('click', () => {
      const cap = ($('#mem-cap').value || '').trim();
      if(!cap && !imgData){ toast('Aggiungi una foto o una frase'); return; }
      const id = uid();
      S.moments.push({id, date:dkey(), cap, img:imgData || null});
      award('m:' + id, 5);
      save(); close(); render(); toast('Ricordo salvato ✦'); burst(16); sfx('check');
    });
  });
}

function openVisionSheet(){
  let imgData = null;
  openSheet('<div class="sh"><h2>Un desiderio</h2><button class="icon-btn" id="sh-close" aria-label="Chiudi">×</button></div>'
    + '<div class="field"><label>Una foto (facoltativa)</label><input type="file" id="vis-img" accept="image/*"></div>'
    + '<img class="preview-img" id="vis-prev" alt="">'
    + '<div class="field"><label>Cosa vuoi</label><input type="text" id="vis-text" maxlength="80" placeholder="Es. Una casa con la luce del mattino"></div>'
    + '<div class="field"><label>I piccoli passi (uno per riga)</label><textarea id="vis-steps" placeholder="Trovare un quartiere verde&#10;Risparmiare 100 € al mese"></textarea></div>'
    + '<button class="btn block" id="vis-save">Appendi in bacheca</button>', close => {
    pickImage('vis-img', 'vis-prev', d => { imgData = d; });
    $('#vis-save').addEventListener('click', () => {
      const text = ($('#vis-text').value || '').trim();
      if(!text){ toast('Scrivi cosa desideri'); return; }
      const steps = ($('#vis-steps').value || '').split('\n').map(t => t.trim()).filter(Boolean).map(t => ({id:uid(), t, done:false}));
      const id = uid();
      S.vision.unshift({id, text, img:imgData || null, date:dkey(), steps});
      award('v:' + id, 6);
      save(); close(); seg = 'visione'; render(); toast('Aggiunto alla tua bacheca ✦'); burst(16); sfx('check');
    });
  });
}

function openRitualSheet(id, when){
  const r = id ? S.rituals.find(x => x.id === id) : null;
  let selWhen = r ? r.when : (when || 'mattina');
  openSheet('<div class="sh"><h2>' + (r ? 'Modifica rituale' : 'Nuovo rituale') + '</h2><button class="icon-btn" id="sh-close" aria-label="Chiudi">×</button></div>'
    + '<div class="field"><label>Cosa vuoi fare</label><input type="text" id="rit-label" maxlength="60" placeholder="Es. Dieci minuti di stretching"></div>'
    + '<div class="field"><label>Quando</label><div class="pills" id="rit-pills">'
    + [['mattina','Mattina'],['pomeriggio','Pomeriggio'],['sera','Sera']].map(p => '<button class="pill' + (selWhen === p[0] ? ' on' : '') + '" data-w="' + p[0] + '">' + p[1] + '</button>').join('')
    + '</div></div>'
    + '<button class="btn block" id="rit-save">' + (r ? 'Salva le modifiche' : 'Aggiungi rituale') + '</button>'
    + (r ? '<button class="btn line block" id="rit-remove" style="margin-top:10px;color:#B4544D;border-color:#E9CFC9">Elimina rituale</button>' : ''), close => {
    const inp = $('#rit-label');
    if(r) inp.value = r.label;
    setTimeout(() => inp.focus(), 120);
    inp.addEventListener('keydown', e => { if(e.key === 'Enter') $('#rit-save').click(); });
    $$('#rit-pills .pill').forEach(p => p.addEventListener('click', () => {
      selWhen = p.dataset.w; haptic(8);
      $$('#rit-pills .pill').forEach(q => q.classList.toggle('on', q === p));
    }));
    $('#rit-save').addEventListener('click', () => {
      const v = (inp.value || '').trim();
      if(!v){ toast('Scrivi il rituale'); return; }
      if(r){ r.label = v; r.when = selWhen; toast('Rituale aggiornato ✦'); }
      else { S.rituals.push({id:uid(), label:v, when:selWhen}); toast('Rituale aggiunto ✦'); }
      save(); close(); render(); sfx('check'); haptic(10);
    });
    const rm = $('#rit-remove');
    if(rm) rm.addEventListener('click', () => {
      if(!confirm('Eliminare questo rituale?')) return;
      S.rituals = S.rituals.filter(x => x.id !== r.id);
      Object.values(S.log).forEach(l => { if(l.rituals) l.rituals = l.rituals.filter(x => x !== r.id); });
      save(); close(); render(); toast('Rituale eliminato');
    });
  });
}

const CH_EMO = ['🌷','🌅','🌿','📖','✨','🧘','🏡','💪','🎨','🌙','🕯️','🍵'];
function openChallengeSheet(){
  let emo = '✨';
  openSheet('<div class="sh"><h2>La tua sfida</h2><button class="icon-btn" id="sh-close" aria-label="Chiudi">×</button></div>'
    + '<div class="field"><label>Simbolo</label><div class="emos" id="ch-emos">' + CH_EMO.map(e => '<button class="emo' + (e === emo ? ' on' : '') + '" data-e="' + e + '">' + e + '</button>').join('') + '</div></div>'
    + '<div class="field"><label>Nome della sfida</label><input type="text" id="ch-title" maxlength="44" placeholder="Es. Dieci giorni di stretching"></div>'
    + '<div class="field"><label>Una riga per presentarla (facoltativo)</label><input type="text" id="ch-desc" maxlength="110" placeholder="Perché la vuoi fare"></div>'
    + '<div class="field"><label>I giorni, uno per riga</label><textarea id="ch-steps" placeholder="Allunga la schiena 5 minuti&#10;Bevi due litri d\u2019acqua&#10;A letto entro le 23"></textarea></div>'
    + '<button class="btn block" id="ch-save">Crea la sfida</button>', close => {
    $$('#ch-emos .emo').forEach(b => b.addEventListener('click', () => {
      emo = b.dataset.e; haptic(8);
      $$('#ch-emos .emo').forEach(q => q.classList.toggle('on', q === b));
    }));
    $('#ch-save').addEventListener('click', () => {
      const title = ($('#ch-title').value || '').trim();
      const steps = ($('#ch-steps').value || '').split('\n').map(t => t.trim()).filter(Boolean).slice(0, 60);
      if(!title){ toast('Dai un nome alla sfida'); return; }
      if(!steps.length){ toast('Scrivi almeno un giorno'); return; }
      S.customChallenges.push({id:'c' + uid(), custom:true, emoji:emo, title, desc:($('#ch-desc').value || '').trim() || 'Una sfida tua, fatta a modo tuo.', days:steps.length, tasks:steps});
      save(); close(); render(); toast('Sfida creata ✦'); burst(20); sfx('chime'); haptic(10);
    });
  });
}

const RESET_Q = ['Cosa lascio andare di questo mese?', 'Cosa voglio tenere?', 'Cosa coltivo il mese prossimo?', 'Una parola per questo mese'];
function openResetSheet(){
  openSheet('<div class="sh"><h2>Reset mensile</h2><button class="icon-btn" id="sh-close" aria-label="Chiudi">×</button></div>'
    + RESET_Q.map((q, i) => '<div class="field"><label>' + q + '</label><textarea id="rq' + i + '" maxlength="400"></textarea></div>').join('')
    + '<button class="btn block" id="reset-save">Chiudi il mese</button>', close => {
    $('#reset-save').addEventListener('click', () => {
      const a = RESET_Q.map((_, i) => ($('#rq' + i).value || '').trim());
      if(!a.some(Boolean)){ toast('Scrivi almeno una riga'); return; }
      S.resets.unshift({id:uid(), date:dkey(), a});
      award('reset:' + dkey(), 15);
      save(); close(); render(); toast('Mese chiuso, si riparte ✦'); burst(24);
    });
  });
}

/* ---------------- wiring ---------------- */
function wire(){
  $$('#view [data-act]').forEach(el => {
    const act = el.dataset.act;
    if(act === 'rit'){
      el.addEventListener('click', e => {
        if(e.target.closest('[data-act="rit-del"],[data-act="rit-edit"]')) return;
        haptic(8);
        const l = logToday();
        l.rituals = l.rituals || [];
        const id = el.dataset.id;
        const i = l.rituals.indexOf(id);
        if(i >= 0){ l.rituals.splice(i,1); save(); render(); return; }
        l.rituals.push(id);
        sfx('check');
        award('r:' + id, 5);
        save();
        render();
        if(pctToday() === 100 && !l.celebrated){
          l.celebrated = 1; save();
          burst(80); haptic([12,50,12]);
          toast('Giornata intera ✦');
        }
      });
    }
    if(act === 'rit-del'){
      el.addEventListener('click', e => {
        e.stopPropagation(); haptic(6);
        const id = el.dataset.id;
        S.rituals = S.rituals.filter(r => r.id !== id);
        Object.values(S.log).forEach(l => { if(l.rituals) l.rituals = l.rituals.filter(x => x !== id); });
        save(); render();
      });
    }
    if(act === 'water'){
      el.addEventListener('click', () => {
        haptic(8);
        const l = logToday(); const i = Number(el.dataset.i);
        l.water = (l.water === i) ? i - 1 : i;
        if(l.water < 0) l.water = 0;
        sfx('water');
        if(l.water >= S.waterGoal && award('water', 5)){ toast('Giornata idratata ✦'); burst(30); sfx('level'); }
        save(); render();
      });
    }
    if(act === 'add-open') el.addEventListener('click', () => { haptic(8); openRitualSheet(null, el.dataset.when); });
    if(act === 'rit-edit') el.addEventListener('click', e => { e.stopPropagation(); haptic(8); openRitualSheet(el.dataset.id); });
    if(act === 'ch-add') el.addEventListener('click', () => { haptic(8); openChallengeSheet(); });
    if(act === 'ch-del-custom'){
      el.addEventListener('click', e => {
        e.stopPropagation();
        const id = el.dataset.id;
        if(!confirm('Eliminare questa sfida? Non si torna indietro.')) return;
        S.customChallenges = S.customChallenges.filter(c => c.id !== id);
        delete S.challenges[id];
        if(openCh === id) openCh = null;
        save(); render(); toast('Sfida eliminata');
      });
    }
    if(act === 'mood'){
      el.addEventListener('click', () => {
        haptic(8);
        const l = logToday(); l.mood = l.mood || {};
        const slot = el.dataset.slot, i = Number(el.dataset.i);
        l.mood[slot] = l.mood[slot] === i ? null : i;
        award('mood', 3);
        save(); render();
      });
    }
    if(act === 'nudge-x') el.addEventListener('click', () => { const l = logToday(); l.remindDismiss = 1; save(); render(); });
    if(act === 'mirror') el.addEventListener('click', () => { haptic(10); openMirror(); });
    if(act === 'breath') el.addEventListener('click', () => { haptic(10); openBreath(); });
    if(act === 'focus-open') el.addEventListener('click', () => { haptic(10); openFocus(); });
    if(act === 'aff-save'){
      el.addEventListener('click', () => {
        haptic(8);
        const i = affIdx(); const p = S.favAff.indexOf(i);
        if(p >= 0) S.favAff.splice(p,1); else S.favAff.push(i);
        save(); render();
      });
    }
    if(act === 'write'){
      el.addEventListener('click', () => { writing = {prompt: el.dataset.p}; render(); const ta = $('#j-text'); if(ta) ta.focus(); });
    }
    if(act === 'write-cancel') el.addEventListener('click', () => { writing = null; render(); });
    if(act === 'write-save'){
      el.addEventListener('click', () => {
        const ta = $('#j-text'); const text = (ta.value || '').trim();
        if(!text){ toast('Scrivi qualcosa, anche una riga'); return; }
        const id = uid();
        S.journal.push({id, date:dkey(), ts:Date.now(), prompt: writing.prompt, text});
        sfx('chime');
        award('j:' + id, 5);
        writing = null; save(); render(); toast('Salvato nel diario ✦'); burst(14); haptic(10);
      });
    }
    if(act === 'j-del'){
      el.addEventListener('click', () => { if(!confirm('Eliminare questa pagina?')) return; const id = el.dataset.id; S.journal = S.journal.filter(j => j.id !== id); save(); render(); });
    }
    if(act === 'ch-join'){
      el.addEventListener('click', () => { S.challenges[el.dataset.id] = {start: dkey(), done:{}}; save(); render(); toast('Sfida iniziata. Giorno 1 è oggi.'); burst(20); haptic(12); });
    }
    if(act === 'ch-open') el.addEventListener('click', () => { openCh = el.dataset.id; render(); });
    if(act === 'ch-back') el.addEventListener('click', () => { openCh = null; render(); });
    if(act === 'ch-day'){
      el.addEventListener('click', () => {
        haptic(10);
        const c = el.dataset.id, n = Number(el.dataset.n);
        const st = S.challenges[c]; if(!st) return;
        st.done = st.done || {};
        if(st.done[n]) delete st.done[n];
        else {
          st.done[n] = true;
          sfx('chime');
          award('ch:' + c + ':' + n, 8);
          const def = allChallenges().find(x => x.id === c);
          if(def && Object.values(st.done).filter(Boolean).length === def.days){ burst(70); toast('Sfida completata ✦'); sfx('level'); }
        }
        save(); render();
      });
    }
    if(act === 'ch-leave'){
      el.addEventListener('click', () => { if(!confirm('Lasciare la sfida? I progressi verranno persi.')) return; delete S.challenges[el.dataset.id]; openCh = null; save(); render(); });
    }
    if(act === 'seg') el.addEventListener('click', () => { seg = el.dataset.v; haptic(6); render(); });
    if(act === 'mem-add') el.addEventListener('click', openMemSheet);
    if(act === 'vis-add') el.addEventListener('click', openVisionSheet);
    if(act === 'reset-open') el.addEventListener('click', openResetSheet);
    if(act === 'quiz-redo') el.addEventListener('click', () => startQuiz(true));
    if(act === 'postcard') el.addEventListener('click', () => { haptic(8); openPostcard(); });
    if(act === 'sound-tgl'){
      el.addEventListener('click', () => { S.settings.sound = !S.settings.sound; haptic(8); save(); if(S.settings.sound) sfx('chime'); render(); });
    }
    if(act === 'notif-tgl'){
      el.addEventListener('click', async () => {
        haptic(8);
        if(!notifSupported()){ toast('Questo browser non supporta le notifiche'); return; }
        if(Notification.permission === 'denied'){ toast('Notifiche bloccate: riattivale dalle impostazioni del browser'); return; }
        if(notifGranted()){
          S.settings.notif = !S.settings.notif; save(); scheduleReminders(); render(); return;
        }
        try{
          const perm = await Notification.requestPermission();
          if(perm === 'granted'){
            S.settings.notif = true; save();
            showNotif('TROIA', 'Ok, ci sono. Ti ricorderò con dolcezza di prenderti il tuo momento.', 'welcome');
            scheduleReminders();
            toast('Notifiche attive ✦');
          } else toast('Va bene, niente notifiche');
        }catch(e){ toast('Non riesco a chiedere il permesso'); }
        render();
      });
    }
    if(act === 'mem-del'){
      el.addEventListener('click', () => { const id = el.dataset.id; S.moments = S.moments.filter(m => m.id !== id); save(); render(); });
    }
    if(act === 'vis-del'){
      el.addEventListener('click', () => { const id = el.dataset.id; S.vision = S.vision.filter(v => v.id !== id); save(); render(); });
    }
    if(act === 'vis-step'){
      el.addEventListener('click', () => {
        haptic(8);
        const v = S.vision.find(x => x.id === el.dataset.id); if(!v) return;
        const s = (v.steps || []).find(x => x.id === el.dataset.sid); if(!s) return;
        s.done = !s.done;
        if(v.steps.length && v.steps.every(x => x.done)){ burst(40); toast('Desiderio: un passo dopo l\u2019altro ✦'); }
        save(); render();
      });
    }
    if(act === 'vibe'){
      el.addEventListener('click', () => { S.settings.vibe = el.dataset.v; haptic(8); save(); render(); });
    }
    if(act === 'export'){
      el.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(S, null, 2)], {type:'application/json'});
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'quella-backup-' + dkey() + '.json';
        document.body.appendChild(a); a.click(); a.remove(); toast('Backup scaricato');
      });
    }
    if(act === 'import') el.addEventListener('click', () => $('#imp-file').click());
    if(act === 'reset'){
      el.addEventListener('click', () => {
        if(!confirm('Cancellare tutti i dati? Non si torna indietro.')) return;
        if(!confirm('Sicura? Ultima occasione.')) return;
        localStorage.removeItem(LS); S = null; render();
      });
    }
  });

  const grat = $('#grat');
  if(grat){
    let h;
    grat.addEventListener('input', () => {
      clearTimeout(h);
      h = setTimeout(() => {
        const l = logToday(); l.grat = grat.value;
        if(grat.value.trim()) award('grat', 2);
        save();
        const n = $('#grat-note'); if(n) n.textContent = 'Salvato ✓';
      }, 400);
    });
    grat.addEventListener('blur', () => { const n = $('#grat-note'); if(n) n.textContent = ''; });
  }
  const imp = $('#imp-file');
  if(imp){
    imp.addEventListener('change', () => {
      const f = imp.files && imp.files[0]; if(!f) return;
      const r = new FileReader();
      r.onload = () => {
        try{
          const d = JSON.parse(r.result);
          if(!d || d.v !== 1) throw new Error('bad');
          if(!confirm('Sostituire i dati attuali con il backup?')) return;
          S = normalize(Object.assign(defaultState(d.name), d)); save(); tab = 'oggi'; render(); toast('Backup ripristinato');
        }catch(e){ toast('File non valido'); }
      };
      r.readAsText(f);
    });
  }
  $$('#view input[type=time][data-rem]').forEach(inp => {
    inp.addEventListener('change', () => { S.settings[inp.dataset.rem] = inp.value; save(); toast('Promemoria aggiornato'); });
  });
}

/* ---------------- tabs & swipe ---------------- */
function switchTab(t){
  if(t === tab) return;
  tab = t; openCh = null; writing = null; adding = null;
  haptic(5);
  render();
  window.scrollTo({top:0, behavior:'smooth'});
}
$$('#tabbar button').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

let tx0 = 0, ty0 = 0;
const viewEl = $('#view');
viewEl.addEventListener('touchstart', e => { const t = e.changedTouches[0]; tx0 = t.clientX; ty0 = t.clientY; }, {passive:true});
viewEl.addEventListener('touchend', e => {
  if(!S || onb.active) return;
  const t = e.changedTouches[0]; const dx = t.clientX - tx0, dy = t.clientY - ty0;
  if(Math.abs(dx) > 70 && Math.abs(dy) < 50){
    const order = ['oggi','diario','sfide','ricordi','io'];
    const i = order.indexOf(tab) + (dx < 0 ? 1 : -1);
    if(i >= 0 && i < order.length) switchTab(order[i]);
  }
}, {passive:true});

/* ---------------- boot ---------------- */
S = load();
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') scheduleReminders(); });
render();
scheduleReminders();

if('serviceWorker' in navigator && location.protocol.startsWith('http')){
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
}

})();
