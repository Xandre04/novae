/* NOVAE · Router, all the event listeners and start-up. Loaded last.
   The js/*.js files are plain scripts that share one scope, loaded in order by index.html. */
'use strict';

/* ---------------- Router ---------------- */
const RENDER = {
  invito: () => drawQR(),
  doc: renderDoc,
  hub: renderHub,
  scopri: renderFeed,
  post: renderThread,
  vista: renderVista,
  galleria: renderStile,
  stile: () => {}, // static "coming soon" page
  disciplina: renderCine,
  opera: renderDetail,
  novae: initGlobe,
  mercato: renderMarket,
  profilo: extra => renderProfile(undefined, extra),
  artista: renderProfile,
  messaggi: renderMessages,
  impostazioni: renderSettings,
};
const TITLES = {
  invito: 'Invito', doc: 'Regole e privacy', scopri: 'Scopri', post: 'Post', vista: 'Opera', galleria: 'Galleria', stile: 'Plus', disciplina: 'Galleria', opera: 'Opera',
  novae: 'Novae', mercato: 'Mercato', profilo: 'Profilo', artista: 'Artista', messaggi: 'Messaggi', impostazioni: 'Impostazioni',
};
const scrollMemo = new Map(); // hash -> scrollY, so "back" lands where you left
let curHash = null;
const trail = []; // visited hashes, so the back button knows if history.back() stays inside NOVAE
const overlayOpen = () => $('#arc').classList.contains('open') || sheetUp || !$('#search').hidden || !!$('.mostra');
let resetFeedSwipe = null, resetBars = null;
function goHash(h, replace = false) {
  if (replace) {
    try { history.replaceState(null, '', h); } catch { /* Safari rate-limit guard */ }
    route(true);
    return;
  }
  if (location.hash === h) { route(); return; }
  location.hash = h;
  // iOS Safari can occasionally drop hashchange after replaceState/pushState: guarantee route() runs
  setTimeout(() => { if (location.hash === h && curHash !== h) route(); }, 0);
}
function switchFeedMode(to) {
  if (to === 'vista' && cur.name === 'scopri') {
    const id = visibleFeedWork();
    goHash(id ? '#vista/' + id : '#vista', true);
  } else if (to === 'scopri' && cur.name === 'vista') {
    goHash('#scopri', true);
  }
}
function commitSwipeRoute(to, param, prevY) {
  const h = to === 'vista' ? (param ? '#vista/' + param : '#vista') : '#scopri';
  if (curHash !== null) scrollMemo.set(curHash, prevY);
  curHash = h;
  if (trail.length) trail[trail.length - 1] = h; else trail.push(h);
  try { history.replaceState(null, '', h); } catch { /* Safari rate-limit guard */ }
  document.body.dataset.screen = to;
  document.title = `${TITLES[to]} | NOVAE`;
  if (HUB.some(x => x.k === to)) { prefs.lastHub = to; savePrefs(); }
  cur = { name: to, param: param || '' };
  syncModeTabs(to);
  resetBars?.();
}
function route(replace = false) {
  resetFeedSwipe?.();
  if (curHash !== null) scrollMemo.set(curHash, cur.name === 'scopri' ? feedScrollY() : window.scrollY);
  curHash = location.hash;
  if (replace && trail.length) trail[trail.length - 1] = curHash;
  else if (trail.length > 1 && trail[trail.length - 2] === curHash) trail.pop();
  else if (trail[trail.length - 1] !== curHash) trail.push(curHash);
  let [name, param, extra] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (name === 'seguiti') name = 'stile'; // old link to the followed-artists works
  document.body.classList.toggle('out', !store.get('novae.in'));
  if (!store.get('novae.in') && name !== 'doc') name = 'invito'; // rules, terms and privacy are readable before entering
  else if (!name || name === 'invito' || !(name in RENDER)) name = 'hub';
  if (name === 'galleria' && param) name = 'disciplina';
  const screen = name === 'artista' ? 'profilo' : name;
  setArc(false);
  closeSheet();
  $('#search').hidden = true;
  // leaving Scorri or Sfoglia lets go of their pictures (both are drawn again on the way back): two full feeds in memory
  // at once were too much for iPhone Safari
  const was = document.body.dataset.screen;
  if (was === 'vista' && screen !== 'vista') { reelObserver?.disconnect(); releaseImgs($('#vista')); $('#vista').innerHTML = ''; vistaPending = null; }
  if (was === 'scopri' && screen !== 'scopri') { captureFeedAnchor(); releaseImgs($('#feed')); $('#feed').innerHTML = ''; }
  const slide = was === 'scopri' && screen === 'vista' ? 'slide-in-r'
    : was === 'vista' && screen === 'scopri' ? 'slide-in-l' : '';
  $$('.screen').forEach(s => {
    const on = s.dataset.screen === screen;
    s.classList.remove('slide-in-r', 'slide-in-l', 'no-anim', 'swipe-peek', 'swipe-front');
    s.classList.toggle('active', on);
    if (on && slide && !reduceMotion) {
      s.classList.add(slide);
      s.addEventListener('animationend', () => s.classList.remove(slide), { once: true });
    }
  });
  document.body.dataset.screen = screen;
  document.title = name === 'hub' ? 'NOVAE' : `${TITLES[name] || ''} | NOVAE`;
  if (HUB.some(h => h.k === name)) { prefs.lastHub = name; savePrefs(); }
  cur = { name, param };
  RENDER[name](param, extra);
  const y = scrollMemo.get(curHash) || 0;
  window.scrollTo(0, 0);
  if (screen === 'scopri') { const fs = feedScroller(); if (fs) fs.scrollTop = y; }
  else if (y) requestAnimationFrame(() => window.scrollTo(0, y));
  resetBars?.();
}
let cur = { name: '', param: '' };
// Re-render the current screen in place (after follow, publish, edits...), keeping the scroll position
function refresh() {
  const y = cur.name === 'scopri' ? feedScrollY() : window.scrollY;
  RENDER[cur.name]?.(cur.param);
  requestAnimationFrame(() => {
    if (cur.name === 'scopri') { const fs = feedScroller(); if (fs) fs.scrollTop = y; }
    else window.scrollTo(0, y);
  });
}
// Pull to refresh on the feed (touch): pull down from the top, release to get a fresh order
let feedSwiping = false;
(() => {
  let x0 = null, y0 = null, dy = 0, busy = false;
  const ptr = $('#ptr');
  const reset = () => { ptr.classList.remove('ready', 'spin'); ptr.style.removeProperty('--pull'); ptr.style.opacity = ''; };
  window.addEventListener('touchstart', e => {
    if (cur.name !== 'scopri' || feedScrollY() > 0 || busy || e.touches.length > 1 || overlayOpen()) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dy = 0;
  }, { passive: true });
  window.addEventListener('touchmove', e => {
    if (y0 === null) return;
    if (feedSwiping || e.touches.length > 1) { x0 = y0 = null; reset(); return; }
    const dx = Math.abs(e.touches[0].clientX - x0), rawY = e.touches[0].clientY - y0;
    if (dy < 16 && dx > Math.max(8, rawY * 1.1)) { x0 = y0 = null; reset(); return; } // horizontal swipe: don't pull down
    dy = Math.max(0, rawY);
    ptr.style.setProperty('--pull', Math.min(dy, 110) + 'px');
    ptr.style.opacity = Math.min(1, dy / 70);
    ptr.classList.toggle('ready', dy > 70);
  }, { passive: true });
  window.addEventListener('touchend', () => {
    if (y0 === null) return;
    x0 = y0 = null;
    if (dy <= 70) { reset(); return; }
    busy = true; buzz();
    ptr.classList.add('spin');
    setTimeout(() => {
      for (let i = FEED.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [FEED[i], FEED[j]] = [FEED[j], FEED[i]]; }
      renderFeed(); reset(); busy = false;
      toast('Feed aggiornato');
    }, 900);
  });
  window.addEventListener('touchcancel', () => { if (y0 !== null) { x0 = y0 = null; reset(); } });
})();

// Swipe left / right in Scopri to slide smoothly between Sfoglia (X-style feed) and Scorri (reels):
// ONLY the single viewport-sized #vista layer translates on the GPU (never the tall #feed), keeping 60/120fps on iOS & Android
(() => {
  const scopriScr = $('.screen[data-screen="scopri"]');
  const vistaScr = $('.screen[data-screen="vista"]');
  const feedEl = $('#feed');
  const vistaEl = $('#vista');
  let settling = null;
  const clearEl = el => {
    if (!el) return;
    el.classList.remove('swipe-moving');
    el.style.transition = el.style.transform = el.style.opacity = '';
  };
  const teardownPeek = d => {
    if (!d?.peek) return;
    if (d.mode === 'scopri') {
      clearEl(vistaEl);
      vistaScr.classList.remove('swipe-peek');
      releaseImgs(vistaEl);
      vistaEl.innerHTML = '';
      vistaPending = null;
    } else {
      scopriScr.classList.remove('swipe-peek');
      vistaScr.classList.remove('swipe-front');
      releaseImgs(feedEl);
      feedEl.innerHTML = '';
    }
    d.peek = false;
  };



  const mountPeek = d => {
    if (d.peek) return;
    d.peek = true;
    if (d.mode === 'scopri') {
      vistaScr.classList.add('swipe-peek');
      d.startId = renderVista(visibleFeedWork(), true); // 1 reel only: instant on mobile
      if (!d.fullBleed) d.w = Math.max(vistaEl.clientWidth || 0, feedEl.clientWidth || 0, 520);
      vistaEl.classList.add('swipe-moving');
      vistaEl.style.transition = 'none';
      vistaEl.style.transform = `translate3d(${d.w}px, 0, 0)`;
      if (!d.fullBleed) vistaEl.style.opacity = '0';
    } else {
      d.savedY = scrollMemo.get('#scopri') || 0;
      d.feedSlice = renderFeed(true); // 3-4 visible posts only: instant on mobile
      scopriScr.classList.add('swipe-peek');
      const fs = feedScroller();
      if (fs) {
        if (d.feedSlice?.anchor) {
          const aEl = $(`.xpost[data-thread="${d.feedSlice.anchor.id}"]`, feedEl);
          fs.scrollTop = aEl ? Math.max(0, aEl.offsetTop - d.feedSlice.anchor.top) : 0;
        } else {
          fs.scrollTop = d.savedY;
        }
      }
      vistaScr.classList.add('swipe-front');
      if (!d.fullBleed) d.w = Math.max(vistaEl.clientWidth || 0, scopriScr.clientWidth || 0, 520);
    }
  };

  const paintDrag = d => {
    const abs = Math.abs(d.dx);
    if (d.mode === 'scopri') {
      if (d.dx < 0) {
        if (!d.peek) mountPeek(d);
        const x = Math.max(0, d.w + d.dx);
        vistaEl.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
        if (!d.fullBleed) vistaEl.style.opacity = Math.min(1, (abs / d.w) * 1.4).toFixed(3);
      } else if (d.peek) {
        vistaEl.style.transform = `translate3d(${d.w}px, 0, 0)`;
        if (!d.fullBleed) vistaEl.style.opacity = '0';
      }
    } else {
      if (d.dx > 0) {
        if (!d.peek) mountPeek(d);
        const x = Math.min(d.w, d.dx);
        vistaEl.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
        if (!d.fullBleed) vistaEl.style.opacity = Math.max(0, 1 - (abs / d.w) * .9).toFixed(3);
      } else {
        // outer right edge on Scorri: tiny elastic tug on the single #vista layer
        const tx = -Math.min(22, Math.sqrt(abs) * 2);
        vistaEl.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
        if (!d.fullBleed) vistaEl.style.opacity = '';
      }
    }
  };


  const endDrag = (d, cancelled) => {
    feedSwiping = false;
    document.body.classList.remove('swiping');
    if (d.locked !== 'h') { document.body.classList.remove('swipe-active'); return; }
    paintDrag(d); // ensure final finger position is painted before settling

    const expect = d.mode === 'scopri' ? -1 : 1;
    const abs = Math.abs(d.dx);
    const thresh = Math.min(64, d.w * .16);
    const fresh = performance.now() - d.lastT < 120;
    const flick = fresh && abs > 18 && Math.sign(d.vel) === expect && Math.abs(d.vel) > .2;
    const commit = !cancelled && d.peek && Math.sign(d.dx) === expect && (abs >= thresh || flick);
    const rem = commit ? Math.max(0, d.w - Math.min(d.w, abs)) : Math.min(d.w, abs);
    const dur = reduceMotion || rem < 2 ? 0
      : Math.round(Math.max(140, Math.min(240, 115 + (rem / Math.max(1, d.w)) * 145 - Math.min(65, Math.abs(d.vel) * 50))));

    let done = false, timer = 0;
    const abort = () => {
      if (done) return;
      done = true; clearTimeout(timer);
      if (settling?.abort === abort) settling = null;
      clearEl(vistaEl);
      teardownPeek(d);
      document.body.classList.remove('swipe-active');
      syncModeTabs(cur.name);
    };
    const finish = () => {
      if (done) return;
      done = true; clearTimeout(timer);
      if (settling?.finish === finish) settling = null;
      document.body.classList.remove('swipe-active');
      if (commit) {
        if (d.mode === 'scopri') {
          const prevY = feedScrollY();
          captureFeedAnchor();
          scopriScr.classList.remove('active', 'no-anim', 'slide-in-l', 'slide-in-r');
          releaseImgs(feedEl);
          feedEl.innerHTML = '';
          vistaScr.classList.remove('swipe-peek', 'slide-in-l', 'slide-in-r');
          vistaScr.classList.add('no-anim', 'active');
          clearEl(vistaEl);
          commitSwipeRoute('vista', d.startId, prevY);
          activateVista();
          resetBars?.();
        } else {
          reelObserver?.disconnect();
          releaseImgs(vistaEl);
          vistaEl.innerHTML = '';
          vistaPending = null;
          clearEl(vistaEl);
          vistaScr.classList.remove('active', 'no-anim', 'slide-in-l', 'slide-in-r', 'swipe-front');
          scopriScr.classList.remove('swipe-peek', 'slide-in-l', 'slide-in-r');
          scopriScr.classList.add('no-anim', 'active');
          const fs = feedScroller();
          hydrateFeed(d.feedSlice);
          if (!d.feedSlice?.anchor && fs) fs.scrollTop = d.savedY;
          commitSwipeRoute('scopri', '', 0);
        }
      } else {
        clearEl(vistaEl);
        teardownPeek(d);
      }
    };

    if (commit) { syncModeTabs(d.mode === 'scopri' ? 'vista' : 'scopri'); resetBars?.(); } // switch active pill immediately on release
    if (dur === 0 || (d.mode === 'scopri' && !d.peek)) { finish(); return; }
    // flush starting transform so even a 1-frame flick animates smoothly
    void vistaEl.offsetWidth;
    const ease = 'cubic-bezier(.22, 1, .36, 1)';
    vistaEl.style.transition = `transform ${dur}ms ${ease}${d.fullBleed ? '' : `, opacity ${dur}ms ease`}`;
    const targetX = d.mode === 'scopri' ? (commit ? 0 : d.w) : (commit ? d.w : 0);
    vistaEl.style.transform = `translate3d(${targetX}px, 0, 0)`;
    if (!d.fullBleed) vistaEl.style.opacity = d.mode === 'scopri' ? (commit ? '1' : '0') : (commit ? '0' : '1');
    const onEnd = e => { if (e.target === vistaEl && e.propertyName === 'transform') { vistaEl.removeEventListener('transitionend', onEnd); finish(); } };
    vistaEl.addEventListener('transitionend', onEnd);
    timer = setTimeout(() => { vistaEl.removeEventListener('transitionend', onEnd); finish(); }, dur + 60);
    settling = { finish, abort };
  };

  const sw = hDrag(window, {
    canStart: (target, mouse) => (cur.name === 'scopri' || cur.name === 'vista') && !overlayOpen()
      && !target.closest('.dock, #arc, #sheet, #search, .mostra, .cmp, .mode-tabs, .stories, input, textarea, select' + (mouse ? ', button' : '')),
    begin: (target, mouse) => {
      if (settling) settling.finish(); // finish any in-flight settle cleanly before starting a new swipe
      const car = !mouse ? target.closest('.car') : null;
      const fullBleed = innerWidth <= 560;
      return {
        mode: cur.name, peek: false, startId: null, feedSlice: null, savedY: 0, fullBleed,
        w: fullBleed ? innerWidth : Math.max(vistaEl.clientWidth || 0, feedEl.clientWidth || 0, 520),
        car, carAtStart: car ? car.scrollLeft <= 2 : true, carAtEnd: car ? car.scrollLeft + car.clientWidth >= car.scrollWidth - 2 : true,
      };
    },
    lock: (d, dx) => {
      if (d.mode === 'scopri' && dx > 0) return false; // nothing to the left of Sfoglia: never hijack OS edge-back
      if (d.car && ((dx < 0 && !d.carAtEnd) || (dx > 0 && !d.carAtStart))) return false; // "Correlati" scroll sideways first
      if (!d.mouse && d.mode === 'vista' && dx < 0 && d.x0 > innerWidth - 28) return false;
      feedSwiping = true;
      if (dblTimer) { clearTimeout(dblTimer); dblTimer = null; } // don't open Mostra / pause after starting a swipe
      document.body.classList.add('swipe-active');
      if (d.mouse) document.body.classList.add('swiping');
      if (d.mode === 'vista') { vistaEl.classList.add('swipe-moving'); vistaEl.style.transition = 'none'; }
      return true;
    },
    paint: paintDrag,
    end: endDrag,
  });
  resetFeedSwipe = () => {
    if (settling) { const abort = settling.abort; settling = null; abort(); }
    const d = sw.cancel();
    if (d) { clearEl(vistaEl); teardownPeek(d); }
    feedSwiping = false;
    document.body.classList.remove('swiping', 'swipe-active');
  };
  document.addEventListener('dragstart', e => {
    if ((cur.name === 'scopri' || cur.name === 'vista') && e.target.closest('#feed, #vista')) e.preventDefault();
  });

  // Trackpad two-finger horizontal swipe
  let wheelAcc = 0, wheelResetT = 0, wheelCoolUntil = 0;
  window.addEventListener('wheel', e => {
    if ((cur.name !== 'scopri' && cur.name !== 'vista') || overlayOpen()) return;
    if (e.ctrlKey || e.metaKey || e.target.closest('.car, .stories, .dock, #arc, #sheet, #search, .mostra')) return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.6 || Math.abs(e.deltaX) < 3) return;
    const wantRight = cur.name === 'scopri' && e.deltaX > 0;
    const wantLeft = cur.name === 'vista' && e.deltaX < 0;
    if (!wantRight && !wantLeft) return;
    e.preventDefault();
    const now = performance.now();
    if (now < wheelCoolUntil) return;
    wheelAcc += e.deltaX;
    clearTimeout(wheelResetT);
    wheelResetT = setTimeout(() => { wheelAcc = 0; }, 180);
    if (wantRight && wheelAcc >= 80) {
      wheelAcc = 0; wheelCoolUntil = now + 650;
      switchFeedMode('vista');
    } else if (wantLeft && wheelAcc <= -80) {
      wheelAcc = 0; wheelCoolUntil = now + 650;
      switchFeedMode('scopri');
    }
  }, { passive: false });
})();

function goBack(fallback) {
  if (trail.length > 1) history.back(); else location.hash = fallback;
}

/* double-tap / double-click to like, with a heart burst */
let dblTimer = null, dblEl = null;
function setLike(w, on, actorId = 'me') {
  on ? liked.add(w.id) : liked.delete(w.id);
  saveLikes();
  $$(`[data-act="like"][data-id="${w.id}"]`).forEach(b => {
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    b.querySelector('i').className = `bi bi-like${on ? '-fill' : ''}`;
    b.classList.remove('pop'); void b.offsetWidth; if (on) b.classList.add('pop');
  });
  $$(`[data-count="${w.id}"]`).forEach(s => s.textContent = s.dataset.short ? short(likeCount(w)) : fmt(likeCount(w)));
  if (on) {
    buzz();
    const recipients = [w.a, w.co].filter(aid => aid && aid !== actorId);
    window.NovaePush?.notifyEvent('E8', { workId: w.id, workTitle: w.t, actorId, actorName: ARTISTS[actorId]?.name || ARTISTS.me.name }, { recipients, actorId });
  }
}
function burst(host, e) {
  const r = host.getBoundingClientRect();
  const b = document.createElement('span');
  b.className = 'burst';
  b.innerHTML = '<i class="bi bi-like-fill"></i>';
  b.style.setProperty('--x', (e.clientX - r.left) + 'px');
  b.style.setProperty('--y', (e.clientY - r.top) + 'px');
  host.appendChild(b);
  setTimeout(() => b.remove(), 900);
}

/* ---------------- Events ---------------- */
document.addEventListener('load', e => {
  if (e.target.tagName === 'IMG') { e.target.classList.add('loaded'); e.target.parentElement?.classList.add('loaded'); }
}, true);
// a picture that can't load: stop the shimmer and leave a quiet empty frame instead of a broken-image icon
document.addEventListener('error', e => {
  if (e.target.tagName === 'IMG') { e.target.classList.add('broken'); e.target.parentElement?.classList.add('loaded'); }
}, true);
addEventListener('offline', () => toast('Sei offline: vedi quello che hai già aperto'));
addEventListener('online', () => toast('Di nuovo online'));

document.addEventListener('click', e => {
  // a link to the page you're already on (e.g. Sfoglia while in Sfoglia) takes you back to the top
  const here = e.target.closest('a[href^="#"]');
  if (here && here.getAttribute('href') === location.hash && !here.closest('#sheet') && !e.target.closest('[data-dbl]')) {
    e.preventDefault();
    if (cur.name === 'scopri') feedScroller()?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    else scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    return;
  }
  // choosing the point of a comment: a tap on the work marks it instead of opening it
  const ptMedia = document.body.classList.contains('pt-picking') && e.target.closest('#thread .x-media');
  if (ptMedia) { e.preventDefault(); setPt(ptMedia, e); return; }
  // Double-tap target: first tap waits briefly, second tap likes instead of opening
  const dbl = e.target.closest('[data-dbl]');
  if (dbl && !e.target.closest('[data-act]')) {
    e.preventDefault();
    if (dblTimer && dblEl === dbl) {
      clearTimeout(dblTimer); dblTimer = null;
      const w = byId[dbl.dataset.dbl];
      if (!liked.has(w.id)) setLike(w, true);
      burst(dbl, e);
      return;
    }
    clearTimeout(dblTimer);
    dblEl = dbl;
    dblTimer = setTimeout(() => {
      dblTimer = null;
      if (dbl.matches('.x-media')) { // Sfoglia: the feed as an exhibition, from this work
        const works = feedList();
        openShow({ works, name: T('Sfoglia'), start: Math.max(0, works.findIndex(w => w.id === dbl.dataset.dbl)) });
        return;
      }
      const h = dbl.getAttribute('href');
      if (h) { location.hash = h; return; }
      const reel = dbl.closest('.reel'); // single tap on a reel: pause / resume video and audio
      if (reel && reel.dataset.type !== 'image') reel.classList.toggle('paused');
    }, 260);
    return;
  }
  if (e.target.closest('.sr')) addRecent($('#q').value);
  if (e.target.closest('#arc')) {
    // pointer taps are handled by the wheel (spin, then open); keyboard Enter (detail 0) follows the link
    if (e.detail === 0 && e.target.closest('.arc-item')) setArc(false); else e.preventDefault();
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el) {
    // a tap on the post's empty/black area (not the picture, a link or a button) opens its comments
    const xp = e.target.closest('.xpost[data-thread]');
    if (xp && !e.target.closest('a, button, input, [data-dbl]') && !getSelection().toString()) location.hash = '#post/' + xp.dataset.thread;
    return;
  }
  const act = el.dataset.act;
  const w = byId[el.dataset.id];
  switch (act) {
    case 'cat-sub': catPick.sub = catPick.sub === el.dataset.v ? '' : el.dataset.v; catPick.styles.clear(); refresh(); break;
    case 'cat-style': { const v = el.dataset.v; catPick.styles.has(v) ? catPick.styles.delete(v) : catPick.styles.add(v); refresh(); break; }
    case 'cat-clear': if (el.dataset.v === 'sub') { catPick.sub = ''; catPick.styles.clear(); } else catPick.styles.clear(); refresh(); break;
    case 'story': e.preventDefault(); closeSheet(() => openStory(el.dataset.a)); break;
    case 'msg-filter': setMsgFilter(el.dataset.v); break;
    case 'requests': openRequestsSheet(); break;
    case 'req-yes': case 'req-no': answerRequest(el.dataset.a, el.dataset.act === 'req-yes'); break;
    case 'group': openGroup(el.dataset.a); break;
    case 'chat-file': $('#' + el.dataset.v).click(); break;
    case 'chat-mic': toggleRec(el); break;
    case 'call': toast('Le chiamate arrivano con il server di NOVAE'); break;
    case 'scope': {
      const v = el.dataset.v;
      if (v === 'luogo' && feedScope === 'luogo') { openPlaces(); break; } // the place again: choose another
      feedScope = prefs.feedScope = v; savePrefs(); syncScope(); refresh();
      feedScroller()?.scrollTo({ top: 0 }); $('#reels')?.scrollTo({ top: 0 });
      resetBars?.();
      break;
    }
    case 'place': feedPlace = prefs.place = el.dataset.v; feedScope = prefs.feedScope = 'luogo'; savePrefs(); syncScope(); closeSheet(); refresh(); resetBars?.(); break;
    case 'speed': openSheet(`<h3>Velocità di riproduzione</h3><div class="action-list">${[.5, 1, 1.5, 2].map(v => `<button data-act="speed-set" data-v="${v}" aria-pressed="${(prefs.speed || 1) === v}">${String(v).replace('.', ',')}×${(prefs.speed || 1) === v ? ' <i class="ph-light ph-check"></i>' : ''}</button>`).join('')}</div>`); break;
    case 'speed-set': prefs.speed = +el.dataset.v; savePrefs(); $$('video').forEach(v => { v.playbackRate = prefs.speed; }); document.documentElement.style.setProperty('--speed', prefs.speed); closeSheet(); toast(`Velocità ${String(prefs.speed).replace('.', ',')}×`); break;
    case 'mode': {
      const to = el.dataset.v;
      if (to === cur.name) {
        if (to === 'scopri') feedScroller()?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        else $('#reels')?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      } else switchFeedMode(to);
      break;
    }
    case 'thread':
      if (cur.name === 'post' && cur.param === w.id) { $('#replyInput')?.focus(); break; }
      focusReply = true;
      location.hash = '#post/' + w.id;
      break;
    case 'repost': {
      const on = !reposted.has(w.id);
      on ? reposted.add(w.id) : reposted.delete(w.id);
      store.set('novae.reposted', JSON.stringify([...reposted]));
      $$(`[data-act="repost"][data-id="${w.id}"]`).forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      $$(`[data-rp="${w.id}"]`).forEach(s => s.textContent = s.dataset.short ? short(repostCount(w)) : fmt(repostCount(w)));
      toast(on ? 'Ripubblicata per chi ti segue' : 'Ripubblicazione annullata');
      if (on) {
        buzz();
        const recipients = [w.a, w.co].filter(aid => aid && aid !== 'me');
        window.NovaePush?.notifyEvent('E9', { workId: w.id, workTitle: w.t, actorId: 'me', actorName: ARTISTS.me.name }, { recipients, actorId: 'me' });
      }
      break;
    }
    case 'not-interested': {
      hidden.add(w.id);
      store.set('novae.hidden', JSON.stringify([...hidden]));
      closeSheet();
      const undo = () => { hidden.delete(w.id); store.set('novae.hidden', JSON.stringify([...hidden])); if (cur.name === 'scopri') refresh(); };
      toast('Non vedrai più questa opera', { label: 'Annulla', fn: undo });
      if (cur.name === 'scopri') refresh();
      else if (cur.name === 'post') location.hash = '#scopri';
      break;
    }
    case 'unhide-all': hidden.clear(); store.del('novae.hidden'); refresh(); break;
    case 'arc': {
      // double tap on the star: back to the main menu (timed by hand, dblclick isn't reliable on phones)
      const now = Date.now(), dbl = now - lastStarTap < 400;
      lastStarTap = dbl ? 0 : now;
      if (dbl) goHash('#hub');
      else setArc(el.getAttribute('aria-expanded') !== 'true');
      break;
    }
    case 'arc-close': setArc(false); break;
    case 'search': openSearch(); break;
    case 'search-close': $('#search').hidden = true; break;
    case 'sheet-close': { // a link inside a sheet: close it first, then go (otherwise going back would land on the sheet again)
      const h = el.getAttribute('href');
      if (h) { e.preventDefault(); closeSheet(() => goHash(h)); } else closeSheet();
      break;
    }
    case 'bars': setArc(false); openBars(); break;
    case 'install': install(); break;
    case 'notifs': openNotifs(); break;
    case 'create': openCreate(); break;
    case 'my-qr': openMyQR(); break;
    case 'card': openCard(); break;
    case 'prof-more': openProfMore(el.dataset.a); break;
    case 'share-profile': shareProfile(el.dataset.a); break;
    case 'mute': toggleMute(el.dataset.a); break;
    case 'block': blockUser(el.dataset.a); break;
    case 'unblock': unblockUser(el.dataset.a); break;
    case 'report-user': openReportUser(el.dataset.a); break;
    case 'card-save': saveCard(); break;
    case 'cmp': break;
    case 'glayer': toggleLayer(el.dataset.v); break;
    case 'globe-out': zoomOut(); break;
    case 'globe-in': zoomIn(); break;
    case 'car-step': { // a mouse has no sideways swipe: the arrows move the carousel one slide
      e.preventDefault();
      const car = el.parentElement.querySelector('.car');
      car.scrollBy({ left: +el.dataset.dir * car.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
      break;
    }
    case 'pt-pick': togglePtPick(el); break;
    case 'pt': showPt(+el.dataset.x, +el.dataset.y); break;
    case 'sig-clear': clearSig(); break;
    case 'ar': openAR(w); break; // the "prima e dopo" bar: dragging it must not open or like the work
    case 'problem': openProblem(); break;
    case 'invite-share': {
      const text = `Entra su NOVAE con il mio codice ${myCode()}`, url = inviteLink(myCode());
      if (navigator.share) navigator.share({ title: 'NOVAE', text, url }).catch(() => {});
      else navigator.clipboard?.writeText(`${text}: ${url}`).then(() => toast('Invito copiato'), () => toast(myCode()));
      break;
    }
    case 'back': goBack(el.dataset.fallback || '#hub'); break;
    case 'recent': $('#q').value = el.dataset.v; renderResults(el.dataset.v); $('#q').focus(); break;
    case 'recent-clear': recent = []; store.del('novae.recent'); renderResults(''); break;
    case 'like': setLike(w, !liked.has(w.id)); break;
    case 'share': {
      const url = location.href.split('#')[0] + '#opera/' + w.id;
      if (navigator.share) navigator.share({ title: w.t, url }).catch(() => {});
      else navigator.clipboard?.writeText(url).then(() => toast('Link copiato'), () => toast('Link: ' + url));
      break;
    }
    case 'comments':
      openSheet(`<h3>${fmt(w.comments)} commenti</h3>${w.comments ? COMMENTS.map(([id, t]) => `<div class="comment">${avatarRing(id, 'sm')}<div><strong>${ARTISTS[id].name}</strong> ${whoTag(id)}${typeOf(id) === 'critico' ? `<div class="x-reply-rating">${rating(4.5, 13)}</div>` : ''}<p>${t}</p></div></div>`).join('') : '<p>Ancora nessun commento. Scrivi il primo.</p>'}
        <form class="composer" data-comment="${w.id}"><input placeholder="Aggiungi un commento" aria-label="Commento" autocomplete="off"><button aria-label="Invia"><i class="ph-light ph-paper-plane-right"></i></button></form>`);
      break;
    case 'info':
      openSheet(`<h3>${w.t}</h3>${rating(w.rating, 18)}<p style="margin-top:12px">${w.desc}</p><p style="margin-top:8px;color:var(--ink-3)">${ARTISTS[w.a].name}, ${w.disc.toLowerCase()}, ${w.year}</p><a class="btn-ghost" href="#opera/${w.id}">Scheda completa</a>`);
      break;
    case 'more': {
      // three dots: Salva (only when not already inline), Segnala, Non mi interessa (your own works: Selezionati, Modifica, Elimina)
      const hasSave = !!el.closest('.xpost, .reel, .d-actions')?.querySelector(`[data-act="save"][data-id="${w.id}"]`);
      openSheet(`<h3>${w.t}</h3><div class="action-list">
        ${hasSave ? '' : `<button data-act="save" data-id="${w.id}"><i class="bi bi-save${saved.has(w.id) ? '-fill' : ''}"></i><span>${saved.has(w.id) ? 'Rimuovi dai salvati' : 'Salva'}<small>@${(ARTISTS[w.a] || ARTISTS.me).handle}</small></span></button>`}
        ${w.a === 'me'
          ? `<button data-act="pick" data-id="${w.id}"><i class="${MY_PICKS.includes(w.id) ? 'ph-fill' : 'ph-light'} ph-push-pin"></i>${MY_PICKS.includes(w.id) ? 'Togli dai selezionati' : 'Metti tra i selezionati'}</button>
             <button data-act="edit-work" data-id="${w.id}"><i class="ph-light ph-pencil-simple"></i>Modifica opera</button>
             <button class="danger" data-act="delete" data-id="${w.id}"><i class="ph-light ph-trash"></i>Elimina opera</button>`
          : `<button data-act="report" data-id="${w.id}"><i class="bi bi-report"></i>Segnala</button>
             <button data-act="not-interested" data-id="${w.id}"><i class="bi bi-hide"></i>Non mi interessa</button>`}
        ${w.type === 'video' ? `<button data-act="speed" data-id="${w.id}"><i class="ph-light ph-gauge"></i><span>Velocità di riproduzione<small>${String(prefs.speed || 1).replace('.', ',')}×</small></span></button>` : ''}
      </div>`);
      break;
    }
    case 'pick': {
      const i = MY_PICKS.indexOf(w.id);
      if (i > -1) MY_PICKS.splice(i, 1); else { MY_PICKS.unshift(w.id); MY_PICKS.length = Math.min(MY_PICKS.length, 4); }
      savePicks(); closeSheet(); toast(i > -1 ? 'Tolta dai selezionati' : 'Tra i selezionati del tuo profilo'); refresh();
      break;
    }
    case 'save': {
      const on = !saved.has(w.id);
      on ? saved.add(w.id) : saved.delete(w.id);
      saveSaved();
      $$(`.act[data-act="save"][data-id="${w.id}"]`).forEach(b => {
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
        b.querySelector('i').className = `bi bi-save${on ? '-fill' : ''}`;
      });
      if (el.closest('.sheet')) closeSheet();
      toast(on ? 'Salvata nel tuo profilo' : 'Rimossa dai salvati');
      if (on) buzz();
      break;
    }
    case 'copy-link': {
      const url = location.href.split('#')[0] + '#opera/' + w.id;
      navigator.clipboard?.writeText(url).then(() => toast('Link copiato'), () => toast(url));
      closeSheet();
      break;
    }
    case 'report': openReport(w); break;
    case 'delete':
      openSheet(`<h3>Eliminare "${w.t}"?</h3><p>Sparisce dal feed e dal tuo profilo. Non si può annullare.</p>
        <div class="action-list"><button class="danger" data-act="delete-yes" data-id="${w.id}"><i class="ph-light ph-trash"></i>Elimina</button>
        <button data-act="sheet-close"><i class="bi bi-close"></i>Annulla</button></div>`);
      break;
    case 'delete-yes': deleteMine(el.dataset.id); break;
    case 'publish': openPublish(); break;
    case 'expand': el.classList.toggle('open'); break;
    case 'edit-profile': openEditProfile(); break;
    case 'play': {
      const box = el.closest('.vista, .player');
      const playing = !box.classList.contains('playing');
      box.classList.toggle('playing', playing);
      if (playing) toast('Anteprima: il player vero arriva nella prossima alpha');
      break;
    }
    case 'vista-step': stepVista(+el.dataset.dir); break;
    case 'edit-work': openPublish(w); break;
    case 'pick-star': {
      const f = el.closest('form'), n = +el.dataset.v;
      f.dataset.stars = f.dataset.stars == n ? 0 : n; // tap the same star again to clear
      $$('[data-act="pick-star"]', f).forEach(b => { b.classList.toggle('on', +b.dataset.v <= +f.dataset.stars); b.setAttribute('aria-checked', +b.dataset.v === +f.dataset.stars); });
      break;
    }
    case 'banner-clear': {
      $('#profForm').dataset.banner = '';
      $('#bnDrop').style.backgroundImage = ''; $('#bnDrop').classList.remove('has');
      el.hidden = true;
      break;
    }
    case 'related': {
      const open = el.getAttribute('aria-expanded') !== 'true';
      el.setAttribute('aria-expanded', open);
      $('#relPanel').classList.toggle('open', open);
      break;
    }
    case 'country-prev': stepCountry(-1); break;
    case 'country-next': stepCountry(1); break;
    case 'ptab': profTab = el.dataset.v; profAll = false; renderProfile(el.dataset.a || undefined); break;
    case 'pall': profAll = true; refresh(); break;
    case 'pall-works': profTab = 'Opere'; profAll = true; refresh(); $('#profile .ph-tabs')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); break;
    case 'bio-more': { const b = $('#bcBio'); b.classList.toggle('clamp'); el.textContent = T(b.classList.contains('clamp') ? 'Mostra tutto' : 'Mostra meno'); break; }
    case 'psort': selectProfSort(el.dataset.v, el.dataset.a || ''); break;
    case 'subscribe': openTiers(el.dataset.a); break;
    case 'tier': {
      const id = el.dataset.a, i = +el.dataset.i, t = tiersOf(id)[i];
      if (subTier[id] === i) { subbed.delete(id); delete subTier[id]; toast(`Abbonamento a ${ARTISTS[id].name} annullato`); }
      else { subbed.add(id); subTier[id] = i; toast(`Abbonato a ${ARTISTS[id].name}: ${t.name}`); buzz(); }
      saveSubbed(); closeSheet(); refresh();
      break;
    }
    case 'follow': {
      const id = el.dataset.a;
      followed.has(id) ? followed.delete(id) : followed.add(id);
      saveFollowed();
      toast(followed.has(id) ? `Ora segui ${ARTISTS[id].name}` : `Non segui più ${ARTISTS[id].name}`);
      if (followed.has(id)) {
        buzz();
        if (id && id !== 'me') window.NovaePush?.notifyEvent('E6', { actorId: 'me', actorName: ARTISTS.me.name }, { recipients: [id], actorId: 'me' });
      }
      refresh();
      if (followed.has(id)) $(`#profile [data-act="follow"][data-a="${id}"]`)?.classList.add('pop'); // small press-back on the new state
      break;
    }
    /* TEST-PUSH-UI-START */
    case 'push-test': window.NovaePush?.sendTest($('#pushTestEvent')?.value); break;
    /* TEST-PUSH-UI-END */
    case 'buy': toast('Acquisto in crediti disponibile a breve'); break;
    case 'logout': store.del('novae.in'); location.hash = '#invito'; break;
    case 'soon': toast('Presto disponibile'); break;
  }
});

document.addEventListener('submit', e => {
  const f = e.target;
  if (f.id === 'pubForm') { e.preventDefault(); submitPublish(f); return; }
  if (f.dataset.reply) { e.preventDefault(); submitReply(f); return; }
  if (f.id === 'profForm') { e.preventDefault(); submitProfile(); return; }
  if (f.id === 'problemForm') { e.preventDefault(); submitProblem(); return; }
  if (f.id === 'reportForm') { e.preventDefault(); submitReport(f); return; }
  if (f.classList.contains('composer')) {
    e.preventDefault();
    const input = f.querySelector('input');
    const text = input.value.trim();
    if (!text) return;
    if (f.dataset.thread) {
      sendMsg(f.dataset.thread, text);
      input.value = ''; f.classList.remove('has-text');
      input.focus();
    } else {
      f.insertAdjacentHTML('beforebegin', `<div class="comment"><span class="avatar-ring sm" style="display:grid;place-items:center;--w:24px">${crop('profilo')}</span><div><strong>Tu</strong><p>${text.replace(/</g, '&lt;')}</p></div></div>`);
      const cw = byId[f.dataset.comment];
      const recipients = cw ? [cw.a, cw.co].filter(aid => aid && aid !== 'me') : [];
      window.NovaePush?.notifyEvent('E3', { workId: f.dataset.comment, workTitle: cw?.t || '', actorId: 'me', actorName: ARTISTS.me.name, text, hasPoint: false }, { recipients, actorId: 'me' });
      input.value = '';
    }
  }
});

document.addEventListener('change', e => {
  if (e.target.id === 'pubFile') { onPubFile(e.target.files[0]); return; }
  if (e.target.id === 'chatPhoto' || e.target.id === 'chatFile') { onChatFile(e.target); return; }
  if (e.target.id === 'groupStory') { onGroupStory(e.target); return; }
  if (e.target.id === 'bnFile') { onBannerFile(e.target.files[0]); return; }
  if (e.target.id === 'pubBefore' || e.target.id === 'pubSteps' || e.target.id === 'pubMaking') { onPubExtra(e.target); return; }
  if (e.target.matches('[data-lang]')) { store.set('novae.lang', e.target.value); location.reload(); return; }
  if (e.target.dataset.pushPref) { window.NovaePush?.setEventPref(e.target.dataset.pushPref, e.target.checked); return; }
  const k = e.target.dataset.toggle;
  if (!k) return;
  if (k === 'notif' && window.NovaePush) { window.NovaePush.handleMasterToggle(e.target); return; }
  const t = store.get('novae.toggles') ? JSON.parse(store.get('novae.toggles')) : { priv: false, notif: false, auto: true, rate: true };
  t[k] = e.target.checked;
  store.set('novae.toggles', JSON.stringify(t));
});

// writing: the camera becomes "+" and the microphone becomes "send"
$('#messages').addEventListener('input', e => { if (e.target.id === 'msgInput') e.target.form.classList.toggle('has-text', !!e.target.value.trim()); });
$('#q').addEventListener('input', e => renderResults(e.target.value));
// carousels: the dot of the slide on screen lights up
document.addEventListener('scroll', e => {
  const car = e.target;
  if (!car.classList?.contains('car')) return;
  const i = Math.round(car.scrollLeft / car.clientWidth), box = car.parentElement;
  $$('.car-dots i', box).forEach((d, j) => d.classList.toggle('on', j === i));
  box.classList.toggle('car-moved', i > 0); box.classList.toggle('car-end', i === car.children.length - 1);
}, true);
// "prima e dopo": the bar moves the edge between sketch and finished work
document.addEventListener('input', e => { if (e.target.matches('.cmp-range')) e.target.parentElement.style.setProperty('--x', e.target.value + '%'); });
// process posts: every 1.2 s each one shows its next stage, and holds one beat longer on the finished work
setInterval(() => $$('.steps').forEach(s => {
  const ims = $$('img', s), k = (+s.dataset.k + 1) % (ims.length + 1), on = Math.min(k, ims.length - 1);
  s.dataset.k = k;
  ims.forEach((im, i) => im.classList.toggle('on', i === on));
  $$('.steps-dots i', s).forEach((d, i) => d.classList.toggle('on', i === on));
}), 1200);

$('#q').addEventListener('keydown', e => { if (e.key === 'Enter') addRecent(e.target.value); });

document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  const scr = document.body.dataset.screen;
  if (e.key === 'Escape') { setArc(false); closeSheet(); $('#search').hidden = true; return; }
  if ($('#arc').classList.contains('open') && !$('#arc').classList.contains('closing')) {
    const dir = { ArrowRight: -1, ArrowDown: -1, ArrowLeft: 1, ArrowUp: 1 }[e.key];
    if (dir) { e.preventDefault(); wheel.live = true; spinTo(snapRot(wheel.rot) + dir * STEP, 260); return; }
    if (e.key === 'Enter' && !e.target.closest?.('.arc-item')) { e.preventDefault(); wheelGo(selIndex()); return; }
  }
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === '/' && store.get('novae.in')) { e.preventDefault(); openSearch(); }
  if (scr === 'vista' && !overlayOpen() && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); stepVista(e.key === 'ArrowDown' ? 1 : -1); }
  if (scr === 'scopri' && !overlayOpen() && e.key === 'ArrowRight') { e.preventDefault(); switchFeedMode('vista'); }
  if (scr === 'vista' && !overlayOpen() && e.key === 'ArrowLeft') { e.preventDefault(); switchFeedMode('scopri'); }
  if (scr === 'novae' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) stepCountry(e.key === 'ArrowRight' ? 1 : -1);
});

function onLocationChange() {
  const expectedScr = cur.name === 'artista' ? 'profilo' : cur.name;
  if (location.hash === curHash && document.body.dataset.screen === expectedScr) return;
  route();
}
window.addEventListener('hashchange', onLocationChange);
window.addEventListener('popstate', e => {
  if (e.state?.overlay) return; // pannelli.js handles overlay history entries
  onLocationChange();
});

/* Text that doesn't fit on its line (a long title, a long name): instead of "…" it slides to show the rest,
   stops, and slides back. Every one-line text cut by the CSS with text-overflow: ellipsis does it, found from the
   stylesheet itself; with "reduce motion" on, the "…" stays. */
(() => {
  if (reduceMotion) return;
  const sels = [];
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch { continue; } // other sites' stylesheets can't be read
    const walk = list => { for (const r of list) { if (r.selectorText && r.style?.textOverflow === 'ellipsis') sels.push(r.selectorText); if (r.cssRules?.length) walk(r.cssRules); } }; // @media blocks and nested rules too
    walk(rules);
  }
  if (!sels.length) return;
  const SEL = sels.join(',');
  let t = 0;
  const run = () => {
    t = 0;
    for (const el of document.querySelectorAll(SEL)) {
      if (!el.clientWidth || getComputedStyle(el).whiteSpace !== 'nowrap') continue;
      let inner = el.firstElementChild?.classList.contains('mq-in') && el.childNodes.length === 1 ? el.firstElementChild : null;
      const full = inner ? inner.scrollWidth : el.scrollWidth;
      const over = Math.ceil(full - el.clientWidth);
      if (over <= 2) { if (inner) { inner.replaceWith(...inner.childNodes); el.classList.remove('mq'); } continue; }
      if (!inner) { inner = document.createElement('span'); inner.className = 'mq-in'; inner.append(...el.childNodes); el.append(inner); }
      el.classList.add('mq');
      el.style.setProperty('--mq', over + 'px');
      el.style.setProperty('--mq-t', (2.4 + over / 30).toFixed(1) + 's'); // about 30 px a second, plus the stops at the ends
    }
  };
  const later = () => { if (!t) t = setTimeout(run, 160); };
  new MutationObserver(later)
    .observe(document.body, { childList: true, subtree: true });
  addEventListener('resize', later);
  addEventListener('hashchange', later);
  addEventListener('load', later);
  later();
})();

// Per te / Seguiti / place and Feed / Swipe slide away while you scroll down, and come back as soon as you scroll up
(() => {
  const last = new WeakMap();
  let lockUntil = 0; // ignore async scroll events fired by programmatic scrollTop restores
  resetBars = (lockMs = 100) => {
    document.body.classList.remove('bars-hidden');
    const fs = feedScroller(), r = $('#reels');
    if (fs) last.set(fs, Math.max(0, fs.scrollTop));
    if (r) last.set(r, Math.max(0, r.scrollTop));
    if (lockMs) lockUntil = performance.now() + lockMs;
  };
  document.addEventListener('scroll', e => {
    const el = e.target;
    if (!(el.id === 'feedScroll' || el.id === 'reels')) return;
    if ((el.id === 'feedScroll' && cur.name !== 'scopri') || (el.id === 'reels' && cur.name !== 'vista')) return;
    const max = Math.max(0, el.scrollHeight - el.clientHeight);
    const y = Math.max(0, Math.min(el.scrollTop, max));
    if (performance.now() < lockUntil) { last.set(el, y); return; }
    if (y <= 16) { last.set(el, y); document.body.classList.remove('bars-hidden'); return; }
    const prev = last.get(el);
    if (prev === undefined) { last.set(el, y); return; }
    const dy = y - prev;
    if (Math.abs(dy) < 10) return;
    last.set(el, y);
    document.body.classList.toggle('bars-hidden', dy > 0 && y > 60);
  }, true);
})();
// where to see works from: the places with artists on NOVAE
function openPlaces() {
  const places = [...new Set(AIDS.map(a => ARTISTS[a].country).filter(Boolean))].sort((x, y) => T(x).localeCompare(T(y), LOCALE));
  openSheet(`<h3>Luogo</h3><div class="action-list">${places.map(p => `<button data-act="place" data-v="${p}" aria-pressed="${p === feedPlace}"><i class="ph-light ph-map-pin"></i>${p}${p === feedPlace ? ' <i class="ph-light ph-check"></i>' : ''}</button>`).join('')}</div>`);
}

drawSky();
renderArc();
markBars();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); // app: offline + installable
route();
