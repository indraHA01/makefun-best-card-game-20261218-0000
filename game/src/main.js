// Lanternfall — a card duel on the Sunken Stair.
// You are the last lamplighter of a drowned lighthouse. Marrow, Keeper of the
// Undertow, climbs the flooded stair each night to snuff the lamp. Play creatures
// into three lanes; they clash lane against lane, the tide floods one lane a round
// (+1 strike there), and whoever's hull reaches zero sinks. Original cards, art
// (CSS gradients + glyphs) and sounds (WebAudio synthesis) — no assets, no network.

const $ = (s) => document.querySelector(s);
const LANES = [
  { name: 'The Stair',   glyph: '≋' },
  { name: 'The Gallery', glyph: '✧' },
  { name: 'The Lamp Room', glyph: '✦' },
];
// Suits of the Sunken Stair: Lantern, Tide, Anchor, Moon.
const SUITS = { lantern: '✦', tide: '≈', anchor: '⚓', moon: '☾' };

// Card pool. fx: rush (strikes the round it arrives), guard (must be fought first
// is inherent to lanes — guard instead soaks +2 hull damage when it dies),
// draw, heal, burn (damage the enemy hull on arrival), mend (heal your hull),
// drown (destroy the opposing creature in its lane on arrival, if weaker),
// swell (gain +1/+1 each round it survives), echo (return to hand when it dies).
const POOL = [
  { name: 'Gloam Eel',        suit: 'tide',    cost: 1, atk: 2, hp: 1, fx: 'rush',  hue: 190, glyph: '∿', text: 'Rush. It is already behind you.' },
  { name: 'Brass Hermit',     suit: 'anchor',  cost: 1, atk: 1, hp: 4, fx: 'guard', hue: 36,  glyph: '⌂', text: 'Guard. His shell is a riveted door.' },
  { name: 'Paper Kraken',     suit: 'moon',    cost: 2, atk: 3, hp: 2, fx: 'echo',  hue: 265, glyph: '✿', text: 'Echo: returns to your hand when it dies.' },
  { name: 'Salt Widow',       suit: 'moon',    cost: 2, atk: 2, hp: 3, fx: 'draw',  hue: 300, glyph: '♱', text: 'On arrival: draw a card from the wreck.' },
  { name: 'Cinder Moth',      suit: 'lantern', cost: 2, atk: 3, hp: 1, fx: 'burn',  hue: 18,  glyph: '✺', text: 'On arrival: singe the enemy hull for 1.' },
  { name: 'Tidepool Oracle',  suit: 'tide',    cost: 3, atk: 2, hp: 4, fx: 'draw',  hue: 168, glyph: '◉', text: 'On arrival: draw a card. She saw you coming.' },
  { name: 'Wick Golem',       suit: 'lantern', cost: 3, atk: 3, hp: 4, fx: 'swell', hue: 44,  glyph: '♨', text: 'Swell: +1/+1 at each round\u2019s end.' },
  { name: 'Drowned Chorister',suit: 'moon',    cost: 3, atk: 4, hp: 3, fx: '',      hue: 230, glyph: '♪', text: 'She sings the water into the walls.' },
  { name: 'Anchor Saint',     suit: 'anchor',  cost: 4, atk: 2, hp: 7, fx: 'guard', hue: 210, glyph: '⚓', text: 'Guard. She holds the stair alone.' },
  { name: 'Lantern Leviathan',suit: 'lantern', cost: 5, atk: 6, hp: 5, fx: '',      hue: 28,  glyph: '☀', text: 'Its light has teeth.' },
  { name: 'Undertow Duchess', suit: 'tide',    cost: 5, atk: 4, hp: 6, fx: 'drown', hue: 200, glyph: '♛', text: 'On arrival: drown the creature facing her if it is weaker.' },
  { name: 'Mending Kelp',     suit: 'tide',    cost: 2, atk: 1, hp: 3, fx: 'mend',  hue: 140, glyph: '❦', text: 'On arrival: mend your hull for 2.' },
  { name: 'Storm Petrel',     suit: 'moon',    cost: 3, atk: 4, hp: 2, fx: 'rush',  hue: 250, glyph: '➶', text: 'Rush. It rides the gale down the stair.' },
  { name: 'Furnace Crab',     suit: 'lantern', cost: 4, atk: 5, hp: 4, fx: 'burn',  hue: 8,   glyph: '♜', text: 'On arrival: singe the enemy hull for 1.' },
  { name: 'The Ninth Bell',   suit: 'anchor',  cost: 6, atk: 5, hp: 8, fx: 'swell', hue: 52,  glyph: '♟', text: 'Swell: +1/+1 at each round\u2019s end. It tolls for Marrow.' },
  { name: 'Glass Serpent',    suit: 'tide',    cost: 4, atk: 5, hp: 3, fx: 'echo',  hue: 180, glyph: '§', text: 'Echo: returns to your hand when it dies.' },
];

let uid = 1;
const makeCard = (def) => ({ ...def, id: uid++, maxhp: def.hp, fresh: true });
function buildDeck() {
  const deck = [];
  for (const def of POOL) { deck.push(makeCard(def)); deck.push(makeCard(def)); }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const G = {
  phase: 'title', // title | play | busy | over
  round: 1, flooded: 0, selected: -1, muted: false,
  you:  null, foe: null, log: [],
};
function newSide(name) {
  return { name, hull: 20, oil: 0, maxOil: 0, deck: buildDeck(), hand: [],
           lanes: [null, null, null], fatigue: 0 };
}
function draw(side, n = 1) {
  for (let i = 0; i < n; i++) {
    if (!side.deck.length) { side.fatigue++; side.hull -= side.fatigue; continue; }
    if (side.hand.length < 7) side.hand.push(side.deck.pop());
  }
}

// ---------- synthesized sound (no audio files) ----------
let actx = null;
function tone(freq, dur = 0.16, type = 'sine', gain = 0.12, slide = 0) {
  if (G.muted) return;
  try {
    actx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
  } catch { /* sound is decoration */ }
}
const sfx = {
  play: () => { tone(392, .14, 'triangle', .14); tone(587, .2, 'sine', .1); },
  hit:  () => tone(140, .22, 'sawtooth', .10, -70),
  hull: () => { tone(82, .5, 'sine', .22, -30); tone(55, .6, 'triangle', .16); },
  die:  () => tone(330, .4, 'sine', .1, -240),
  draw: () => tone(740, .09, 'triangle', .06, 160),
  win:  () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .5, 'triangle', .13), i * 150)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, .55, 'sine', .13), i * 190)),
};

// ---------- ambient sea: drifting motes of lamplight under water ----------
const sea = $('#sea'), sctx = sea.getContext('2d');
let motes = [];
function sizeSea() {
  sea.width = innerWidth; sea.height = innerHeight;
  motes = Array.from({ length: 90 }, () => ({
    x: Math.random() * sea.width, y: Math.random() * sea.height,
    r: .8 + Math.random() * 2.4, v: .08 + Math.random() * .35,
    gold: Math.random() < .45, ph: Math.random() * 6.28,
  }));
}
addEventListener('resize', sizeSea); sizeSea();
(function drift(t) {
  sctx.clearRect(0, 0, sea.width, sea.height);
  for (const m of motes) {
    m.y -= m.v; m.x += Math.sin(t / 1600 + m.ph) * .25;
    if (m.y < -6) { m.y = sea.height + 6; m.x = Math.random() * sea.width; }
    const tw = .35 + .65 * Math.abs(Math.sin(t / 900 + m.ph));
    sctx.beginPath(); sctx.arc(m.x, m.y, m.r, 0, 6.29);
    sctx.fillStyle = m.gold ? `rgba(244,201,93,${.5 * tw})` : `rgba(120,220,205,${.4 * tw})`;
    sctx.fill();
  }
  requestAnimationFrame(drift);
})(0);

// ---------- rendering ----------
const ribbon = (msg) => { $('#ribbon').textContent = msg; $('#status').textContent = msg; };
const oilPips = (s) => Array.from({ length: s.maxOil }, (_, i) =>
  `<span class="${i < s.oil ? '' : 'spent'}">✦</span>`).join('') || '—';

function cardHTML(c, foe = false) {
  const hurt = c.hp < c.maxhp ? ' hurt' : '';
  return `<div class="card${foe ? ' foe' : ''}" data-id="${c.id}">
    <div class="cost" title="Oil cost">${c.cost}</div>
    <div class="suit" title="${c.suit}">${SUITS[c.suit]}</div>
    <div class="name">${c.name}</div>
    <div class="art" style="background:radial-gradient(circle at 50% 32%, hsl(${c.hue} 72% 62%), hsl(${c.hue} 68% 30%) 78%)">${c.glyph}</div>
    <div class="text">${c.text}</div>
    ${c.fx ? `<div class="kw">${c.fx}</div>` : ''}
    <div class="stats">
      <div class="atk">${c.atk}<small>STRIKE</small></div>
      <div class="hp${hurt}">${c.hp}<small>HULL</small></div>
    </div></div>`;
}

function render() {
  const { you, foe } = G;
  $('#foebar').innerHTML = `
    <div class="who">Marrow<small>Keeper of the Undertow</small></div>
    <div class="hull">☾ <b>${Math.max(0, foe.hull)}</b></div>
    <div class="hullbar foe"><i style="width:${Math.max(0, foe.hull) * 5}%"></i></div>
    <div class="oil" title="Marrow's oil">${oilPips(foe)}</div>
    <div class="spacer"></div>
    <div id="foehand">${foe.hand.map(() => '<div class="cardback">☾</div>').join('')}</div>
    <div class="deckcount">deck ${foe.deck.length}</div>`;
  $('#youbar').innerHTML = `
    <div class="who">The Lamplighter<small>that's you</small></div>
    <div class="hull">✦ <b>${Math.max(0, you.hull)}</b></div>
    <div class="hullbar"><i style="width:${Math.max(0, you.hull) * 5}%"></i></div>
    <div class="oil" title="Your oil — spend it to play cards">${oilPips(you)}</div>
    <div class="deckcount">deck ${you.deck.length} · hand ${you.hand.length}</div>
    <div class="spacer"></div>
    <div class="roundbox"><div class="r">Round ${G.round}</div>
      <div class="t">the tide floods ${LANES[G.flooded].name} (+1 strike)</div></div>
    <button class="ghost" id="mutebtn">${G.muted ? 'Unmute (M)' : 'Mute (M)'}</button>
    <button id="endbtn" ${G.phase === 'play' ? '' : 'disabled'}>End turn — let them clash ▸</button>`;
  $('#endbtn').onclick = endTurn;
  $('#mutebtn').onclick = () => { G.muted = !G.muted; render(); };

  const sel = G.selected >= 0 ? you.hand[G.selected] : null;
  $('#table').innerHTML = LANES.map((lane, i) => {
    const f = foe.lanes[i], y = you.lanes[i];
    const target = sel && !y && G.phase === 'play';
    return `<div class="lane${i === G.flooded ? ' flooded' : ''}${target ? ' targetable' : ''}" data-lane="${i}">
      <div class="water"></div>
      <div class="lanename">${lane.glyph} ${lane.name}${i === G.flooded ? ' · flooded' : ''}</div>
      <div class="slot">${f ? cardHTML(f, true) : '<div class="emptyslot">☾</div>'}</div>
      <div class="vs">— ✦ —</div>
      <div class="slot">${y ? cardHTML(y) : `<div class="emptyslot">${target ? 'play here' : '✦'}</div>`}</div>
    </div>`;
  }).join('');
  document.querySelectorAll('.lane').forEach((el) =>
    el.onclick = () => playSelected(+el.dataset.lane));

  $('#hand').innerHTML = you.hand.map((c, i) => {
    const afford = c.cost <= you.oil && G.phase === 'play';
    return `<div style="position:relative">${cardHTML(c).replace('class="card"',
      `class="card${i === G.selected ? ' selected' : ''}${afford ? '' : ' unaffordable'}"`)}
      <span class="key" style="position:absolute;bottom:-11px;left:50%;transform:translateX(-50%);background:#10283c;color:var(--gold);border:1px solid var(--line);border-radius:6px;font-size:11px;padding:1px 7px">${i + 1}</span></div>`;
  }).join('') || '<div style="color:var(--dim);font-style:italic;padding-bottom:70px">Your hand is empty — the wreck gives what it gives.</div>';
  document.querySelectorAll('#hand .card').forEach((el, i) => el.onclick = () => selectCard(i));
}

function floatText(laneIdx, text, foeSide) {
  const lane = document.querySelectorAll('.lane')[laneIdx];
  if (!lane) return;
  const d = document.createElement('div');
  d.className = 'floatdmg'; d.textContent = text;
  d.style.left = '42%'; d.style.top = foeSide ? '18%' : '62%';
  lane.appendChild(d); setTimeout(() => d.remove(), 1100);
}
const cardEl = (c) => document.querySelector(`.card[data-id="${c.id}"]`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- playing cards ----------
function selectCard(i) {
  if (G.phase !== 'play') return;
  const c = G.you.hand[i];
  if (!c) return;
  if (c.cost > G.you.oil) { ribbon(`Not enough oil for ${c.name} — it needs ${c.cost}, you have ${G.you.oil}.`); return; }
  if (G.you.lanes.every(Boolean)) { ribbon('All three lanes are held. End the turn and let them clash.'); return; }
  G.selected = G.selected === i ? -1 : i;
  if (G.selected >= 0) ribbon(`${c.name} chosen — now pick a lane (or press Q / W / E).`);
  render();
}

function onArrival(side, foeSide, c, laneIdx) {
  const notes = [];
  if (c.fx === 'draw') { draw(side); notes.push(`${c.name} pulls a card from the wreck.`); }
  if (c.fx === 'burn') { foeSide.hull -= 1; notes.push(`${c.name} singes the enemy hull for 1.`); }
  if (c.fx === 'mend') { side.hull = Math.min(24, side.hull + 2); notes.push(`${c.name} mends the hull for 2.`); }
  if (c.fx === 'drown') {
    const victim = foeSide.lanes[laneIdx];
    if (victim && victim.atk < c.atk) {
      foeSide.lanes[laneIdx] = null;
      notes.push(`${c.name} drowns ${victim.name} outright.`);
      if (victim.fx === 'echo' && foeSide.hand.length < 7) foeSide.hand.push({ ...victim, hp: victim.maxhp });
    }
  }
  return notes;
}

function playCard(side, foeSide, handIdx, laneIdx) {
  const c = side.hand[handIdx];
  side.hand.splice(handIdx, 1);
  side.oil -= c.cost;
  c.fresh = c.fx !== 'rush'; // rush creatures may strike the round they arrive
  side.lanes[laneIdx] = c;
  return onArrival(side, foeSide, c, laneIdx);
}

function playSelected(laneIdx) {
  if (G.phase !== 'play' || G.selected < 0) return;
  if (G.you.lanes[laneIdx]) { ribbon(`${LANES[laneIdx].name} is already held by ${G.you.lanes[laneIdx].name}.`); return; }
  const c = G.you.hand[G.selected];
  const notes = playCard(G.you, G.foe, G.selected, laneIdx);
  G.selected = -1;
  sfx.play(); render();
  cardEl(c)?.classList.add('dealt');
  ribbon(notes[0] || `${c.name} takes ${LANES[laneIdx].name}.`);
  if (checkEnd()) return;
}

// Marrow's mind: value every (card, lane) by strike, body, flood bonus, arrival
// tricks and whether it answers a threat; play greedily while oil lasts, keep a
// cheap card back if the board is already hers.
function marrowTurn() {
  const { foe, you } = G, played = [];
  for (;;) {
    let best = null;
    foe.hand.forEach((c, hi) => {
      if (c.cost > foe.oil) return;
      foe.lanes.forEach((occ, li) => {
        if (occ) return;
        let score = c.atk * 2 + c.hp + (li === G.flooded ? 2.5 : 0);
        const threat = you.lanes[li];
        if (threat) {
          if (c.atk >= threat.hp) score += 5;               // trades up
          if (c.hp > threat.atk) score += 3;                // survives the clash
          if (c.fx === 'drown' && threat.atk < c.atk) score += 8;
        } else score += c.atk;                              // unguarded: hull damage
        if (c.fx === 'draw' || c.fx === 'mend') score += 2;
        if (c.fx === 'burn') score += you.hull <= 4 ? 9 : 1.5;
        if (c.fx === 'rush' && !threat) score += 3;
        score -= c.cost * 0.4;
        if (!best || score > best.score) best = { hi, li, score };
      });
    });
    if (!best) break;
    const c = foe.hand[best.hi];
    played.push({ c, notes: playCard(foe, you, best.hi, best.li) });
    if (checkEnd()) break;
  }
  return played;
}

// ---------- the clash ----------
async function clash() {
  const { you, foe } = G;
  for (let li = 0; li < 3; li++) {
    const y = you.lanes[li], f = foe.lanes[li];
    if (!y && !f) continue;
    const flood = li === G.flooded ? 1 : 0;
    if (y && !y.fresh) {
      cardEl(y)?.classList.add('lunge-up'); await wait(300);
      if (f) { f.hp -= y.atk + flood; floatText(li, `-${y.atk + flood}`, true); sfx.hit(); }
      else { foe.hull -= y.atk + flood; floatText(li, `-${y.atk + flood} hull`, true); sfx.hull();
             ribbon(`${y.name} strikes Marrow's hull for ${y.atk + flood}!`); }
      render(); await wait(420);
    }
    if (f && f.hp > 0 && !f.fresh) {
      cardEl(f)?.classList.add('lunge-down'); await wait(300);
      if (y && y.hp > 0) { y.hp -= f.atk + flood; floatText(li, `-${f.atk + flood}`, false); sfx.hit(); }
      else if (!y) { you.hull -= f.atk + flood; floatText(li, `-${f.atk + flood} hull`, false); sfx.hull();
             ribbon(`${f.name} strikes your hull for ${f.atk + flood}!`); }
      render(); await wait(420);
    }
    for (const [side, c] of [[you, y], [foe, f]]) {
      if (c && c.hp <= 0 && side.lanes[li] === c) {
        cardEl(c)?.classList.add('dying'); sfx.die();
        ribbon(`${c.name} sinks beneath the stair.`);
        await wait(560);
        side.lanes[li] = null;
        if (c.fx === 'guard') { side.hull = Math.min(24, side.hull + 2);
          ribbon(`${c.name}'s guard holds — hull mended for 2.`); }
        if (c.fx === 'echo' && side.hand.length < 7)
          side.hand.push({ ...c, hp: c.maxhp, fresh: true });
        render();
      }
    }
    if (checkEnd()) return;
  }
  for (const side of [you, foe]) for (const c of side.lanes) {
    if (!c) continue;
    c.fresh = false;
    if (c.fx === 'swell') { c.atk++; c.hp++; c.maxhp++; }
  }
}

function checkEnd() {
  if (G.phase === 'over') return true;
  const { you, foe } = G;
  if (foe.hull > 0 && you.hull > 0) return false;
  G.phase = 'over'; render();
  const won = foe.hull <= 0 && you.hull > 0;
  const drawGame = foe.hull <= 0 && you.hull <= 0;
  $('#endglyph').textContent = won ? '✦' : '☾';
  $('#endtitle').textContent = drawGame ? 'BOTH LAMPS SINK' : won ? 'THE LAMP HOLDS' : 'THE TIDE TAKES THE LAMP';
  $('#endsub').textContent = won ? 'Marrow retreats down the Sunken Stair'
    : drawGame ? 'the sea keeps both of you' : 'Marrow snuffs the light — this time';
  $('#endtext').textContent = won
    ? 'Dawn comes grey over a calm sea. Somewhere below, the Undertow is already '
      + 'gathering for tomorrow night — but tonight, the lamp burned, and ships found home.'
    : drawGame
    ? 'Hull and hull go down together, and the stair is quiet. The lamp gutters, '
      + 'catches, and waits for the next lamplighter.'
    : 'The last flame hisses out under black water. But a lamplighter is a stubborn '
      + 'thing: relight, reshuffle, and climb the stair again.';
  $('#endscore').textContent =
    `Your hull ${Math.max(0, you.hull)} · Marrow's hull ${Math.max(0, foe.hull)} · survived ${G.round} round${G.round === 1 ? '' : 's'}`;
  setTimeout(() => { $('#endscreen').classList.remove('hidden'); (won ? sfx.win : sfx.lose)(); }, 650);
  return true;
}

// ---------- turn flow ----------
async function endTurn() {
  if (G.phase !== 'play') return;
  G.phase = 'busy'; G.selected = -1; render();
  ribbon('Marrow considers the stair…');
  await wait(650);
  const played = marrowTurn();
  render();
  for (const p of played) cardEl(p.c)?.classList.add('dealt');
  if (played.length) {
    sfx.play();
    ribbon(played[0].notes[0]
      || `Marrow plays ${played.map((p) => p.c.name).join(' and ')}.`);
    await wait(950);
  } else ribbon('Marrow only watches, and the water rises.');
  if (checkEnd()) return;
  ribbon('The clash — lane against lane!');
  await wait(420);
  await clash();
  if (G.phase === 'over') return;
  G.round++;
  G.flooded = (G.flooded + 1) % 3;
  for (const side of [G.you, G.foe]) {
    side.maxOil = Math.min(10, side.maxOil + 1);
    side.oil = side.maxOil;
    draw(side);
  }
  G.phase = 'play'; sfx.draw(); render();
  ribbon(`Round ${G.round}. The tide now floods ${LANES[G.flooded].name}. Your oil is ${G.you.oil} — play, lamplighter.`);
  if (checkEnd()) return;
}

function startGame() {
  G.you = newSide('The Lamplighter');
  G.foe = newSide('Marrow');
  G.round = 1; G.flooded = 0; G.selected = -1; G.phase = 'play';
  for (const side of [G.you, G.foe]) {
    side.maxOil = 1; side.oil = 1; draw(side, 4);
  }
  $('#title').classList.add('hidden');
  $('#endscreen').classList.add('hidden');
  $('#app').classList.remove('hidden');
  render();
  ribbon('Round 1. The tide floods The Stair. You have 1 oil — click a card, then a lane.');
}

$('#startbtn').onclick = startGame;
$('#againbtn').onclick = startGame;
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') { G.muted = !G.muted; if (G.you) render(); return; }
  if (G.phase === 'title' && (k === 'enter' || k === ' ')) { e.preventDefault(); startGame(); return; }
  if (G.phase === 'over' && k === 'enter') { startGame(); return; }
  if (G.phase !== 'play') return;
  if (/^[1-7]$/.test(k)) selectCard(+k - 1);
  else if (k === 'q') playSelected(0);
  else if (k === 'w') playSelected(1);
  else if (k === 'e') playSelected(2);
  else if (k === ' ') { e.preventDefault(); endTurn(); }
  else if (k === 'escape') { G.selected = -1; render(); }
});

// ---------- staged states for screenshots (?shot=play|win|loss) ----------
// Real renders of this same code, arranged mid-duel so the cover shots show the
// table, both hands, hulls and endings exactly as a player meets them.
function stage(shot) {
  startGame();
  const find = (side, name) => {
    let i = side.deck.findIndex((c) => c.name === name);
    if (i < 0) i = side.hand.findIndex((c) => c.name === name), side.deck.push(side.hand.splice(i, 1)[0]), i = side.deck.length - 1;
    return side.deck.splice(i, 1)[0];
  };
  G.round = 6; G.flooded = 1;
  G.you.hull = 14; G.foe.hull = 11;
  G.you.maxOil = G.you.oil = 6; G.foe.maxOil = G.foe.oil = 6;
  const place = (side, name, lane, hp) => {
    const c = find(side, name); c.fresh = false; if (hp) c.hp = hp; side.lanes[lane] = c;
  };
  place(G.you, 'Wick Golem', 0, 3);
  place(G.you, 'Lantern Leviathan', 1);
  place(G.you, 'Brass Hermit', 2, 2);
  place(G.foe, 'Drowned Chorister', 0, 2);
  place(G.foe, 'Undertow Duchess', 1, 4);
  place(G.foe, 'Gloam Eel', 2);
  G.you.hand = ['Salt Widow', 'Storm Petrel', 'Anchor Saint', 'Cinder Moth', 'Paper Kraken']
    .map((n) => find(G.you, n));
  G.foe.hand = G.foe.hand.slice(0, 4);
  G.selected = 1;
  render();
  ribbon('Round 6. The tide floods The Gallery — Storm Petrel is chosen; pick its lane.');
  if (shot === 'win' || shot === 'loss') {
    if (shot === 'win') G.foe.hull = 0; else G.you.hull = 0;
    G.phase = 'play'; render(); checkEnd();
    $('#endscreen').classList.remove('hidden'); // show now, not after the delay
  }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot && shot !== 'start') stage(shot);
