/* Tele: hace de servidor (lleva la partida) y de pantalla común. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var game = new NaveGame();
  var COLORS = NAVE_COLORS;
  var lastScreen = null;

  // ---------- Pantallas ----------
  var curScreen = null, tvSeen = null;
  function show(id) {
    ['sConnecting', 'sLobby', 'sIntro', 'sPlay', 'sMeeting', 'sEject', 'sEnd'].forEach(function (s) {
      $(s).classList.toggle('hidden', s !== id);
    });
    if (curScreen !== id) { curScreen = id; var el = $(id); el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }
    if (window.FONDO) { if (id === 'sLobby' || id === 'sConnecting') FONDO.resume(); else FONDO.pause(); }
  }

  // ---------- Sonidos sencillos ----------
  var actx = null;
  function audioOn() {
    if (actx) return;
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  }
  function beep(freqs, dur, type, vol) {
    if (!actx) return;
    var t0 = actx.currentTime;
    freqs.forEach(function (f, i) {
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(vol || 0.08, t0 + i * dur);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (i + 1) * dur);
      o.connect(g); g.connect(actx.destination);
      o.start(t0 + i * dur); o.stop(t0 + (i + 1) * dur);
    });
  }
  game.onEvent = function (e) {
    if (e === 'meeting') beep([880, 660, 880, 660], 0.18);
    else if (e === 'lightsOut') beep([300, 200, 150], 0.25, 'sawtooth');
    else if (e === 'lightsOn') beep([500, 800], 0.12, 'sine');
    else if (e === 'task') beep([1200], 0.08, 'sine', 0.04);
    else if (e === 'eject') beep([400, 350, 300, 250], 0.3, 'triangle');
    else if (e === 'end') beep([523, 659, 784, 1046], 0.2, 'triangle', 0.1);
    else if (e === 'intro') beep([392, 523], 0.25, 'triangle');
    else if (e === 'reactorOn') beep([880, 440, 880, 440], 0.2, 'sawtooth');
    else if (e === 'reactorOff') beep([500, 800], 0.12, 'sine');
  };

  // Pantalla siempre encendida
  var wakeLock = null;
  function keepAwake() {
    try { if (navigator.wakeLock && !wakeLock) navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; l.addEventListener('release', function () { wakeLock = null; }); }).catch(function () {}); } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') keepAwake(); });
  document.addEventListener('click', function () { audioOn(); keepAwake(); });
  document.addEventListener('keydown', function () { audioOn(); keepAwake(); });

  // ---------- Red (servidor común en js/servidor.js) ----------
  var server = new NaveServer(game, {
    onChange: function () { AJUSTES.save(game.settings); if (game.phase === 'lobby') renderLobby(); },
    onStatus: function (st) {
      $('lost').classList.toggle('hidden', st === 'ready' || st === 'opening');
      if (st === 'ready' && game.phase === 'lobby') renderLobby();
    },
    onLang: function (l) { setLang(l); },
    onStart: function () { audioOn(); lastScreen = null; }
  });
  function phoneUrl() {
    var base = location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/, '');
    return base + 'movil.html?sala=' + server.code + NET.testParams();
  }
  // ajustes guardados en esta tele
  game.setSettings(AJUSTES.load() || {});
  var refreshSettings = AJUSTES.build($('setPanel'), function () { return game.settings; }, function (ch) { game.setSettings(ch); settingsChanged(); });
  function settingsChanged() { AJUSTES.save(game.settings); refreshSettings(); renderLobby(); }
  $('btnSettings').onclick = function () { refreshSettings(); $('setModal').classList.remove('hidden'); setTimeout(function () { $('setClose').focus(); }, 50); };
  $('setClose').onclick = function () { $('setModal').classList.add('hidden'); };
  function startServer(c) {
    try { localStorage.setItem('nave.tvcode', c); } catch (e) {}
    server.open(c);
  }

  // ---------- Sala de espera ----------
  var qrDone = null;
  function renderLobby(force) {
    $('code').textContent = server.code || '----';
    try { localStorage.setItem('nave.tvcode', server.code); } catch (e) {}
    var url = phoneUrl();
    var shortUrl = url.replace(/^https?:\/\//, '').split('?')[0];
    $('url').textContent = shortUrl;
    if (qrDone !== url && window.qrcode) {
      qrDone = url;
      try {
        var q = qrcode(0, 'M'); q.addData(url); q.make();
        $('qr').innerHTML = q.createImgTag(6, 2);
      } catch (e) { $('qr').textContent = ''; }
    }
    var humans = game.humans();
    var list = $('plist');
    list.innerHTML = '';
    if (!humans.length) {
      var d = document.createElement('div'); d.className = 'muted'; d.style.gridColumn = '1 / -1'; d.style.fontSize = '1.5vw';
      d.textContent = t('tv.noPlayers'); list.appendChild(d);
    }
    humans.forEach(function (h) {
      var card = document.createElement('div');
      card.className = 'pcard' + (h.connected ? '' : ' off') + (tvSeen && !tvSeen[h.id] ? ' jump' : '');
      tvSeen = tvSeen || {}; tvSeen[h.id] = 1;
      card.appendChild(DRAW.avatarCanvas(COLORS[h.color].hex, Math.max(48, Math.round(window.innerWidth * 0.06)), { look: h.look }));
      var n = document.createElement('div'); n.textContent = h.name; card.appendChild(n);
      var lv = document.createElement('div'); lv.className = 'lvl'; lv.textContent = t('xp.short', { n: h.level || 1 }); card.appendChild(lv);
      list.appendChild(card);
    });
    var bots = Math.max(0, game.settings.total - humans.length);
    $('botsFill').textContent = t('tv.botsFill', { n: bots });
    $('totalVal').textContent = game.settings.total;
    segOn('setImp', game.settings.impostors);
    var maxI = NaveGame.maxImps(Math.max(game.settings.total, humans.length));
    var ib = $('setImp').querySelectorAll('button');
    for (var k = 0; k < ib.length; k++) ib[k].disabled = +ib[k].getAttribute('data-v') > maxI;
    segOn('setLang', I18N.lang);
    segOn('setBot', game.settings.botLevel);
    segOn('setMap', game.settings.map);
    $('btnStart').disabled = !humans.length;
    if (game.phase === 'lobby') show('sLobby');
  }
  function segOn(id, v) {
    var bs = $(id).querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-v') === String(v));
  }
  function bindSeg(id, fn) {
    var bs = $(id).querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) (function (b) { b.onclick = function () { fn(b.getAttribute('data-v')); renderLobby(); }; })(bs[i]);
  }
  $('totalMinus').onclick = function () { game.setSettings({ total: game.settings.total - 1 }); renderLobby(); };
  $('totalPlus').onclick = function () { game.setSettings({ total: game.settings.total + 1 }); renderLobby(); };
  bindSeg('setImp', function (v) { game.setSettings({ impostors: +v }); });
  bindSeg('setLang', function (v) { setLang(v); });
  bindSeg('setBot', function (v) { game.setSettings({ botLevel: v }); AJUSTES.save(game.settings); });
  bindSeg('setMap', function (v) { game.setSettings({ map: v }); AJUSTES.save(game.settings); });
  function setLang(l) { I18N.set(l); I18N.apply(); lastScreen = null; }
  $('btnStart').onclick = function () { startGame(); };
  $('btnFs').onclick = function () {
    var el = document.documentElement;
    try { (el.requestFullscreen || el.webkitRequestFullscreen).call(el); } catch (e) {}
  };
  $('btnAgain').onclick = function () { game.backToLobby(); };
  function startGame() { audioOn(); if (game.start()) lastScreen = null; }

  // ---------- Dibujo del mapa (sin jugadores: así nadie ve quién congela a quién) ----------
  var cv = $('map'), ctx = cv.getContext('2d');
  function resize() {
    var dpr = window.devicePixelRatio || 1;
    cv.width = window.innerWidth * dpr; cv.height = window.innerHeight * dpr;
  }
  window.addEventListener('resize', function () { resize(); if (game.phase === 'lobby') renderLobby(); });
  // Cuenta atrás de la sala (la pone el anfitrión desde su móvil)
  setInterval(function () {
    var el = $('tvAuto'), left = game.phase === 'lobby' && game.autoStartAt ? Math.max(0, Math.ceil((game.autoStartAt - Date.now()) / 1000)) : 0;
    el.classList.toggle('hidden', !left);
    if (left) el.textContent = t('ph.autoLeft', { t: Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2) });
  }, 500);
  resize();
  function drawMap(time) {
    var w = cv.width, h = cv.height;
    var M = NAVE_MAP;
    var s = Math.min(w / (M.w + 200), h / (M.h + 150));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1026'; ctx.fillRect(0, 0, w, h);
    ctx.setTransform(s, 0, 0, s, (w - M.w * s) / 2, (h - M.h * s) / 2 + 30 * s);
    DRAW.ship(ctx, { t: time, tr: t, lightsOut: game.lightsOut, reactor: !!game.reactorAt, res: s });
    if (game.reactorAt) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = 'rgba(255,0,0,' + (0.15 + 0.12 * Math.sin(time * 8)) + ')';
      ctx.fillRect(0, 0, w, h);
    }
    if (game.lightsOut) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.55 + 0.1 * Math.sin(time * 3)) + ')';
      ctx.fillRect(0, 0, w, h);
    }
  }

  // ---------- Pantallas de juego ----------
  function name(id) { var p = game.players[id]; return p ? p.name : '?'; }
  function hex(id) { var p = game.players[id]; return p ? COLORS[p.color].hex : '#999'; }

  function renderIntro() {
    var n = game.list().filter(function (p) { return p.role === 'imp'; }).length;
    $('introTitle').textContent = n === 1 ? t('tv.thereAre1') : t('tv.thereAreN', { n: n });
    show('sIntro');
  }
  var lastAlarm = -1;
  function renderPlay() {
    show('sPlay');
    var vp = game.visibleProgress();
    $('taskFill').parentNode.style.visibility = vp === null ? 'hidden' : '';
    $('taskFill').style.width = Math.round((vp || 0) * 100) + '%';
    var secs = Math.floor(game.now - game.startedAt);
    $('clock').textContent = Math.floor(secs / 60) + ':' + ('0' + (secs % 60)).slice(-2);
    $('lightsAlert').classList.toggle('hidden', !game.lightsOut);
    $('reactorAlert').classList.toggle('hidden', !game.reactorAt);
    if (game.reactorAt) {
      var left = Math.max(0, Math.ceil(game.reactorAt - game.now));
      $('reactorAlert').textContent = t('tv.reactor', { n: left });
      if (left !== lastAlarm) { lastAlarm = left; beep([700], 0.15, 'square', 0.06); }
    }
  }
  function card(p, extra) {
    var ghost = game.isGhost(p);
    var c = document.createElement('div');
    c.className = 'mcard' + (ghost ? ' dead' : '');
    c.appendChild(DRAW.avatarCanvas(COLORS[p.color].hex, Math.max(44, Math.round(window.innerWidth * 0.055)), { frozen: !p.alive && !p.ejected, ghost: p.ejected, look: p.look }));
    var n = document.createElement('div'); n.textContent = p.name; c.appendChild(n);
    if (extra) extra(c);
    return c;
  }
  // Frases de los bots en la reunión
  var talkKey = '';
  function renderTalk() {
    var talk = game.talkNow(), box = $('tvTalk');
    var k = JSON.stringify(talk) + I18N.lang;
    $('sMeeting').classList.toggle('many', game.list().length > 12);
    if (k === talkKey) return;
    var isNew = talk.length > Math.max(0, box.childElementCount - 1);
    talkKey = k;
    box.classList.toggle('hidden', !talk.length);
    $('sMeeting').classList.toggle('withTalk', !!talk.length);
    box.innerHTML = '';
    var h = document.createElement('div'); h.className = 'talkTitle'; h.textContent = t('talk.title'); box.appendChild(h);
    var size = Math.max(36, Math.round(window.innerWidth * 0.032));
    talk.forEach(function (e, i) {
      var p = game.players[e[0]]; if (!p) return;
      var row = document.createElement('div'); row.className = 'talkRow' + (isNew && i === talk.length - 1 ? ' pop' : '');
      row.appendChild(DRAW.avatarCanvas(COLORS[p.color].hex, size, { look: p.look }));
      var b = document.createElement('div'); b.className = 'bubble';
      var n = document.createElement('b'); n.textContent = p.name + ': '; b.appendChild(n);
      b.appendChild(document.createTextNode(NAVE_TALK(e, name)));
      row.appendChild(b); box.appendChild(row);
    });
    box.scrollTop = box.scrollHeight;
    if (isNew) beep([520], 0.06);
  }
  var meetingKey = '';
  function renderMeeting() {
    var m = game.meeting;
    show('sMeeting');
    var splash = game.now - m.startedAt < 2.5;
    $('tvSplash').classList.toggle('hidden', !splash);
    if (splash) {
      $('tvSplash').className = 'tvSplash ' + (m.reason === 'report' ? 'body' : 'meet');
      $('tvSplashTitle').textContent = m.reason === 'report' ? t('sp.body') : t('sp.meeting');
    }
    $('mReason').textContent = m.reason === 'report'
      ? t('tv.reportBy', { name: name(m.caller), victim: name(m.victim) })
      : t('tv.buttonBy', { name: name(m.caller) });
    $('mPhase').textContent = m.sub === 'discuss' ? t('tv.discuss') : t('tv.vote');
    $('mTimer').textContent = t('tv.secondsLeft', { n: Math.max(0, Math.ceil(m.end - game.now)) });
    renderTalk();
    var key = m.sub + '|' + game.list().map(function (p) { return p.id + (p.vote !== undefined ? 'v' : '') + (p.ready ? 'r' : ''); }).join(',');
    if (key === meetingKey) return;
    meetingKey = key;
    var grid = $('mGrid'); grid.innerHTML = '';
    game.list().forEach(function (p) {
      grid.appendChild(card(p, function (c) {
        var s = document.createElement('div'); s.className = 'muted'; s.style.fontSize = '1.1vw';
        if (game.isGhost(p)) s.textContent = t('tv.frozen');
        else if (m.sub === 'vote' && p.vote !== undefined) { s.textContent = t('tv.voted'); var tk = document.createElement('span'); tk.className = 'tick'; tk.textContent = '✔'; c.appendChild(tk); }
        else if (m.sub === 'discuss' && p.ready) { var tk2 = document.createElement('span'); tk2.className = 'tick'; tk2.textContent = '✔'; c.appendChild(tk2); }
        c.appendChild(s);
      }));
    });
  }
  // 05-12: carita del que votó (gris si los votos son anónimos)
  function voterFace(id, r) {
    var sz = Math.max(16, Math.round(window.innerWidth * 0.018)), p = game.players[id];
    if (r.anon || !p) { var d = document.createElement('span'); d.style.background = '#8a90a8'; return d; }
    var c = DRAW.avatarCanvas(hex(id), sz, { look: p.look }); c.className = 'face'; return c;
  }
  var ejectShown = null;
  function renderEject() {
    var r = game.ejectRes;
    if (ejectShown === r) return;
    ejectShown = r;
    show('sEject');
    var stage = $('ejectStage'); stage.innerHTML = '';
    if (r.ejected) {
      var a = DRAW.avatarCanvas(hex(r.ejected), Math.round(window.innerHeight * 0.22), { look: game.players[r.ejected].look });
      stage.appendChild(a);
      $('ejectText').textContent = t('tv.ejected', { name: name(r.ejected) });
      $('ejectSub').textContent = !r.confirm ? '' : (r.wasImp ? t('tv.wasImp', { name: name(r.ejected) }) : t('tv.wasNotImp', { name: name(r.ejected) }));
    } else {
      $('ejectText').textContent = t('tv.noEject');
      $('ejectSub').textContent = r.tie ? t('tv.tie') : t('tv.skipped');
    }
    // quién votó a quién (puntitos de color)
    var grid = $('ejectGrid'); grid.innerHTML = '';
    var targets = game.list().filter(function (p) { return r.votes.hasOwnProperty(p.id) || r.counts[p.id]; });
    targets.forEach(function (p) {
      grid.appendChild(card(p, function (c) {
        if (r.ejected === p.id) c.classList.add('out');
        var v = document.createElement('div'); v.className = 'votes';
        for (var id in r.votes) if (r.votes[id] === p.id) v.appendChild(voterFace(id, r));
        c.appendChild(v);
      }));
    });
    var sk = document.createElement('div'); sk.className = 'mcard';
    sk.innerHTML = '<div style="font-size:3vw">⏭</div><div>' + t('tv.skipVotes') + '</div>';
    var v2 = document.createElement('div'); v2.className = 'votes';
    for (var id in r.votes) if (r.votes[id] === 'skip') v2.appendChild(voterFace(id, r));
    sk.appendChild(v2); grid.appendChild(sk);
  }
  var endShown = null;
  function renderEnd() {
    var r = game.endRes;
    if (endShown === r) return;
    endShown = r;
    show('sEnd');
    var nImp = r.imps.length;
    $('endTitle').textContent = r.winner === 'crew' ? t('tv.crewWin') : (nImp > 1 ? t('tv.impsWin') : t('tv.impWin'));
    $('endTitle').style.color = r.winner === 'crew' ? '#6fb6ff' : '#ff6b6b';
    $('endReason').textContent = t({ tasks: 'tv.reasonTasks', ejected: 'tv.reasonEjected', frozen: 'tv.reasonFrozen', reactor: 'tv.reasonReactor' }[r.reason]);
    $('endImpLabel').textContent = nImp > 1 ? t('tv.impsWere') : t('tv.impWas');
    var box = $('endImps'); box.innerHTML = '';
    r.imps.forEach(function (id) { var cc = card(game.players[id]); cc.classList.remove('dead'); cc.style.borderColor = '#e5484d'; box.appendChild(cc); });
    $('endTime').textContent = t('tv.time') + ': ' + Math.floor(r.time / 60) + ':' + ('0' + (r.time % 60)).slice(-2);
    setTimeout(function () { try { $('btnAgain').focus(); } catch (e) {} }, 300);
    if (window.EFX) { if (r.winner === 'crew') EFX.confetti(); else EFX.snow(); }
  }

  function frame(ms) {
    var time = ms / 1000;
    var ph = game.phase;
    if (ph !== 'lobby') drawMap(time);
    if (ph !== lastScreen) {
      lastScreen = ph;
      meetingKey = ''; ejectShown = null; endShown = null;
      if (ph === 'lobby') { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); renderLobby(); setTimeout(function () { $('btnStart').focus(); }, 100); }
    }
    if (ph === 'intro') renderIntro();
    else if (ph === 'play') renderPlay();
    else if (ph === 'meeting') renderMeeting();
    else if (ph === 'eject') renderEject();
    else if (ph === 'end') renderEnd();
    requestAnimationFrame(frame);
  }

  // ---------- Arranque ----------
  I18N.apply();
  var saved = null;
  try { saved = localStorage.getItem('nave.tvcode'); } catch (e) {}
  startServer(saved && /^[A-Z]{4}$/.test(saved) ? saved : NET.makeCode());
  requestAnimationFrame(frame);

  // para pruebas automáticas
  window.__game = game;
  window.__server = server;
  if (window.FONDO) FONDO.start({ parade: true, lane: [0.9, 0.99] });
})();
