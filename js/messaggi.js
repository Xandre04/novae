/* NOVAE · Messaggi: the list (stories, friends' activity, requests, filters), the chats, the app updates.
   Chats live in memory until there is a server: THREADS is in base.js. */
'use strict';

/* ---------------- Sample data ---------------- */
// what changed in the app, newest first: the "Notifiche di Sistema" chat
const UPDATES = [
  { v: '1.6.7', d: '2026-12-22', what: ['Messaggi nuovi: attività degli amici, richieste, gruppi e community', 'Foto, file e messaggi vocali nelle chat', 'Storie anche nei gruppi'] },
  { v: '1.6.6', d: '2026-12-21', what: ['I filtri di Novae stanno su una riga sopra il globo', 'I nomi sulla mappa non si sovrappongono più'] },
  { v: '1.6.5', d: '2026-12-10', what: ['Storie in cima al feed', 'Seguiti e Luogo per scegliere cosa vedere', 'Eventi d\'arte sulla mappa di Novae'] },
];
const REQUESTS = ['nicolo', 'ploy', 'teo', 'thiago', 'ananya'];
const answered = new Set(readJSON('novae.requests', [])); // requests already accepted or declined
const openRequests = () => REQUESTS.filter(a => !answered.has(a) && !followed.has(a) && !blocked.has(a));

const threadBy = id => THREADS.find(t => t.id === id);
const isGroup = t => t.kind === 'group' || t.kind === 'community';
const threadName = t => t.kind ? t.name : ARTISTS[t.id].name;
threadBy('sistema').unread = store.get('novae.update') === UPDATES[0].v ? 0 : 1;
for (const t of THREADS.filter(isGroup)) t.stories = t.kind === 'community' ? [] : WORKS.filter(w => w.a === t.members[0]).slice(0, 2).map(w => ({ src: w.img, cap: w.t, href: '#opera/' + w.id }));

// a group's story ring works like a person's: red, then grey once watched
const threadStory = t => t.kind ? !!t.stories?.length : hasStory(t.id);
function threadRing(t, cls = '') {
  const pic = t.kind === 'system' ? '<i class="nstar"></i>'
    : t.kind ? `<img src="assets/svg/pulsanti/${t.kind}.svg" alt="">` : img(avatar(t.id), '') + novaBadge(t.id);
  return `<span class="avatar-ring ${t.kind ? 'drawn' : ''} ${threadStory(t) ? 'story' : ''} ${seenStories.has(t.id) ? 'seen' : ''} ${cls}">${pic}</span>`;
}

/* ---------------- Friends' activity ---------------- */
function friendActivity() {
  const by = (aid, skip = 0) => WORKS.filter(w => w.a === aid && canSee(w))[skip];
  const mine = [...reposted].map(id => byId[id]).find(w => w && canSee(w)); // something you reposted
  return [
    { a: 'kitti', k: 'like', w: mine || by('aiko'), mine: !!mine, time: '12 min' },
    { a: 'aiko', k: 'repost', w: by('ruben'), time: '40 min' },
    { a: 'ruben', k: 'new', w: by('ruben', 1), time: '2 h' },
    { a: 'giulia', k: 'rate', w: by('ines'), n: 4, time: '3 h' },
    { a: 'livia', k: 'like', w: by('mara'), time: '5 h' },
    { a: 'ines', k: 'new', w: by('ines', 1), time: '1 g' },
    { a: 'giulia', k: 'rate', w: by('kitti'), n: 5, time: '1 g' },
  ].filter(x => x.w && !blocked.has(x.a));
}
const VERB = { like: 'ha messo mi piace a', repost: 'ha ripubblicato', new: 'ha pubblicato', rate: 'ha valutato' };
const activityLine = x => `${ARTISTS[x.a].name} ${VERB[x.k]} "${x.w.t}"${x.mine ? ', che hai ripubblicato' : ''}${x.n ? ` ${x.n}★` : ''}`;

/* ---------------- List ---------------- */
let msgFilter = 'tutti';
const MSG_FILTERS = { tutti: ['Tutti', () => true], leggere: ['Da leggere', t => t.unread > 0], gruppi: ['Gruppi', t => t.kind === 'group'], community: ['Community', t => t.kind === 'community'] };
// the last message in one line, as in "Ti ha inviato una foto"
function lastLine(t) {
  if (t.kind === 'system') return `Aggiornamento ${UPDATES[0].v}`;
  const [who, text, media] = t.msgs[t.msgs.length - 1] || [];
  if (!who) return '';
  if (media) return `${who === 'me' ? 'Hai inviato' : 'Ti ha inviato'} ${{ img: 'una foto', audio: 'un vocale', file: 'un file' }[media.k]}`;
  return (who === 'me' ? 'Tu: ' : ARTISTS[who] ? ARTISTS[who].name.split(' ')[0] + ': ' : '') + esc(text);
}
function threadList() {
  const list = THREADS.filter(t => !blocked.has(t.id) && MSG_FILTERS[msgFilter][1](t)); // a blocked person can't write to you: no chat
  return list.map(t => `<a class="thread ${t.unread ? 'unread' : ''}" href="#messaggi/${t.id}">${threadRing(t)}
      <div><strong>${threadName(t)}</strong><p>${lastLine(t)}</p></div>
      ${t.unread ? `<span class="count" aria-label="${t.unread} da leggere">${t.unread}</span>` : ''}</a>`).join('')
    || '<div class="empty"><strong>Niente qui</strong><p>Non c\'è nessuna chat con questo filtro.</p></div>';
}
function setMsgFilter(k) {
  msgFilter = k;
  $$('#messages [data-act="msg-filter"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === k)));
  $('#threads').innerHTML = threadList();
}
function renderMsgList(root) {
  const groups = THREADS.filter(t => isGroup(t) && t.stories.length).map(t => `<button class="story-item" role="listitem" data-act="story" data-a="${t.id}" aria-label="Storia di ${t.name}">${threadRing(t)}<span class="story-name">${t.name}</span></button>`);
  const people = AIDS.filter(a => hasStory(a) && !blocked.has(a)).sort((x, y) => seenStories.has(x) - seenStories.has(y));
  const act = friendActivity()[0], n = openRequests().length;
  root.innerHTML = `<div class="msgs">
    ${storiesRow(people, groups)}
    ${act ? `<a class="thread activity" href="#messaggi/attivita"><span class="avatar-ring drawn"><img src="assets/svg/pulsanti/activity.svg" alt=""></span><div><strong>Attività degli Amici</strong><p>${activityLine(act)}</p></div></a>` : ''}
    <div class="msg-head"><h1>Messaggi</h1><button class="req" data-act="requests">${n ? `<span class="count">${n}</span>` : ''}<span>Richieste</span></button></div>
    <div class="msg-filters" role="tablist" aria-label="Filtra le chat">${Object.entries(MSG_FILTERS).map(([k, [l]]) => `<button class="pill" role="tab" data-act="msg-filter" data-v="${k}" aria-selected="${k === msgFilter}">${l}</button>`).join('')}</div>
    <div id="threads">${threadList()}</div></div>`;
}
function openRequestsSheet() {
  openSheet(`<h3>Richieste</h3>${openRequests().map(a => `<div class="req-row">
      <a href="${profileHref(a)}" data-act="sheet-close"><span class="avatar-ring sm">${img(avatar(a), '')}${novaBadge(a)}</span><span><strong>${ARTISTS[a].name}</strong><small>@${ARTISTS[a].handle}</small></span></a>
      <button class="btn-accent" data-act="req-yes" data-a="${a}">Accetta</button><button class="btn-ghost" data-act="req-no" data-a="${a}">Rifiuta</button></div>`).join('')
    || '<div class="empty"><strong>Nessuna richiesta</strong><p>Quando qualcuno ti chiede l\'amicizia, la trovi qui.</p></div>'}`);
}
// friends follow each other: accepting also follows them back
function answerRequest(a, yes) {
  answered.add(a); store.set('novae.requests', JSON.stringify([...answered]));
  if (yes) { followed.add(a); saveFollowed(); toast('Ora siete amici'); }
  renderMsgList($('#messages'));
  openRequestsSheet();
}

/* ---------------- Activity and updates: two plain pages ---------------- */
const msgPage = (title, body) => `<div class="chat-top"><button class="round" data-act="back" data-fallback="#messaggi" aria-label="Indietro"><i class="ph-light ph-arrow-left"></i></button><h1>${title}</h1></div>${body}`;
function renderActivity(root) {
  root.innerHTML = msgPage('Attività degli Amici', `<div class="notifs">${friendActivity().map(x => `<a class="notif" href="#post/${x.w.id}">
    <span class="nova-wrap"><img class="notif-ava" src="${avatar(x.a)}" alt="">${novaBadge(x.a)}</span>
    <p><strong>${ARTISTS[x.a].name}</strong> <span>${VERB[x.k]}</span> <em>${x.w.t}</em>${x.mine ? ' <span>che hai ripubblicato</span>' : ''}${x.n ? ` <span class="act-stars" role="img" aria-label="${x.n} su 5">${'<i class="nstar"></i>'.repeat(x.n)}</span>` : ''}<small>${x.time}</small></p></a>`).join('')}</div>`);
}
function renderUpdates(root) {
  threadBy('sistema').unread = 0;
  store.set('novae.update', UPDATES[0].v);
  window.NovaePush?.syncAppBadge();
  root.innerHTML = msgPage('Notifiche di Sistema', `<div class="updates">${UPDATES.map(u => `<article><h2>Aggiornamento ${u.v}</h2>
    <time datetime="${u.d}">${new Date(u.d + 'T12:00').toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' })}</time><ul>${u.what.map(x => `<li>${x}</li>`).join('')}</ul></article>`).join('')}</div>`);
}

/* ---------------- Chat ---------------- */
const dayOf = t => /^\d|^ora$/.test(t.time) && !/ /.test(t.time) ? 'Oggi' : t.time[0].toUpperCase() + t.time.slice(1);
const media = m => m.k === 'img' ? `<img src="${m.src}" alt="Foto">` : m.k === 'audio' ? `<audio controls src="${m.src}" aria-label="Messaggio vocale"></audio>`
  : `<a href="${m.src}" download="${esc(m.name)}"><i class="ph-light ph-file"></i>${esc(m.name)}</a>`;
function bubbles(t) {
  const day = l => `<p class="day"><span>${l}</span></p>`;
  t.day ??= dayOf(t);
  return t.msgs.map(([who, text, m], i) => {
    const today = t.today === i, first = !i || today || t.msgs[i - 1][0] !== who; // one picture per run of messages, next to the first
    const aid = who === 'them' ? t.id : who;
    return (i ? '' : day(t.day)) + (today && i && t.day !== 'Oggi' ? day('Oggi') : '') +
      `<div class="msg ${who === 'me' ? 'me' : ''} ${first ? 'first' : ''}">${first ? `<img class="msg-ava" src="${avatar(aid)}" alt="${who === 'me' ? '' : ARTISTS[aid].name}">` : ''}<div class="bubble ${m ? 'm-' + m.k : ''}">${first && isGroup(t) && who !== 'me' ? `<small>${ARTISTS[aid].name}</small>` : ''}${m ? media(m) : esc(text)}</div></div>`;
  }).join('') || `<div class="empty"><strong>Inizia tu</strong><p>Scrivi il primo messaggio a ${ARTISTS[t.id].name.split(' ')[0]}.</p></div>`;
}
const chatEnd = () => { const b = $('#bubbles'); if (b) b.scrollTop = b.scrollHeight; };
function renderMessages(id) {
  const root = $('#messages');
  stopRec(false);
  if (id === 'attivita') return renderActivity(root);
  if (id === 'sistema') return renderUpdates(root);
  let t = blocked.has(id) ? null : threadBy(id);
  if (!t && id && ARTISTS[id] && id !== 'me' && !blocked.has(id)) THREADS.unshift(t = { id, msgs: [], time: 'ora', unread: 0 });
  if (!t) return renderMsgList(root);
  t.unread = 0;
  window.NovaePush?.syncAppBadge();
  const group = isGroup(t), ring = threadRing(t, 'sm');
  root.innerHTML = `<div class="chat">
    <div class="chat-top"><button class="round" data-act="back" data-fallback="#messaggi" aria-label="Indietro"><i class="ph-light ph-arrow-left"></i></button>
      ${group ? `<button class="chat-who" data-act="group" data-a="${t.id}"><span class="add-wrap">${ring}<i class="add" aria-hidden="true">+</i></span><span><strong>${t.name}</strong><small>${t.members.length + 1} membri</small></span></button>`
        : `<div class="chat-who">${hasStory(t.id) ? storyRing(t.id, 'sm') : avatarRing(t.id, 'sm')}<a href="${profileHref(t.id)}"><strong>${ARTISTS[t.id].name}</strong><small>@${ARTISTS[t.id].handle}</small></a></div>`}
      <button class="ci" data-act="call" aria-label="Chiama"><i class="bi bi-call"></i></button><button class="ci" data-act="call" aria-label="Videochiama"><i class="bi bi-video"></i></button></div>
    <div class="bubbles" id="bubbles">${bubbles(t)}</div>
    <form class="composer chat-bar" data-thread="${t.id}">
      <button type="button" class="ci idle" data-act="chat-file" data-v="chatPhoto" aria-label="Scatta una foto"><i class="bi bi-camera"></i></button>
      <button type="button" class="ci typing" data-act="chat-file" data-v="chatFile" aria-label="Allega un'immagine o un file"><i class="bi bi-attach"></i></button>
      <input id="msgInput" placeholder="Messaggio…" aria-label="Messaggio" autocomplete="off" enterkeyhint="send">
      <button type="button" class="ci red idle" data-act="chat-mic" aria-label="Registra un vocale"><i class="bi bi-mic"></i></button>
      <button class="ci red typing" aria-label="Invia"><i class="bi bi-send"></i></button>
      <input type="file" id="chatPhoto" accept="image/*" capture="environment" hidden><input type="file" id="chatFile" hidden>
    </form></div>`;
  chatEnd();
}
function sendMsg(id, text, m) {
  const t = threadBy(id);
  if (!t) return;
  t.day ??= dayOf(t);
  if (t.day !== 'Oggi') { if (t.msgs.length) t.today ??= t.msgs.length; else t.day = 'Oggi'; }
  t.msgs.push(['me', text, m]); t.time = 'ora';
  THREADS.splice(THREADS.indexOf(t), 1); THREADS.unshift(t); // the latest chat goes on top
  window.NovaePush?.notifyEvent('E1', { threadId: id, senderName: ARTISTS.me.name, text }, { recipients: t.members || [id], actorId: 'me' });
  if (cur.name !== 'messaggi' || cur.param !== id) return;
  $('#bubbles').innerHTML = bubbles(t);
  chatEnd();
}
// a photo is shrunk like the published ones; any other file stays as it is, for this visit
async function readPicked(file) {
  if (!file.type.startsWith('image/')) return { k: 'file', src: URL.createObjectURL(file), name: file.name };
  return { k: 'img', src: (await compressImage(file)).data };
}
async function onChatFile(input) {
  const file = input.files[0], id = input.form.dataset.thread;
  input.value = '';
  if (!file) return;
  try { sendMsg(id, '', await readPicked(file)); } catch { toast('Questa immagine non si può aprire'); }
}
// voice: tap to start, tap again to send; leaving the chat throws it away
let rec = null;
function stopRec(send) { if (rec) { rec.send = send; rec.r.stop(); } }
addEventListener('hashchange', () => stopRec(false));
async function toggleRec(btn) {
  if (rec) return stopRec(true);
  const form = btn.closest('form'), id = form.dataset.thread, hint = $('#msgInput');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { toast('Consenti il microfono per mandare un vocale'); return; }
  if (rec || !form.isConnected) { stream.getTracks().forEach(x => x.stop()); return; } // left, or tapped twice, while the permission was open
  const parts = [], mine = rec = { r: new MediaRecorder(stream), send: false };
  mine.r.ondataavailable = e => parts.push(e.data);
  mine.r.onstop = () => {
    stream.getTracks().forEach(x => x.stop()); rec = null;
    form.classList.remove('rec'); hint.disabled = false; hint.placeholder = T('Messaggio…'); btn.setAttribute('aria-label', T('Registra un vocale'));
    if (mine.send) sendMsg(id, '', { k: 'audio', src: URL.createObjectURL(new Blob(parts, { type: mine.r.mimeType })) });
  };
  mine.r.start();
  form.classList.add('rec'); hint.disabled = true; hint.placeholder = T('Registro… tocca per inviare'); btn.setAttribute('aria-label', T('Invia il vocale'));
}

/* ---------------- Groups: who is in, and their stories ---------------- */
function openGroup(id) {
  const t = threadBy(id);
  openSheet(`<h3>${t.name}</h3><div class="action-list">
      ${t.stories.length ? `<button data-act="story" data-a="${id}"><i class="ph-light ph-play-circle"></i>Guarda la storia</button>` : ''}
      <label class="grp-add"><i class="ph-light ph-plus-circle"></i>Aggiungi una storia<input type="file" class="sr-only" id="groupStory" data-a="${id}" accept="image/*"></label></div>
    <div class="grp-who">${t.members.map(a => `<a href="${profileHref(a)}" data-act="sheet-close"><span class="avatar-ring sm">${img(avatar(a), '')}${novaBadge(a)}</span><span><strong>${ARTISTS[a].name}</strong><small>@${ARTISTS[a].handle}</small></span></a>`).join('')}</div>`);
}
async function onGroupStory(input) {
  const t = threadBy(input.dataset.a);
  try {
    t.stories.unshift({ src: (await compressImage(input.files[0])).data, cap: T('Tu') });
    seenStories.delete(t.id); saveStories();
    closeSheet(); refresh(); toast('Storia aggiunta al gruppo');
  } catch { toast('Questa immagine non si può aprire'); }
}

// with the phone's keyboard open the chat takes only the space left above it
window.visualViewport?.addEventListener('resize', () => {
  const c = $('.chat');
  if (!c || cur.name !== 'messaggi') return;
  c.style.height = visualViewport.scale > 1.01 ? '' : visualViewport.height + 'px';
  window.scrollTo(0, 0); chatEnd();
});
