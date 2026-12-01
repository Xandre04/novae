/* NOVAE · Mercato, profiles (with publishing and editing), Messaggi and Impostazioni.
   The js/*.js files are plain scripts that share one scope, loaded in order by index.html. */
'use strict';

/* ---------------- 10. Mercato ---------------- */
function renderMarket() {
  const items = WORKS.filter(w => w.type !== 'audio').slice(8, 20);
  const feat = byId.w3;
  $('#market').innerHTML = `
    <div class="market-head"><h1>${coin()}Mercato Novae</h1>
      <span class="wallet">${coin()}<span><strong>1.240</strong> <small>crediti</small></span></span></div>
    <div class="m-feature">
      ${img(feat.img, feat.t)}
      <div><h2>${feat.t}</h2><p>Edizione unica di ${ARTISTS[feat.a].name}. Chi la acquista riceve il file originale e una stella sul profilo.</p>
        <div class="m-buy"><span class="price">${coin()}${fmt(feat.price)}</span><button class="btn-accent" data-act="buy" data-id="${feat.id}">Acquista</button></div>
        ${AR_OK ? arBtn(feat) : ''}</div>
    </div>
    <div class="market-grid">${items.map(w => `
      <div class="m-item">
        <a class="frame" href="#opera/${w.id}"><span class="frame-inner ph-img">${img(w.thumb, w.t)}</span></a>
        <div><h3>${w.t}</h3><span class="by">${ARTISTS[w.a].name}</span></div>
        <div class="m-buy"><span class="price">${coin()}${fmt(w.price)}</span><button class="btn-ghost" data-act="buy" data-id="${w.id}">Acquista</button></div>
      </div>`).join('')}</div>`;
}

/* ---------------- 11. Profilo / artista ---------------- */
let profTab = 'Opere';
const REVIEW_TEXTS = [
  'Un lavoro maturo: la luce racconta più dei dialoghi. Il finale resta addosso.',
  'Composizione rigorosa, palette trattenuta. Manca solo un po\' di coraggio nel secondo atto.',
  'Raro vedere un esordio così controllato. Da tenere d\'occhio.',
  'Tecnica impeccabile, emozione a tratti. Merita comunque la visione.',
];
// a critic's reviews: yours are the replies you wrote; others' are sample ones
const reviewsOf = aid => aid === 'me'
  ? Object.entries(REPLIES_MINE).flatMap(([id, rs]) => byId[id] ? rs.map(r => ({ w: byId[id], text: r.text, rating: r.rating || 0 })) : []).reverse()
  : FEED.slice(1, 5).map((w, i) => ({ w, text: REVIEW_TEXTS[i % REVIEW_TEXTS.length], rating: Math.max(3, Math.round(w.rating)) }));
const reviewHtml = r => `<a class="review" href="#post/${r.w.id}">${img(r.w.ts ? r.w.img : pic(r.w.id, 200, 200), '')}
    <div><p class="x-title">${r.w.t}</p>${r.rating ? rating(r.rating, 13) : ''}<p class="review-text">${r.text}</p></div></a>`;
const thumbOf = w => w.ts ? w.img : pic(w.id, 300, 300);

const MY_PICKS = readJSON('novae.picks', []);
const savePicks = () => store.set('novae.picks', JSON.stringify(MY_PICKS));
let profAll = false; // the grid shows 6 works until "Vedi tutte"
const PROF_SORTS = ['pop', 'voti', 'cuori'];
let profSort = 'pop'; // works order: pop (views) / voti (stars) / cuori (likes)
let profCtx = null; // active profile sort context, so swiping/clicking tabs slides cleanly without rebuilding #profile
let finishProfSlide = null;
const sortProfList = (base, key) => base.slice().sort(
  { voti: (x, y) => y.rating - x.rating, cuori: (x, y) => likeCount(y) - likeCount(x) }[key] || ((x, y) => y.views - x.views)
);
function profPanelHtml(key) {
  if (!profCtx) return '';
  const list = sortProfList(profCtx.base, key);
  return list.length
    ? `<div class="pgrid">${(profAll ? list : list.slice(0, 3)).map(profCtx.card).join('')}</div>${!profAll && list.length > 3 ? '<button class="ph-more-all" data-act="pall">Mostra tutto</button>' : ''}`
    : `<div class="empty">${starSvg()}<strong>${profCtx.empty[0]}</strong><p>${profCtx.empty[1]}</p>${profCtx.emptyBtn}</div>`;
}
function warmPaneImgs(el) {
  $$('img', el).forEach(im => {
    im.loading = 'eager';
    if (im.complete && im.naturalWidth) { im.classList.add('loaded'); im.parentElement?.classList.add('loaded'); }
  });
}
function syncProfSortUi(key) {
  profSort = key;
  if (profCtx) showList = { works: sortProfList(profCtx.base, key), name: profCtx.name };
  $$('#profile .ph-sort button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === key)));
}
let selectProfSort = (key, aid) => { profSort = key; renderProfile(aid || undefined); };
let showList = { works: [], name: '' }; // the works on screen in the profile, for "Mostra" (pannelli.js: openShow)
let profOf = null; // whose profile is on screen (a new one starts on its first tab)
const byRecent = (x, y) => (y.ts || 0) - (x.ts || 0) || x.ago - y.ago;
// dd/mm/yy of a work's publication
const pubDate = w => new Date(w.ts || Date.now() - w.ago * 60000).toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit', year: '2-digit' });
const typePill = t => `<span class="type-pill t-${t}">${typeStar(t)}<span>${TYPES[t].label}</span></span>`;
// a heart outlined in white; full red once you like the work
const heartIco = w => liked.has(w.id) ? 'ph-fill ph-heart liked' : 'ph-light ph-heart';
const rateNum = v => v.toLocaleString(LOCALE, { minimumFractionDigits: 1 });
// the sections under the works: Ultime uscite, Collaborazioni, Biografia, Mercato, Artisti simili
function profExtras(id, { other, type, own, cats, stats, banner }) {
  const a = ARTISTS[id];
  const sec = (title, body, cls = '') => `<section class="ps ${cls}"><h2 class="ps-h">${title}</h2>${body}</section>`;
  const latest = own.slice().sort(byRecent).slice(0, 4);
  const collabs = own.filter(w => w.co).sort(byRecent);
  const market = own.filter(w => w.price > 0).sort((x, y) => y.rating - x.rating).slice(0, 6);
  const meta = (ico, n) => `<span><i class="${ico}"></i>${n}</span>`;
  // other artists, the ones sharing the most categories first
  const similar = AIDS.filter(x => x !== 'me' && x !== id && typeOf(x) === 'artista' && !blocked.has(x))
    .map(x => [x, WORKS.filter(w => authorOf(w, x) && cats.includes(discOf(w.disc))).length])
    .sort((p, q) => q[1] - p[1]).slice(0, 6).map(p => p[0]);
  const sig = other ? `<span class="bc-sig">${a.name}</span>` : profile.signature ? `<img class="bc-sig-img" src="${profile.signature}" alt="Firma">` : `<span class="bc-sig">${a.name}</span>`;
  const bio = a.bio || '';
  return `
    ${latest.length && type !== 'critico' ? sec('Ultime uscite', `<div class="lat">${latest.map(w => `<a class="lat-item" href="#opera/${w.id}">
        <span class="lat-img ph-img" style="aspect-ratio:${w.w || 4} / ${w.h || 5}">${img(thumbOf(w), w.t)}</span>
        <span class="lat-info">
          <strong>${w.t}</strong>
          ${w.rating ? `<span class="lat-rate">${rating(w.rating, 12)}<b>${rateNum(w.rating)}</b></span>` : '<span class="new-tag">Nuova</span>'}
          ${meta('ph-light ph-play', short(w.views || 0))}${meta(heartIco(w), short(likeCount(w)))}${meta('ph-light ph-chat-circle', short(replyCount(w)))}
          <time>${pubDate(w)}</time>
        </span></a>`).join('')}</div>
      ${own.length > latest.length || cats.length > 1 ? '<button class="ph-more-all" data-act="pall-works">Tutte le opere</button>' : ''}`) : ''}
    ${collabs.length ? sec('Collaborazioni', `<div class="ps-row">${collabs.map(w => {
      const with_ = w.a === id ? w.co : w.a;
      return `<a href="#opera/${w.id}" class="pcard collab">
        <span class="pc-with">${img(avatar(with_), '')}<span>${ARTISTS[with_].handle}</span></span>
        <span class="pc-media ph-img">${img(thumbOf(w), w.t)}
          ${w.rating ? `<span class="pc-rate"><i class="nstar"></i><b>${rateNum(w.rating)}</b></span>` : ''}
          <span class="pc-stats"><span><i class="ph-fill ph-play"></i>${short(w.views || 0)}</span><span><i class="${heartIco(w)}"></i>${short(likeCount(w))}</span></span>
        </span>
        <span class="pc-title">${w.t}</span></a>`;
    }).join('')}</div>`) : ''}
    ${sec('Biografia', `<div class="bc">
      <div class="bc-top ${banner ? 'has' : ''}" ${banner ? `style="--bn:url('${banner}')"` : ''}>
      ${sig}
      <div class="bc-line">
        ${other ? `<span class="avatar-ring">${img(avatar(id), '')}${novaBadge(id)}</span>` : `<span class="bc-ring">${crop('profilo')}</span>`}
        ${other ? `<button class="${followed.has(id) ? 'btn-ghost' : 'btn-accent'}" data-act="follow" data-a="${id}" aria-pressed="${followed.has(id)}">${followed.has(id) ? 'Segui già' : 'Segui'}</button>`
          : '<button class="btn-ghost" data-act="edit-profile">Modifica</button>'}
      </div>
      </div>
      <div class="bc-id">
        <strong>@${a.handle}</strong>
        ${typePill(type)}
        ${cats.length ? `<span class="bc-cats">${cats.map(d => CAT_COLORS[d] ? `<img src="assets/categorie/${slugOf(d)}.svg" alt="${d}" title="${d}">` : `<i class="ph-light ph-${CAT_ICONS[d] || 'squares-four'}" role="img" aria-label="${d}" title="${d}"></i>`).join('')}</span>` : ''}
      </div>
      <p class="bc-name">${a.name}<span class="place"><i class="ph-light ph-map-pin"></i>${a.country}</span></p>
      <p class="bc-stats">${stats.map(([n, l]) => `<span>${short(n)} <span>${label(n, l)}</span></span>`).join('')}</p>
      ${bio ? `<p class="bc-bio ${bio.length > 120 ? 'clamp' : ''}" id="bcBio">${bio}</p>` : other ? '' : '<button class="bio-empty" data-act="edit-profile"><i class="ph-light ph-plus"></i>Aggiungi una bio per farti trovare</button>'}
      ${!other && profile.link ? `<a class="prof-link" href="${esc(profile.link)}" target="_blank" rel="noopener nofollow ugc"><i class="ph-light ph-link-simple"></i>${esc(profile.link.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>` : ''}
      ${bio.length > 120 ? '<button class="link-btn bc-more" data-act="bio-more">Mostra tutto</button>' : ''}
    </div>`)}
    ${market.length && type === 'artista' ? sec('Mercato', `<div class="ps-row">${market.map(w => `<a href="#opera/${w.id}" class="pcard">
        <span class="pc-media ph-img">${img(thumbOf(w), w.t)}<span class="pc-price">${fmt(w.price)}${coin()}</span></span>
        <span class="pc-title">${w.t}</span></a>`).join('')}</div>`) : ''}
    ${similar.length ? sec(type === 'artista' ? 'Artisti simili' : 'Artisti da scoprire', `<div class="ps-row sim">${similar.map(x => `<div class="sim-item">
        <a class="sim-ava" href="${profileHref(x)}" aria-label="${ARTISTS[x].name}">${img(avatar(x), '')}</a>
        ${novaBadge(x)}
        <a class="sim-name" href="${profileHref(x)}">@${ARTISTS[x].handle}</a>
      </div>`).join('')}</div>`) : ''}`;
}
/* Abbonamento: up to three tiers, chosen by the artist (Modifica profilo); others get sample ones */
const SAMPLE_TIERS = {
  artista: [['Sostenitore', 3, 'Il tuo nome tra i sostenitori\nLe opere nuove un giorno prima'],
    ['Collezionista', 8, 'Bozze e processo di ogni opera\nUn messaggio al mese con l\'artista'],
    ['Mecenate', 20, 'Una stampa firmata all\'anno\nIl tuo nome sulla targhetta in Mostra']],
  critico: [['Lettore', 2, 'Le recensioni un giorno prima'],
    ['Sostenitore', 5, 'La lista del mese: le opere da non perdere'],
    ['Mecenate', 12, 'Una recensione a una tua opera, ogni tre mesi']],
};
const tiersOf = id => (id === 'me' && profile.tiers?.length ? profile.tiers
  : (SAMPLE_TIERS[typeOf(id)] || SAMPLE_TIERS.artista).map(([name, price, perks], i) => ({ name, price: price + (id.length % 3) * (i + 1), perks })));
function openTiers(id) {
  const a = ARTISTS[id], mine = subTier[id];
  openSheet(`<h3>Abbonati a @${a.handle}</h3>
    <p class="tier-intro">Sostieni ${a.name.split(' ')[0]} ogni mese. Ogni livello include quelli prima.</p>
    <div class="tiers">${tiersOf(id).map((t, i) => `<div class="tier ${mine === i ? 'on' : ''}">
      <div class="tier-top"><strong>${esc(t.name)}</strong><span class="tier-price">${coin()}${fmt(t.price)}<small>/mese</small></span></div>
      <ul>${String(t.perks).split('\n').filter(Boolean).map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      <button class="${mine === i ? 'btn-ghost' : 'btn-accent'}" data-act="tier" data-a="${id}" data-i="${i}" aria-pressed="${mine === i}">${mine === i ? 'Annulla abbonamento' : mine == null ? 'Abbonati' : 'Passa a questo'}</button>
    </div>`).join('')}</div>`);
}
function renderProfile(aid) {
  const other = aid && aid !== 'me' && ARTISTS[aid];
  const id = other ? aid : 'me';
  const a = ARTISTS[id];
  const type = typeOf(id);
  const locked = other && type === 'utente' && !followed.has(aid); // a user's works: followers only
  const own = locked ? [] : WORKS.filter(w => authorOf(w, id)); // a collaboration shows on both profiles
  // the tabs: one per category the profile has works in (most works first), then saved
  const cats = [...new Set(own.map(w => discOf(w.disc)))].sort((x, y) => own.filter(w => discOf(w.disc) === y).length - own.filter(w => discOf(w.disc) === x).length);
  const tabs = [
    ...(type === 'critico' ? ['Recensioni'] : []),
    ...cats.map(d => 'cat:' + d),
    ...(type !== 'critico' && !cats.length ? ['Opere'] : []),
    ...(other ? [] : ['Salvate']),
  ];
  if (profOf !== id) { profOf = id; profTab = tabs[0]; profAll = false; }
  if (!tabs.includes(profTab) && !(profTab === 'Opere' && own.length)) profTab = tabs[0]; // "Opere" (all of them) also comes from "Tutte le opere"
  const savedList = WORKS.filter(w => saved.has(w.id));
  // the works the artist puts in evidence: yours are the ones you picked, others' a sample (their best voted)
  const picks = type === 'critico' ? [] : other ? own.filter(w => w.rating).sort((x, y) => y.rating - x.rating).slice(0, 3)
    : MY_PICKS.map(i => byId[i]).filter(Boolean).slice(0, 6);
  const reviews = type === 'critico' ? reviewsOf(id) : [];
  const base = profTab.startsWith('cat:') ? own.filter(w => discOf(w.disc) === profTab.slice(4))
    : profTab === 'Salvate' ? savedList : profTab === 'Opere' ? own : [];
  const list = sortProfList(base, profSort);
  showList = { works: list, name: a.name };
  const first = a.name.split(' ')[0];
  const empty = {
    Opere: locked ? ['Solo per i follower', `${first} condivide le sue opere solo con i suoi follower.`]
      : other ? ['Nessuna opera', `${first} non ha ancora pubblicato.`]
      : type === 'utente' ? ['La tua prima opera', 'Pubblicala: la vedranno solo le persone che ti seguono.'] : ['La tua prima opera', 'Tocca "Pubblica" e condividila con chi ti segue.'],
    Salvate: ['Niente di salvato', 'Tocca i tre puntini su un\'opera e scegli Salva.'],
    Recensioni: other ? ['Nessuna recensione', 'Non ha ancora recensito opere.'] : ['La tua prima recensione', 'Apri un\'opera in Scopri, scegli le stelle e scrivi cosa ne pensi.'],
  }[profTab] || ['', ''];
  const emptyBtn = locked ? `<button class="btn-accent" data-act="follow" data-a="${aid}">Segui</button>`
    : '';
  const banner = other ? pic('banner-' + aid, 1200, 420) : profile.banner;
  const isBlocked = other && blocked.has(aid);
  const plus = (n, set) => n + (other && set.has(aid) ? 1 : 0); // following / subscribing counts at once
  const all = WORKS.filter(w => authorOf(w, id));
  const stats = other ? {
    artista: [[plus(120 + all.length * 37, followed), 'follower'], [plus(18 + all.length * 6, subbed), 'fan'], [all.length, 'opere'], [40 + all.length * 3, 'seguiti']],
    critico: [[plus(412, followed), 'follower'], [plus(64, subbed), 'fan'], [reviews.length, 'recensioni'], [90, 'seguiti']],
    utente: [[plus(37, followed), 'follower'], [64, 'seguiti'], [all.length, 'opere']],
  }[type] : [[followed.size, 'seguiti'], [savedList.length, 'salvate'], type === 'critico' ? [reviews.length, 'recensioni'] : [all.length, 'opere']];
  const tabIcon = t => t.startsWith('cat:')
    ? (CAT_COLORS[t.slice(4)] ? `<img src="assets/categorie/${slugOf(t.slice(4))}.svg" alt="">` : `<i class="ph-light ph-${CAT_ICONS[t.slice(4)] || 'squares-four'}"></i>`)
    : { Opere: '<i class="ph-light ph-squares-four"></i>', Salvate: '<i class="ph-light ph-bookmark-simple"></i>', Recensioni: '<i class="ph-light ph-quotes"></i>' }[t];
  const tabName = t => t.startsWith('cat:') ? t.slice(4) : t;
  const card = w => {
    const r = w.rating ? Math.round(w.rating) : 0;
    return `<a href="#opera/${w.id}" class="pcard">
      <span class="pc-media ph-img">${img(thumbOf(w), w.t)}
        ${w.audience === 'followers' ? '<i class="ph-fill ph-lock-simple grid-lock" aria-label="Solo follower"></i>' : ''}
        ${r ? `<span class="pc-rate" aria-label="${w.rating.toLocaleString(LOCALE, { minimumFractionDigits: 1 })} stelle"><i class="nstar"></i><b>${w.rating.toLocaleString(LOCALE, { minimumFractionDigits: 1 })}</b></span>` : ''}
        <span class="pc-stats"><span><i class="ph-fill ph-play"></i>${short(w.views || 0)}</span><span><i class="${heartIco(w)}"></i>${short(likeCount(w))}</span></span>
      </span>
      <span class="pc-title">${w.t}</span>
    </a>`;
  };
  finishProfSlide?.();
  profCtx = profTab !== 'Recensioni' && !isBlocked ? { base, card, empty, emptyBtn, name: a.name, aid: aid || '' } : null;
  const bar = (act, text, extra = '', cls = 'btn-ghost') => `<button class="${cls}" data-act="${act}" ${extra}>${text}</button>`;
  $('#profile').innerHTML = `
    <div class="prof-banner ${banner ? 'has' : ''}" ${banner ? `style="background-image:url('${banner}')"` : ''}>
      ${other || !banner ? '' : `<button class="banner-edit" data-act="edit-profile" aria-label="Cambia banner"><i class="ph-light ph-image"></i></button>`}
    <header class="ph-head">
      <div class="ph-id">
        <h1 style="--n:${a.handle.length + 1}" title="@${a.handle}">@${a.handle}</h1>
        ${typePill(type)}
      </div>
    </header>
    </div>
    <div class="ph-body">
      <div class="ph-main">
        <p class="ph-stats">${stats.map(([n, l]) => `<span><strong>${short(n)}</strong> <span>${label(n, l)}</span></span>`).join('')}</p>
        <div class="prof-cta">${other
          ? isBlocked ? bar('unblock', 'Sblocca', `data-a="${aid}"`)
            : bar('follow', followed.has(aid) ? 'Segui già' : 'Segui', `data-a="${aid}" aria-pressed="${followed.has(aid)}"`, followed.has(aid) ? 'btn-ghost' : 'btn-accent')
              + (type === 'utente' ? '' : bar('subscribe', subbed.has(aid) ? 'Abbonato' : 'Abbonamento', `data-a="${aid}" aria-pressed="${subbed.has(aid)}" aria-haspopup="dialog"`, 'btn-ghost ph-sub'))
              + bar('prof-more', '<i class="ph-light ph-dots-three"></i>', `data-a="${aid}" aria-label="Altre azioni"`, 'btn-ghost ph-more')
          : (type === 'critico' ? '<a class="btn-accent" href="#scopri">Recensisci</a>' : bar('publish', 'Pubblica', '', 'btn-accent')) + bar('edit-profile', 'Modifica')}</div>
      </div>
      ${other ? `<span class="avatar-ring lg">${img(avatar(aid), '')}${novaBadge(aid)}</span>` : `<span class="prof-ring">${crop('profilo')}</span>`}
    </div>
    ${isBlocked ? `<div class="empty">${starSvg()}<strong>Hai bloccato ${first}</strong><p>Non vedi le sue opere e non può scriverti. Puoi sbloccarlo quando vuoi.</p></div>` : `
    <div class="ph-tabs" role="tablist">${tabs.map(t => `<button role="tab" aria-selected="${t === profTab}" data-act="ptab" data-v="${t}" data-a="${aid || ''}" aria-label="${tabName(t)}" title="${tabName(t)}">${tabIcon(t)}</button>`).join('')}</div>
    ${profTab !== 'Recensioni' ? `<div class="ph-sort" role="radiogroup" aria-label="Ordina le opere">${[['pop', 'Popolari'], ['voti', 'Più votati'], ['cuori', 'Più graditi']].map(([v, l]) => `<button role="radio" aria-checked="${profSort === v}" data-act="psort" data-v="${v}" data-a="${aid || ''}">${l}</button>`).join('')}</div>` : ''}
    ${profTab === 'Recensioni' && reviews.length ? `<div class="reviews">${reviews.map(reviewHtml).join('')}</div>`
      : profTab !== 'Recensioni' ? `<div class="ph-sort-wrap" data-a="${aid || ''}"><div class="ph-sort-panel">${profPanelHtml(profSort)}</div></div>`
      : `<div class="empty">${starSvg()}<strong>${empty[0]}</strong><p>${empty[1]}</p>${emptyBtn}</div>`}
    ${picks.length ? `<section class="ps"><h2 class="ps-h">${type === 'artista' ? "Selezionati dall'artista" : 'Selezionati'}</h2><div class="pgrid">${picks.map(card).join('')}</div></section>`
      : !other && own.length && type !== 'critico' ? `<section class="ps"><h2 class="ps-h">Selezionati</h2><p class="ps-hint">Tocca ••• su una tua opera e scegli <strong>Metti tra i selezionati</strong>: le trovi qui.</p></section>` : ''}
    ${profExtras(id, { other, type, own, cats, stats, banner })}`}`;
  queueSky(); // a category tab: the stars take its colour, like in Galleria
}

// Smooth 1:1 GPU-composited horizontal swipe & tab slide on the profile sort panel (Popular / Top Rated / Most Liked)
(() => {
  const root = $('#profile');
  if (!root) return;
  let drag = null, settling = null, raf = 0, blockClick = false, blockT = 0, lastTouch = -1000;
  const FLICK_MIN = 18, FLICK_VEL = .22;
  const stopRaf = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
  const clearEl = el => { if (el) { el.classList.remove('ph-moving'); el.style.transition = el.style.transform = el.style.pointerEvents = ''; } };
  const armBlock = () => { blockClick = true; clearTimeout(blockT); blockT = setTimeout(() => { blockClick = false; }, 50); };
  const targetKey = dir => {
    const i = PROF_SORTS.indexOf(profSort) + dir;
    return i >= 0 && i < PROF_SORTS.length ? PROF_SORTS[i] : null;
  };
  const mountPeek = (wrap, key, x) => {
    const el = document.createElement('div');
    el.className = 'ph-sort-panel ph-sort-peek ph-moving';
    el.innerHTML = profPanelHtml(key);
    warmPaneImgs(el);
    el.style.transition = 'none';
    el.style.transform = `translate3d(${x}px, 0, 0)`;
    wrap.append(el);
    return el;
  };
  const slideSettle = ({ wrap, outEl, inEl, key, dir, w, curX, vel, commit }) => {
    const rem = commit ? Math.max(0, w - Math.abs(curX)) : Math.abs(curX);
    const dur = reduceMotion || rem < 2 ? 0
      : Math.round(Math.max(150, Math.min(250, 120 + (rem / Math.max(1, w)) * 150 - Math.min(70, Math.abs(vel) * 55))));
    let done = false, timer = 0;
    const finish = () => {
      if (done) return;
      done = true; clearTimeout(timer);
      if (settling?.finish === finish) settling = null;
      if (commit && inEl) {
        outEl.remove();
        inEl.classList.remove('ph-sort-peek');
        clearEl(inEl);
      } else {
        inEl?.remove();
        clearEl(outEl);
      }
      wrap.style.minHeight = '';
    };
    if (commit && key) syncProfSortUi(key); // turn the new tab pill red immediately on release
    if (dur === 0) { finish(); return; }
    if (commit && inEl) { outEl.style.pointerEvents = 'none'; inEl.style.pointerEvents = 'auto'; }
    void outEl.offsetWidth; // flush starting transform so even a 1-frame flick glides smoothly
    const tr = `transform ${dur}ms cubic-bezier(.22, 1, .36, 1)`;
    outEl.style.transition = tr;
    outEl.style.transform = `translate3d(${commit ? -dir * w : 0}px, 0, 0)`;
    if (inEl) {
      inEl.style.transition = tr;
      inEl.style.transform = `translate3d(${commit ? 0 : dir * w}px, 0, 0)`;
    }
    const watch = inEl || outEl;
    const onEnd = e => { if (e.target === watch && e.propertyName === 'transform') { watch.removeEventListener('transitionend', onEnd); finish(); } };
    watch.addEventListener('transitionend', onEnd);
    timer = setTimeout(() => { watch.removeEventListener('transitionend', onEnd); finish(); }, dur + 60);
    settling = { finish };
  };

  finishProfSlide = () => { stopRaf(); if (settling) settling.finish(); if (drag) { drag.inEl?.remove(); clearEl(drag.outEl); drag.wrap.style.minHeight = ''; drag = null; } };

  selectProfSort = (key, aid) => {
    if (key === profSort) return;
    if (settling) settling.finish();
    const wrap = $('.ph-sort-wrap', root), outEl = wrap?.querySelector('.ph-sort-panel:not(.ph-sort-peek)');
    if (!wrap || !outEl || !profCtx) { profSort = key; renderProfile(aid || undefined); return; }
    const dir = PROF_SORTS.indexOf(key) > PROF_SORTS.indexOf(profSort) ? 1 : -1;
    const w = wrap.clientWidth || innerWidth;
    wrap.style.minHeight = outEl.offsetHeight + 'px';
    outEl.classList.add('ph-moving');
    outEl.style.transition = 'none';
    outEl.style.transform = 'translate3d(0, 0, 0)';
    const inEl = mountPeek(wrap, key, dir * w);
    slideSettle({ wrap, outEl, inEl, key, dir, w, curX: 0, vel: .5, commit: true });
  };

  const paint = d => {
    const dir = d.dx < 0 ? 1 : -1;
    const key = targetKey(dir);
    if (!key) {
      d.outEl.style.transform = 'translate3d(0, 0, 0)';
      if (d.inEl) d.inEl.style.transform = `translate3d(${d.peekDir * d.w}px, 0, 0)`;
      return;
    }
    if (!d.inEl || d.peekDir !== dir) {
      d.inEl?.remove();
      d.peekDir = dir; d.peekKey = key;
      d.inEl = mountPeek(d.wrap, key, dir * d.w);
    }
    const shift = -dir * Math.min(d.w, Math.abs(d.dx));
    d.outEl.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
    d.inEl.style.transform = `translate3d(${(shift + dir * d.w).toFixed(1)}px, 0, 0)`;
  };
  const schedulePaint = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; if (drag?.locked === 'h') paint(drag); });
  };

  const begin = (x, y, target, id, mouse) => {
    if (typeof overlayOpen === 'function' && overlayOpen()) return;
    if (target.closest('.ps-row, .ph-tabs, button, input, textarea, select')) return;
    const wrap = target.closest('.ph-sort-wrap');
    if (!wrap || !profCtx) return;
    if (settling) settling.finish(); // finish any in-flight slide so rapid swipes never stall
    const outEl = wrap.querySelector('.ph-sort-panel:not(.ph-sort-peek)');
    if (!outEl) return;
    drag = {
      id, mouse, wrap, outEl, inEl: null, peekDir: 0, peekKey: null,
      w: wrap.clientWidth || innerWidth,
      x0: x, y0: y, lastX: x, lastT: performance.now(), dx: 0, vel: 0, locked: null,
    };
  };
  const move = (x, y, e) => {
    if (!drag) return;
    const dx = x - drag.x0, dy = y - drag.y0;
    if (drag.locked === null) {
      if (drag.mouse && getSelection()?.toString()) { drag = null; return; }
      if (Math.hypot(dx, dy) < (drag.mouse ? 12 : 7)) return;
      const dir = dx < 0 ? 1 : -1;
      if (Math.abs(dx) <= Math.abs(dy) * 1.25 || !targetKey(dir)) { drag.locked = 'v'; return; }
      drag.locked = 'h';
      if (drag.mouse) getSelection()?.removeAllRanges();
      drag.wrap.style.minHeight = drag.outEl.offsetHeight + 'px';
      drag.outEl.classList.add('ph-moving');
      drag.outEl.style.transition = 'none';
      drag.dx = dx; drag.lastX = x; drag.lastT = performance.now();
      paint(drag); // immediate frame 0 response
      if (e.cancelable) e.preventDefault();
      return;
    }
    if (drag.locked !== 'h') return;
    if (e.cancelable) e.preventDefault();
    const now = performance.now(), dt = Math.max(8, now - drag.lastT);
    drag.vel = drag.vel * .4 + (x - drag.lastX) / dt * .6;
    drag.dx = dx; drag.lastX = x; drag.lastT = now;
    schedulePaint();
  };
  const end = cancelled => {
    stopRaf();
    const d = drag;
    if (!d) return;
    drag = null;
    if (d.locked !== 'h') return;
    if (d.mouse) armBlock();
    paint(d);
    const dir = d.dx < 0 ? 1 : -1, abs = Math.abs(d.dx);
    const key = targetKey(dir);
    const thresh = Math.min(64, d.w * .18);
    const fresh = performance.now() - d.lastT < 120;
    const flick = fresh && abs >= FLICK_MIN && Math.sign(d.vel) === -dir && Math.abs(d.vel) >= FLICK_VEL;
    const commit = !cancelled && !!key && d.peekDir === dir && (abs >= thresh || flick);
    if (commit) buzz();
    slideSettle({
      wrap: d.wrap, outEl: d.outEl, inEl: d.inEl, key,
      dir: d.peekDir || dir, w: d.w,
      curX: commit || d.peekDir === dir ? Math.min(d.w, abs) : 0,
      vel: d.vel, commit,
    });
  };

  root.addEventListener('touchstart', e => {
    lastTouch = performance.now();
    if (e.touches.length !== 1) { if (drag && !drag.mouse) end(true); return; }
    begin(e.touches[0].clientX, e.touches[0].clientY, e.target, e.touches[0].identifier, false);
  }, { passive: true });
  root.addEventListener('touchmove', e => {
    if (!drag || drag.mouse) return;
    if (e.touches.length > 1) { end(true); return; }
    const t = [...e.touches].find(p => p.identifier === drag.id);
    if (t) move(t.clientX, t.clientY, e);
  }, { passive: false });
  root.addEventListener('touchend', e => {
    lastTouch = performance.now();
    if (drag && !drag.mouse && [...e.changedTouches].some(p => p.identifier === drag.id)) end(false);
  }, { passive: true });
  root.addEventListener('touchcancel', () => { if (drag && !drag.mouse) end(true); });

  root.addEventListener('mousedown', e => {
    if (e.button === 0 && performance.now() - lastTouch >= 600) begin(e.clientX, e.clientY, e.target, 0, true);
  });
  window.addEventListener('mousemove', e => {
    if (!drag?.mouse) return;
    if (!(e.buttons & 1)) { end(true); return; }
    move(e.clientX, e.clientY, e);
  });
  window.addEventListener('mouseup', () => { if (drag?.mouse) end(false); });
  root.addEventListener('dragstart', e => { if (e.target.closest('.ph-sort-wrap')) e.preventDefault(); });
  root.addEventListener('click', e => {
    if (!blockClick) return;
    blockClick = false; clearTimeout(blockT);
    e.stopPropagation(); e.preventDefault();
  }, true);
})();

/* ---------------- Publish + edit profile (local only, this device) ---------------- */
function compressImage(file, max = 1080) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res({ data: c.toDataURL('image/jpeg', .8), w: c.width, h: c.height });
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
    im.src = url;
  });
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// new work, or (with w) edit one of yours: same form, prefilled
function openPublish(w) {
  openSheet(`<h3>${w ? 'Modifica opera' : 'Nuova opera'}</h3>
    <form class="pub" id="pubForm" novalidate ${w ? `data-edit="${w.id}" data-img="${w.img}" data-w="${w.w}" data-h="${w.h}"` : ''}>
      ${!w && typeOf('me') === 'utente' ? '<p class="pub-note"><i class="ph-light ph-lock-simple"></i>Come utente, le tue opere le vede solo chi ti segue.</p>' : ''}
      <label class="pub-drop ${w ? 'has' : ''}" id="pubDrop"><input type="file" accept="image/*" id="pubFile" aria-label="Immagine dell'opera"><img id="pubPrev" alt="" ${w ? `src="${w.img}"` : 'hidden'}><span><i class="ph-light ph-image-square"></i>Scegli un'immagine</span>${w ? '<em class="pub-change">Cambia immagine</em>' : ''}</label>
      <div class="field"><label for="pubT">Titolo</label><input id="pubT" maxlength="60" placeholder="Come si chiama?" autocomplete="off" value="${w ? esc(w.t) : ''}"></div>
      <div class="field"><label for="pubDisc">Categoria</label><select id="pubDisc">${DISCIPLINES.map(d => `<option ${w?.disc === d ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
      <div class="field"><label for="pubDesc">Descrizione</label><textarea id="pubDesc" maxlength="400" rows="3" placeholder="Racconta com'è nata (facoltativo)">${w ? esc(w.desc) : ''}</textarea></div>
      <details class="pub-more" ${w?.before || w?.steps || w?.co || w?.cm ? 'open' : ''}><summary>Misure, bozza, processo, collaborazione</summary>
        <div class="field"><span class="field-label">Misure in cm</span>
          <div class="pub-cm"><input id="pubCmW" type="number" inputmode="numeric" min="1" max="2000" placeholder="Larghezza" aria-label="Larghezza in cm" value="${w?.cm?.[0] || ''}"><span>×</span><input id="pubCmH" type="number" inputmode="numeric" min="1" max="2000" placeholder="Altezza" aria-label="Altezza in cm" value="${w?.cm?.[1] || ''}"></div>
          <small class="x-note">Servono per vederla sul muro, in realtà aumentata, alla grandezza vera.</small></div>
        <div class="field"><span class="field-label">Prima e dopo</span>
          <label class="pub-extra"><input type="file" accept="image/*" id="pubBefore"><i class="ph-light ph-columns"></i><span id="pubBeforeTxt"></span></label>
          <small class="x-note">Chi guarda trascina una barra per confrontare la bozza con l'opera finita.</small></div>
        <div class="field"><span class="field-label">Processo</span>
          <label class="pub-extra"><input type="file" accept="image/*" multiple id="pubSteps"><i class="ph-light ph-film-strip"></i><span id="pubStepsTxt"></span></label>
          <small class="x-note">Da 2 a 6 foto delle fasi, in ordine: scorrono come un piccolo video e finiscono sull'opera.</small></div>
        <div class="field"><span class="field-label">Correlati</span>
          <label class="pub-extra"><input type="file" accept="image/*" multiple id="pubMaking"><i class="ph-light ph-film-strip"></i><span id="pubMakingTxt"></span></label>
          <small class="x-note">Fino a 4 foto di com'è nata (studio, schizzi, materiali): si vedono scorrendo di lato il post.</small></div>
        <div class="field"><label for="pubCo">Insieme a</label><select id="pubCo"><option value="">Nessuno</option>${AIDS.filter(id => typeOf(id) === 'artista').map(id => `<option value="${id}" ${w?.co === id ? 'selected' : ''}>${ARTISTS[id].name}</option>`).join('')}</select>
          <small class="x-note">L'opera compare su tutti e due i profili. Con il server, l'altro artista dovrà accettare.</small></div>
      </details>
      <p class="pub-err" id="pubErr" role="alert"></p>
      <button class="btn-accent" type="submit">${w ? 'Salva modifiche' : 'Pubblica'}</button>
    </form>`);
  pubExtra = { before: w?.before, steps: w?.steps };
  pubMaking = w?.making || null;
  pubExtraText();
}
const pubCm = () => { const cm = [+$('#pubCmW').value, +$('#pubCmH').value]; return cm.every(n => n > 0 && n <= 2000) ? cm : undefined; };
// extras of the work being published: a sketch for "prima e dopo" or the stages of the process (one or the other)
let pubExtra = {}, pubMaking = null; // pubMaking: the "Correlati" photos, alongside either extra
function pubExtraText() {
  $('#pubBeforeTxt').textContent = T(pubExtra.before ? 'Bozza aggiunta. Tocca per cambiarla' : 'Aggiungi la bozza');
  $('#pubStepsTxt').textContent = pubExtra.steps ? `${pubExtra.steps.length} ${T('fasi aggiunte. Tocca per cambiarle')}` : T('Aggiungi le fasi');
  $('#pubMakingTxt').textContent = pubMaking ? `${pubMaking.length} ${T('foto aggiunte. Tocca per cambiarle')}` : T('Aggiungi le foto');
}
async function onPubExtra(input) {
  const files = [...input.files];
  if (!files.length) return;
  try {
    if (input.id === 'pubMaking') pubMaking = (await Promise.all(files.slice(0, 4).map(f => compressImage(f, 720)))).map(r => ({ src: r.data }));
    else if (input.id === 'pubBefore') pubExtra = { before: (await compressImage(files[0])).data };
    else {
      if (files.length < 2) { $('#pubErr').textContent = 'Scegli almeno due foto delle fasi.'; return; }
      pubExtra = { steps: (await Promise.all(files.slice(0, 6).map(f => compressImage(f, 720)))).map(r => r.data) };
    }
    $('#pubErr').textContent = '';
    pubExtraText();
  } catch { $('#pubErr').textContent = 'Non riesco a leggere questa immagine. Prova con un JPG o PNG.'; }
}
async function onPubFile(file) {
  if (!file) return;
  try {
    const r = await compressImage(file);
    const f = $('#pubForm');
    Object.assign(f.dataset, { img: r.data, w: r.w, h: r.h });
    $('#pubPrev').src = r.data; $('#pubPrev').hidden = false;
    $('#pubDrop').classList.add('has');
    $('#pubErr').textContent = '';
  } catch { $('#pubErr').textContent = 'Non riesco a leggere questa immagine. Prova con un JPG o PNG.'; }
}
function submitPublish(f) {
  const t = $('#pubT').value.trim();
  if (!f.dataset.img) { $('#pubErr').textContent = 'Scegli prima un\'immagine.'; return; }
  if (!t) { $('#pubErr').textContent = 'Dai un titolo alla tua opera.'; $('#pubT').focus(); return; }
  if (f.dataset.edit) {
    const w = byId[f.dataset.edit], before = { ...w };
    Object.assign(w, { t, disc: $('#pubDisc').value, desc: $('#pubDesc').value.trim() || w.desc, img: f.dataset.img, thumb: f.dataset.img, w: +f.dataset.w, h: +f.dataset.h,
      before: pubExtra.before, steps: pubExtra.steps, co: $('#pubCo').value || undefined, cm: pubCm(), making: pubMaking || undefined });
    if (!saveMine()) { Object.assign(w, before); $('#pubErr').textContent = 'Spazio pieno su questo dispositivo: usa un\'immagine più leggera.'; return; }
    if (w.co && w.co !== before.co && w.co !== 'me') {
      window.NovaePush?.notifyEvent('E5', { workId: w.id, workTitle: w.t, actorName: ARTISTS.me.name }, { recipients: [w.co], actorId: 'me' });
    }
    closeSheet(); toast('Opera aggiornata'); refresh();
    return;
  }
  const w = {
    id: 'u' + Date.now(), t, a: 'me', type: 'image', disc: $('#pubDisc').value, desc: $('#pubDesc').value.trim() || 'Appena pubblicata.',
    img: f.dataset.img, thumb: f.dataset.img, w: +f.dataset.w, h: +f.dataset.h,
    likes: 0, rating: 0, views: 0, comments: 0, price: 0, year: new Date().getFullYear(), ts: Date.now(),
    audience: typeOf('me') === 'utente' ? 'followers' : 'public', // users publish only for their followers
    before: pubExtra.before, steps: pubExtra.steps, co: $('#pubCo').value || undefined, cm: pubCm(), making: pubMaking || undefined,
  };
  MINE.unshift(w);
  if (!saveMine()) { MINE.shift(); $('#pubErr').textContent = 'Spazio pieno su questo dispositivo: elimina una tua opera e riprova.'; return; }
  WORKS.unshift(w); byId[w.id] = w;
  if (w.co && w.co !== 'me') {
    window.NovaePush?.notifyEvent('E5', { workId: w.id, workTitle: w.t, actorName: ARTISTS.me.name }, { recipients: [w.co], actorId: 'me' });
  }
  toast('Opera pubblicata'); buzz();
  closeSheet(() => { if (location.hash === '#scopri') renderFeed(); else location.hash = '#scopri'; });
}
function deleteMine(id) {
  const i = MINE.findIndex(w => w.id === id);
  if (i < 0) return;
  MINE.splice(i, 1); saveMine();
  const wi = WORKS.findIndex(w => w.id === id);
  if (wi > -1) WORKS.splice(wi, 1);
  delete byId[id];
  saved.delete(id); saveSaved();
  toast('Opera eliminata');
  // change page only once the sheet's history entry is gone, or its "back" would land on the deleted work
  closeSheet(() => { if (location.hash.includes(id)) location.hash = '#profilo'; else refresh(); });
}
function openEditProfile() {
  openSheet(`<h3>Modifica profilo</h3>
    <form class="pub" id="profForm" novalidate data-banner="${profile.banner}">
      <div class="field"><span class="field-label">Banner</span>
        <label class="banner-drop ${profile.banner ? 'has' : ''}" id="bnDrop" ${profile.banner ? `style="background-image:url('${profile.banner}')"` : ''}><input type="file" accept="image/*" id="bnFile" aria-label="Immagine del banner"><span><i class="ph-light ph-image"></i>Scegli un banner</span></label>
        <button type="button" class="link-btn" data-act="banner-clear" ${profile.banner ? '' : 'hidden'}>Togli il banner</button></div>
      <div class="field"><span class="field-label">Tipo di profilo</span>
        <div class="type-pick" role="radiogroup" aria-label="Tipo di profilo">${Object.entries(TYPES).map(([k, t]) => `<label><input type="radio" name="pfType" value="${k}" ${profile.type === k ? 'checked' : ''}><span>${typeStar(k)}${t.label}<small>${t.hint}</small></span></label>`).join('')}</div></div>
      <div class="field"><span class="field-label">Firma</span>
        <div class="sig-pad"><canvas id="sigPad" width="900" height="300" aria-label="Disegna qui la tua firma"></canvas><span id="sigHint">Firma qui col dito</span></div>
        <button type="button" class="link-btn" data-act="sig-clear">Cancella la firma</button>
        <small class="x-note">Compare sulle targhette delle tue opere nella Mostra e sul biglietto da visita.</small></div>
      <div class="field"><label for="pfName">Nome</label><input id="pfName" maxlength="40" value="${esc(profile.name)}" autocomplete="name"></div>
      <div class="field"><label for="pfHandle">Nome utente</label><input id="pfHandle" maxlength="24" value="${esc(profile.handle)}" autocomplete="username" spellcheck="false"></div>
      <div class="field"><label for="pfBio">Bio</label><textarea id="pfBio" maxlength="160" rows="3" placeholder="Chi sei e cosa crei, in poche parole">${esc(profile.bio)}</textarea></div>
      ${profile.type === 'utente' ? '' : `<div class="field"><span class="field-label">Abbonamenti</span>
        <div class="tier-edit">${tiersOf('me').map((t, i) => `<fieldset><legend>Livello ${i + 1}</legend>
          <div class="tier-edit-row"><input data-tier="name" maxlength="24" value="${esc(t.name)}" aria-label="Nome del livello ${i + 1}" placeholder="Nome"><input data-tier="price" type="number" inputmode="numeric" min="1" max="999" value="${t.price}" aria-label="Crediti al mese, livello ${i + 1}"><span>/mese</span></div>
          <textarea data-tier="perks" rows="2" maxlength="200" aria-label="Cosa ricevono, livello ${i + 1}" placeholder="Cosa ricevono, una cosa per riga">${esc(t.perks)}</textarea></fieldset>`).join('')}</div>
        <small class="x-note">Chi tocca Abbonamento sul tuo profilo sceglie uno di questi. Lascia vuoto il nome per togliere un livello.</small></div>`}
      <div class="field"><label for="pfLink">Link</label><input id="pfLink" type="url" inputmode="url" maxlength="200" placeholder="Il tuo sito o portfolio" value="${esc(profile.link || '')}" autocomplete="url" spellcheck="false"></div>
      <p class="pub-err" id="pfErr" role="alert"></p>
      <button class="btn-accent" type="submit">Salva</button>
    </form>`);
  initSigPad();
}
/* Firma: drawn once with a finger (or the mouse) in Modifica profilo, kept as a black PNG cropped to the strokes */
let sigDirty = false;
const SIG_INK = '#ecebe6';
function initSigPad() {
  const c = $('#sigPad'), x = c.getContext('2d', { willReadFrequently: true });
  sigDirty = false;
  x.lineCap = x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = x.fillStyle = SIG_INK;
  if (profile.signature) {
    $('#sigHint').hidden = true;
    loadImg(profile.signature).then(im => {
      if (!im) return;
      const k = Math.min(c.width * .9 / im.width, c.height * .8 / im.height);
      x.drawImage(inkCanvas(im, SIG_INK), (c.width - im.width * k) / 2, (c.height - im.height * k) / 2, im.width * k, im.height * k);
    });
  }
  let last = null;
  const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  c.addEventListener('pointerdown', e => {
    try { c.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    last = pos(e); sigDirty = true; $('#sigHint').hidden = true;
    x.beginPath(); x.arc(last[0], last[1], x.lineWidth / 2, 0, 7); x.fill();
  });
  c.addEventListener('pointermove', e => {
    if (!last) return;
    const evs = e.getCoalescedEvents?.(); // the in-between points of a fast stroke (not on iPhone: then just this one)
    for (const ev of evs?.length ? evs : [e]) { const p = pos(ev); x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); last = p; }
  });
  const end = () => { last = null; };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
}
function clearSig() {
  const c = $('#sigPad');
  c.getContext('2d').clearRect(0, 0, c.width, c.height);
  sigDirty = true; $('#sigHint').hidden = false;
}
// what to save: the old signature if untouched, none if cleared, otherwise the strokes cropped to their edges, in black
function sigOut() {
  if (!sigDirty) return profile.signature || '';
  const c = $('#sigPad'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (d[(y * c.width + x) * 4 + 3] < 20) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) return '';
  const pad = 6, out = document.createElement('canvas');
  out.width = x1 - x0 + 1 + pad * 2; out.height = y1 - y0 + 1 + pad * 2;
  out.getContext('2d').drawImage(c, x0 - pad, y0 - pad, out.width, out.height, 0, 0, out.width, out.height);
  return inkCanvas(out, '#000').toDataURL('image/png');
}
async function onBannerFile(file) {
  if (!file) return;
  try {
    const r = await compressImage(file, 1200);
    $('#profForm').dataset.banner = r.data;
    $('#bnDrop').style.backgroundImage = `url('${r.data}')`; $('#bnDrop').classList.add('has');
    $('[data-act="banner-clear"]').hidden = false;
    $('#pfErr').textContent = '';
  } catch { $('#pfErr').textContent = 'Non riesco a leggere questa immagine. Prova con un JPG o PNG.'; }
}
function submitProfile() {
  const name = $('#pfName').value.trim(), handle = $('#pfHandle').value.trim().replace(/^@/, '').toLowerCase();
  if (!name) { $('#pfErr').textContent = 'Il nome non può essere vuoto.'; return; }
  if (!/^[a-z0-9._]{3,24}$/.test(handle)) { $('#pfErr').textContent = 'Nome utente: 3-24 caratteri tra lettere, numeri, punto e trattino basso.'; return; }
  const type = $('#profForm input[name="pfType"]:checked')?.value || profile.type;
  let link = $('#pfLink').value.trim();
  if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
  try { if (link) link = new URL(link).href; } catch { $('#pfErr').textContent = 'Il link non sembra un indirizzo web.'; $('#pfLink').focus(); return; }
  const tiers = $$('#profForm .tier-edit fieldset').map(f => ({ name: $('[data-tier="name"]', f).value.trim(), price: Math.max(1, Math.min(999, +$('[data-tier="price"]', f).value || 1)), perks: $('[data-tier="perks"]', f).value.trim() })).filter(t => t.name);
  const next = { ...profile, name, handle, type, tiers: $('#profForm .tier-edit') ? tiers : profile.tiers, bio: $('#pfBio').value.trim(), link, banner: $('#profForm').dataset.banner || '', signature: sigOut() };
  try { localStorage.setItem('novae.profile', JSON.stringify(next)); }
  catch { $('#pfErr').textContent = 'Spazio pieno su questo dispositivo: scegli un banner più leggero.'; return; }
  Object.assign(profile, next);
  Object.assign(ARTISTS.me, { name, handle, type, bio: profile.bio });
  closeSheet(); toast('Profilo aggiornato'); refresh();
}

/* ---------------- 12. Messaggi ---------------- */
function renderMessages(tid) {
  const root = $('#messages');
  const th = blocked.has(tid) ? null : THREADS.find(t => t.id === tid) || (tid && ARTISTS[tid] ? { id: tid, msgs: [], time: 'ora', unread: 0 } : null);
  if (th) {
    th.unread = 0;
    window.NovaePush?.syncAppBadge();
    const a = ARTISTS[th.id];
    root.innerHTML = `
      <div class="chat">
        <div class="chat-top"><button class="icon-btn" data-act="back" data-fallback="#messaggi" aria-label="Indietro"><i class="ph-light ph-caret-left"></i></button>${avatarRing(th.id, 'sm')}<div><strong>${a.name}</strong><small>${a.country}</small></div></div>
        <div class="bubbles" id="bubbles">${th.msgs.length ? th.msgs.map(([who, text]) => `<p class="bubble ${who === 'me' ? 'me' : ''}">${text}</p>`).join('') : `<div class="empty"><strong>Inizia tu</strong><p>Scrivi il primo messaggio a ${a.name.split(' ')[0]}.</p></div>`}</div>
        <form class="composer" data-thread="${th.id}"><label class="sr-only" for="msgInput" hidden>Messaggio</label><input id="msgInput" placeholder="Scrivi un messaggio" autocomplete="off"><button aria-label="Invia"><i class="ph-light ph-paper-plane-right"></i></button></form>
      </div>`;
    if (!THREADS.includes(th)) THREADS.unshift(th);
    $('#bubbles').lastElementChild?.scrollIntoView({ block: 'end' });
    return;
  }
  root.innerHTML = `
    <div class="msg-head">${crop('messaggi')}<h1>Messaggi</h1><button class="icon-btn" data-act="soon" aria-label="Nuovo messaggio"><i class="ph-light ph-note-pencil"></i></button></div>
    ${THREADS.filter(t => !blocked.has(t.id)).map(t => { // a blocked person can't write to you: no chat
      const last = t.msgs[t.msgs.length - 1];
      return `<a class="thread ${t.unread ? 'unread' : ''}" href="#messaggi/${t.id}">${avatarRing(t.id, 'sm').replace(/<a /, '<span ').replace(/<\/a>$/, '</span>').replace(/href="[^"]*"/, '')}
        <div style="min-width:0"><strong>${ARTISTS[t.id].name}</strong><p>${last ? (last[0] === 'me' ? 'Tu: ' : '') + last[1] : ''}</p></div>
        <time>${t.time}${t.unread ? `<span class="badge">${t.unread}</span>` : ''}</time></a>`;
    }).join('')}`;
}

/* ---------------- 13. Impostazioni ---------------- */
// installing as an app (PWA): Chrome/Android hands us a prompt; iPhone needs Share > Add to Home Screen
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
window.addEventListener('appinstalled', () => { installEvt = null; toast('NOVAE installata'); if (cur.name === 'impostazioni') refresh(); });
const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function install() {
  if (installEvt) { installEvt.prompt(); installEvt = null; return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  openSheet(`<h3>Installa NOVAE</h3>${ios
    ? '<p>In Safari tocca <strong>Condividi</strong> <i class="ph-light ph-export"></i>, poi <strong>Aggiungi alla schermata Home</strong>.</p>'
    : '<p>Apri il menu del browser <i class="ph-light ph-dots-three-vertical"></i> e scegli <strong>Installa app</strong> (o <strong>Aggiungi a schermata Home</strong>).</p>'}`);
}
function renderSettings() {
  const code = store.get('novae.in') || 'NVE-ALFA';
  const toggles = store.get('novae.toggles') ? JSON.parse(store.get('novae.toggles')) : { priv: false, notif: false, auto: true, rate: true };
  const push = window.NovaePush;
  const pushStatus = push ? push.getStatus() : 'unsupported';
  const pushOn = pushStatus === 'active';
  const pushSub = {
    active: 'Attive su questo dispositivo',
    'ios-install': 'Su iPhone aggiungi prima NOVAE alla schermata Home',
    denied: 'Bloccate dal browser: riattivale nelle impostazioni',
    unsupported: 'Non supportate da questo browser',
    off: 'Messaggi, recensioni, commenti e attività',
  }[pushStatus];
  const pushNote = pushStatus === 'ios-install'
    ? '<div class="push-note"><span>Per ricevere notifiche su iPhone aggiungi NOVAE alla schermata Home da Safari (Condividi → Aggiungi alla schermata Home).</span><button type="button" class="btn-ghost" data-act="install">Come aggiungerla</button></div>'
    : pushStatus === 'denied'
      ? '<div class="push-note"><span>Hai bloccato le notifiche: riattivale dalle impostazioni di Safari o del dispositivo.</span></div>'
      : '';
  const pushPrefs = push ? push.getPrefs() : {};
  let pushTestHtml = '';
  /* TEST-PUSH-UI-START */
  if (pushOn && push) {
    pushTestHtml = `<div class="push-test">
      <select id="pushTestEvent" aria-label="Evento di test">${push.events.map(ev => `<option value="${ev.id}">${ev.id} · ${T(ev.label)}</option>`).join('')}</select>
      <button type="button" class="btn-ghost" data-act="push-test">Invia notifica di test</button>
    </div>`;
  }
  /* TEST-PUSH-UI-END */
  const pushSubList = pushOn && push
    ? `<div class="push-sublist">${push.events.map(ev => `<div class="set-row"><span>${ev.label}<small>${ev.sub}</small></span><label class="switch"><input type="checkbox" data-push-pref="${ev.id}" ${pushPrefs[ev.id] ? 'checked' : ''} aria-label="${ev.label}"><span></span></label></div>`).join('')}${pushTestHtml}</div>`
    : '';
  const sw = (k, label, sub, checked = toggles[k]) => `<div class="set-row"><span>${label}<small>${sub}</small></span><label class="switch"><input type="checkbox" data-toggle="${k}" ${checked ? 'checked' : ''} aria-label="${label}"><span></span></label></div>`;
  $('#settings').innerHTML = `
    <div class="set-head">${crop('impostazioni')}<h1>Impostazioni</h1></div>
    <div class="set-group"><h2>Account</h2>
      <button class="set-row set-link" data-act="edit-profile"><span>Modifica profilo<small>${ARTISTS.me.name}, @${ARTISTS.me.handle}</small></span><i class="ph-light ph-caret-right"></i></button>
      ${sw('priv', 'Profilo privato', 'Solo chi segui vede le tue opere')}
      <div class="set-row"><span>Lingua<small>Interfaccia</small></span><select aria-label="Lingua" data-lang><option value="it" ${LANG === 'it' ? 'selected' : ''}>Italiano</option><option value="en" ${LANG === 'en' ? 'selected' : ''}>English</option></select></div>
    </div>
    <div class="set-group"><h2>Esperienza</h2>
      ${sw('notif', 'Notifiche Novae', pushSub, pushOn)}
      ${pushNote}
      ${pushSubList}
      ${sw('auto', 'Riproduzione automatica', 'Video e audio nel feed')}
      ${sw('rate', 'Mostra valutazioni', 'Le stelle rosse sopra le opere')}
    </div>
    <div class="set-group"><h2>Inviti</h2>
      <div class="set-row"><span>Il tuo codice<small>Sei entrato con questo invito</small></span><span class="invite-code">${code}</span></div>
      <div class="set-row"><span>Invita qualcuno<small>${INVITES} inviti, ognuno vale 14 giorni</small></span><button class="btn-ghost" data-act="my-qr">Mostra QR</button></div>
    </div>
    <div class="set-group"><h2>App</h2>
      ${isApp() ? '<div class="set-row"><span>App installata<small>Stai usando NOVAE dalla schermata Home</small></span><i class="ph-light ph-check"></i></div>'
        : '<div class="set-row"><span>Installa l\'app<small>NOVAE sulla schermata Home, a schermo intero</small></span><button class="btn-ghost" data-act="install">Installa</button></div>'}
    </div>
    <div class="set-group"><h2>Regole e privacy</h2>
      <a class="set-row set-link" href="#doc/regole"><span>Regole della community<small>Cosa si può pubblicare e come funzionano le segnalazioni</small></span><i class="ph-light ph-caret-right"></i></a>
      <a class="set-row set-link" href="#doc/termini"><span>Termini d'uso</span><i class="ph-light ph-caret-right"></i></a>
      <a class="set-row set-link" href="#doc/privacy"><span>Privacy</span><i class="ph-light ph-caret-right"></i></a>
    </div>
    <div class="set-group">
      <div class="set-row"><span class="danger">Esci da NOVAE</span><button class="btn-ghost danger" data-act="logout">Esci</button></div>
    </div>`;
}
