/* Lógica de la partida. Se ejecuta en la tele (que hace de servidor) o en el propio móvil (modo solo).
   No toca la pantalla: la tele la dibuja y los móviles reciben "fotos" (snapshots) del estado. */
(function (root) {
  var MAP = root.NAVE_MAP || require('./map.js');
  function looks() { return root.LOOKS || (typeof require !== 'undefined' ? require('./disfraces.js') : null); }

  var COLORS = [
    { id: 'red', hex: '#e5484d' }, { id: 'blue', hex: '#3e7bfa' }, { id: 'green', hex: '#30a46c' },
    { id: 'pink', hex: '#f76bb5' }, { id: 'orange', hex: '#f5a524' }, { id: 'yellow', hex: '#f2d63a' },
    { id: 'purple', hex: '#8e4ec6' }, { id: 'cyan', hex: '#2ec5ce' }, { id: 'white', hex: '#e8e8ee' },
    { id: 'lime', hex: '#99d52a' }, { id: 'brown', hex: '#9a6a3a' }, { id: 'gray', hex: '#7d8597' },
    // 05-12: hasta 20 jugadores
    { id: 'maroon', hex: '#8c1d2c' }, { id: 'navy', hex: '#1f3a8a' }, { id: 'mint', hex: '#8fe3c0' },
    { id: 'coral', hex: '#ff8a73' }, { id: 'tan', hex: '#d8b98a' }, { id: 'black', hex: '#3a3a44' },
    { id: 'rose', hex: '#c9378a' }, { id: 'olive', hex: '#7a8a2e' }
  ];
  var BOT_NAMES = ['Robi', 'Luna', 'Chispa', 'Nube', 'Pixel', 'Cometa', 'Tornillo', 'Estrella', 'Bolita', 'Rayo', 'Lupa', 'Trueno',
    'Brisa', 'Turbo', 'Galleta', 'Menta', 'Burbuja', 'Faro', 'Coco', 'Saltarín'];

  var CFG = {
    speed: 215, radius: 10,
    useRange: 54, freezeRange: 55, reportRange: 95, ventRange: 48,
    vision: 205, visionDark: 90, impVision: 230, ghostVision: 340, camRange: 390,
    freezeCd: 25, freezeCdStart: 15, sabCd: 40, sabCdStart: 20, meetingCdStart: 12,
    reactorTime: 45,
    splashTime: 2.5, discussTime: 30, voteTime: 35, ejectTime: 12, resultsTime: 4, introTime: 6,   // 05-12: los 4 primeros s de la expulsión, el móvil enseña quién votó a quién
    tasksPerPlayer: 5, maxHumans: 12, maxTotal: 20, minTotal: 5,
    humanImpWeight: 2,    // papeletas de cada persona en el sorteo de impostor (cada bot tiene 1)
    impStagger: 0.5,      // con 2 o más impostores, el segundo empieza con media espera de retraso
    afterMeetingCd: 0.6,  // tras una reunión, la espera para congelar empieza en este % (con 2 o más impostores, completa)
    botTakeover: 30 // segundos desconectado antes de que un bot mueva a ese jugador
  };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function Game() {
    this.players = {};
    this.order = [];
    this.phase = 'lobby';
    this.settings = Game.defaultSettings();
    this.gameNo = 0;
    this.now = 0;
    this.bodies = [];
    this.lightsOut = false;
    this.lightsAt = 0;
    this.reactorAt = 0;      // 0 = sin sabotaje del reactor; si no, momento en que se sobrecalienta
    this.reactorStart = 0;
    this.meeting = null;
    this.ejectRes = null;
    this.endRes = null;
    this.onEvent = function () {};
    this.botCount = 0;
  }
  // Ajustes de partida (como en Among Us). vals: valores posibles; el primero de 'def' es el normal.
  Game.SETTINGS = [
    { k: 'speed',        vals: [0.75, 1, 1.25, 1.5],        def: 1,        fmt: 'x' },
    { k: 'crewVision',   vals: [0.5, 0.75, 1, 1.25, 1.5],   def: 1,        fmt: 'x' },
    { k: 'impVision',    vals: [0.75, 1, 1.25, 1.5, 1.75],  def: 1.25,     fmt: 'x' },
    { k: 'freezeCd',     vals: [10, 15, 20, 25, 30, 45, 60], def: 15,      fmt: 's' },
    { k: 'freezeRange',  vals: ['short', 'normal', 'long'], def: 'normal', fmt: 'opt' },
    { k: 'tasks',        vals: [3, 4, 5, 6, 7, 8],          def: 5,        fmt: 'n' },
    { k: 'meetings',     vals: [0, 1, 2, 3],                def: 1,        fmt: 'n' },
    { k: 'discussTime',  vals: [0, 15, 30, 45, 60, 90],     def: 30,       fmt: 's' },
    { k: 'voteTime',     vals: [15, 30, 45, 60, 90, 120, 180], def: 60,     fmt: 's' },   // 05-12: 60 s por defecto (antes 30: se quedaba corto)
    { k: 'confirmEjects', vals: [true, false],              def: true,     fmt: 'yn' },
    { k: 'taskBar',      vals: ['always', 'meetings', 'never'], def: 'always', fmt: 'opt' },
    { k: 'anonVotes',    vals: [false, true],               def: false,    fmt: 'yn' }
  ];
  Game.defaultSettings = function () {
    var s = { total: 8, impostors: 1, botLevel: 'easy', map: 'nave2', bal: 3 };
    Game.SETTINGS.forEach(function (d) { s[d.k] = d.def; });
    return s;
  };
  // Espera para congelar recomendada según los impostores (probado con partidas simuladas: ~50 % cada bando)
  Game.REC_FREEZE = { 1: 15, 2: 45, 3: 45, 4: 45, 5: 45 };
  // Dificultad de los bots
  Game.BOT = {
    easy:   { speed: 0.7,  task: [12, 18], idle: [4, 9], huntDelay: [8, 18], wander: 0.3,  notice: 0.45, witness: 0.6,  ventSee: 0.3, lightsDelay: 6, reactorDelay: 4,   reactorFixers: 2,
              follow: 0.65, suspect: 0,    freeze: 0.8, sab: 0.025, reactorShare: 0.3,  ventEscape: 0.5,  selfReport: 0,    impFollow: 0.3,  memory: 0 },
    normal: { speed: 0.8,  task: [11, 18], idle: [2, 5], huntDelay: [2, 7], wander: 0.15, notice: 0.75, witness: 0.85, ventSee: 0.7, lightsDelay: 4, reactorDelay: 2.5, reactorFixers: 2,
              follow: 0.5,  suspect: 0.2,  freeze: 4,   sab: 0.04,  reactorShare: 0.4,  ventEscape: 0.75, selfReport: 0.1,  impFollow: 0.6,  memory: 20 },
    hard:   { speed: 0.92, task: [9, 14],  idle: [1, 2], huntDelay: [0, 0.5], wander: 0.05, notice: 0.95, witness: 1,    ventSee: 1,   lightsDelay: 2, reactorDelay: 1.5, reactorFixers: 3,
              follow: 0.35, suspect: 0.35, freeze: 10,  sab: 0.06,  reactorShare: 0.3,  ventEscape: 0.95, selfReport: 0.2,  impFollow: 0.85, memory: 30 }
  };
  // Máximo de impostores según jugadores: 5-6 → 1, 7-9 → 2, 10-12 → 3, 13-15 → 4, 16-20 → 5
  Game.maxImps = function (n) { return Math.max(1, Math.min(5, Math.floor((n - 1) / 3))); };
  var G = Game.prototype;

  // ---------- Sala de espera ----------
  G.humans = function () {
    var self = this;
    return this.order.map(function (id) { return self.players[id]; }).filter(function (p) { return p && !p.bot; });
  };
  G.list = function () {
    var self = this;
    return this.order.map(function (id) { return self.players[id]; }).filter(Boolean);
  };
  G.hostPid = function () {
    var h = this.humans().filter(function (p) { return p.connected; });
    return h.length ? h[0].id : null;
  };
  G.colorTaken = function (c, exceptId) {
    for (var id in this.players) if (id !== exceptId && this.players[id].color === c) return true;
    return false;
  };
  G.freeColor = function (exceptId) {
    for (var c = 0; c < COLORS.length; c++) if (!this.colorTaken(c, exceptId)) return c;
    return 0;
  };

  // Devuelve 'ok' | 'full' | 'inGame'
  G.join = function (pid, name, color, level) {
    level = Math.max(1, Math.min(999, parseInt(level, 10) || 1));
    var p = this.players[pid];
    name = String(name || '').trim().slice(0, 12) || ('Jugador' + (this.humans().length + 1));
    if (p) {
      p.connected = true;
      p.discAt = 0;
      p.lobbyGone = 0;
      p.level = level;
      if (this.phase === 'lobby') {
        p.name = name;
        if (typeof color === 'number' && color >= 0 && color < COLORS.length && !this.colorTaken(color, pid)) p.color = color;
      }
      return 'ok';
    }
    if (this.phase !== 'lobby') return 'inGame';
    if (this.humans().length >= CFG.maxHumans) return 'full';
    if (!(typeof color === 'number' && color >= 0 && color < COLORS.length) || this.colorTaken(color, pid)) color = this.freeColor(pid);
    this.players[pid] = { id: pid, name: name, color: color, bot: false, connected: true, discAt: 0, level: level };
    this.order.push(pid);
    return 'ok';
  };

  G.leave = function (pid) {
    var p = this.players[pid];
    if (!p) return;
    if (this.phase === 'lobby') {
      // En la sala de espera le guardamos el sitio 20 s por si su móvil solo ha parpadeado
      p.connected = false;
      p.lobbyGone = Date.now();
    } else {
      p.connected = false;
      p.discAt = this.now;
      p.input = { x: 0, y: 0 };
    }
  };

  // Quita de la sala de espera a quien lleva más de 'ms' desconectado (o a todos los desconectados si ms = 0)
  G.purgeLobby = function (ms) {
    if (this.phase !== 'lobby') return false;
    var self = this, now = Date.now(), gone = false;
    this.order = this.order.filter(function (id) {
      var p = self.players[id];
      if (p && !p.bot && !p.connected && now - (p.lobbyGone || 0) >= ms) { delete self.players[id]; gone = true; return false; }
      return true;
    });
    return gone;
  };

  G.setSettings = function (s) {
    if (!s || this.phase !== 'lobby') return;
    var prevImps = this.settings.impostors;
    // Ajustes guardados de versiones anteriores: su «espera para congelar» era de antes del reequilibrio
    var old = s.hasOwnProperty('total') && (s.bal || 0) < 2;
    // Ajustes guardados antes del 05-12: el tiempo de votación de 30 s era el de entonces por defecto → pasa a 60 s
    if (s.hasOwnProperty('total') && (s.bal || 0) < 3 && s.voteTime === 30) { s = Object.assign({}, s); delete s.voteTime; }
    var n = parseInt(s.total, 10);
    if (n >= CFG.minTotal && n <= CFG.maxTotal) this.settings.total = n;
    var k = parseInt(s.impostors, 10);
    if (k >= 1 && k <= 5) this.settings.impostors = k;
    if (s.botLevel && Game.BOT[s.botLevel]) this.settings.botLevel = s.botLevel;
    if (s.map === 'nave') s.map = 'nave2';   // v44 (29-11): la Nave nueva es la definitiva; la vieja ya no sale en el menú (su código se queda)
    if (s.map && MAP.DEFS[s.map]) this.settings.map = s.map;
    var self = this;
    Game.SETTINGS.forEach(function (d) { if (s.hasOwnProperty(d.k) && d.vals.indexOf(s[d.k]) >= 0) self.settings[d.k] = s[d.k]; });
    this.settings.impostors = Math.min(this.settings.impostors, Game.maxImps(Math.max(this.settings.total, this.humans().length)));
    // Al cambiar el número de impostores, la espera para congelar pasa a la recomendada (se puede retocar después)
    if (old || (this.settings.impostors !== prevImps && !s.hasOwnProperty('freezeCd'))) this.settings.freezeCd = Game.REC_FREEZE[this.settings.impostors] || 15;
    this.settings.bal = 3;
  };

  // ---------- Empezar ----------
  G.start = function () {
    if (this.phase !== 'lobby') return false;
    this.purgeLobby(0);
    this.autoStartAt = 0; this.autoMins = 0;
    var humans = this.humans();
    if (!humans.length) return false;
    var self = this;
    MAP.use(this.settings.map);
    this.playMap = MAP.id;
    this.order = this.order.filter(function (id) { if (self.players[id].bot) { delete self.players[id]; return false; } return true; });
    var total = Math.min(CFG.maxTotal, Math.max(this.settings.total, humans.length));
    var usedNames = humans.map(function (h) { return h.name.toLowerCase(); });
    var names = shuffle(BOT_NAMES.slice()).filter(function (n) { return usedNames.indexOf(n.toLowerCase()) < 0; });
    for (var i = humans.length; i < total; i++) {
      var id = 'bot' + (++this.botCount);
      this.players[id] = { id: id, name: names.shift() || ('Bot' + i), color: this.freeColor(id), bot: true, connected: true };
      this.order.push(id);
    }
    var all = this.list();
    var nImp = Math.min(this.settings.impostors, Game.maxImps(all.length));
    // Sorteo de impostores: las personas tienen el doble de papeletas que los bots (05-12: a la hija le gusta más ser impostor)
    var bag = shuffle(all.slice()), imps = [];
    while (imps.length < nImp && bag.length) {
      var tot = 0; bag.forEach(function (p) { tot += p.bot ? 1 : CFG.humanImpWeight; });
      var r = Math.random() * tot, k = 0;
      for (; k < bag.length - 1; k++) { r -= bag[k].bot ? 1 : CFG.humanImpWeight; if (r < 0) break; }
      imps.push(bag.splice(k, 1)[0].id);
    }
    // Los bots llevan personajes distintos de los de las personas (y entre sí)
    var L = looks();
    if (L && L.LIST.ch && L.LIST.ch.length) {
      var used = {}; all.forEach(function (p) { if (!p.bot && p.look && p.look.ch) used[p.look.ch] = 1; });
      var pool = shuffle(L.LIST.ch.map(function (c) { return c.id; }).filter(function (id) { return !used[id]; }));
      all.forEach(function (p) {
        if (!p.bot) return;
        p.level = p.level || (1 + Math.floor(Math.random() * 30));
        p.look = L.randomFor(p.level); p.look.hat = 'none'; p.look.suit = 'none';
        if (pool.length) p.look.ch = pool.shift();
      });
    }
    var taskIds = MAP.stations.filter(function (s) { return MAP.TASK_TYPES.indexOf(s.type) >= 0; }).map(function (s) { return s.id; });

    all.forEach(function (p) {
      p.role = imps.indexOf(p.id) >= 0 ? 'imp' : 'crew';
      p.alive = true;
      p.ejected = false;
      p.input = { x: 0, y: 0 };
      p.busy = null;
      p.vent = null;
      p.meetingsLeft = self.settings.meetings;
      p.stats = { tasks: 0, freezes: 0 };
      if (p.bot) { p.level = p.level || (1 + Math.floor(Math.random() * 30)); if (looks() && !p.look) p.look = looks().randomFor(p.level); }
      p.freezeAt = 0; p.sabAt = 0;
      p.tasks = self.makeTasks(taskIds, self.settings.tasks);
      p.witness = {};
      p.ai = null;
      p.vote = undefined; p.ready = false;
    });
    this.bodies = [];
    this.lightsOut = false; this.reactorAt = 0; this.shownProg = 0;
    this.meeting = null; this.ejectRes = null; this.endRes = null;
    this.placeAtSpawn();
    this.gameNo++;
    this.resetCooldowns(Math.min(CFG.freezeCdStart, this.settings.freezeCd), CFG.sabCdStart);
    this.startedAt = this.now;
    this.phase = 'intro';
    this.phaseEnd = this.now + CFG.introTime;
    this.onEvent('intro');
    return true;
  };

  // Tareas: sencillas (un sitio) y en varios pasos (empezar en un sitio y terminar en otro de otra sala).
  // Cada tarea: { sid: estación actual, done, steps: [{sid, mg}], step, kind, code }
  Game.CHAINS = [
    { kind: 'data', mgs: ['download', 'upload'] },
    { kind: 'code', mgs: ['codeRead', 'codeEnter'] },
    { kind: 'fuel', mgs: ['fuelGet', 'fuelPour'] }
  ];
  G.makeTasks = function (taskIds, n) {
    var pool = shuffle(taskIds.slice()), out = [], used = {};
    var nChain = n >= 6 ? 2 : (n >= 4 ? Math.random() < 0.5 ? 1 : 2 : 1);
    var chains = shuffle(Game.CHAINS.slice()).slice(0, nChain);
    chains.forEach(function (ch) {
      var a = null, b = null;
      for (var i = 0; i < pool.length && !a; i++) if (!used[pool[i]]) a = pool[i];
      if (!a) return;
      var sa = MAP.station(a);
      var far = pool.filter(function (id) { var sb = MAP.station(id); return !used[id] && id !== a && sb.room !== sa.room && Math.hypot(sb.x - sa.x, sb.y - sa.y) > 450; });
      if (!far.length) far = pool.filter(function (id) { return !used[id] && id !== a && MAP.station(id).room !== sa.room; });
      if (!far.length) return;
      b = far[Math.floor(Math.random() * far.length)];
      used[a] = used[b] = 1;
      var code = ''; for (var k = 0; k < 4; k++) code += Math.floor(Math.random() * 10);
      out.push({ sid: a, done: false, kind: ch.kind, step: 0, steps: [{ sid: a, mg: ch.mgs[0] }, { sid: b, mg: ch.mgs[1] }], code: code });
    });
    pool.forEach(function (id) { if (out.length < n && !used[id]) { used[id] = 1; out.push({ sid: id, done: false }); } });
    return out;
  };
  G.placeAtSpawn = function () {
    var all = this.list();
    all.forEach(function (p, i) {
      var a = (i / all.length) * Math.PI * 2;
      p.x = MAP.spawn.x + Math.cos(a) * MAP.spawn.r;
      p.y = MAP.spawn.y + Math.sin(a) * MAP.spawn.r * 0.6;
      if (MAP.obstacles && MAP.obstacles.length) { var q = MAP.nearestWalkable(p.x, p.y, CFG.radius); p.x = q.x; p.y = q.y; }   // nunca encima de un mueble
      p.input = { x: 0, y: 0 };
      p.busy = null; p.vent = null;
      p.ai = null;
    });
  };
  G.resetCooldowns = function (fz, sab) {
    var self = this, k = 0;
    // Con varios impostores se turnan: cada uno espera media «espera para congelar» más que el anterior,
    // para que no congelen a la vez y la tripulación tenga ocasión de avisar entre medias.
    var stagger = (CFG.impStagger || 0) * this.settings.freezeCd;
    shuffle(this.list().filter(function (p) { return p.role === 'imp' && !self.isGhost(p); })).forEach(function (p) {
      p.freezeAt = self.now + fz + stagger * (k++); p.sabAt = self.now + sab;
    });
    this.list().forEach(function (p) { if (p.role === 'imp' && self.isGhost(p)) { p.freezeAt = self.now + fz; p.sabAt = self.now + sab; } });
    this.meetingAllowedAt = this.now + CFG.meetingCdStart;
  };

  G.backToLobby = function () {
    var self = this;
    this.order = this.order.filter(function (id) {
      var p = self.players[id];
      if (p.bot || !p.connected) { delete self.players[id]; return false; }
      return true;
    });
    this.phase = 'lobby';
    this.bodies = []; this.lightsOut = false; this.reactorAt = 0; this.meeting = null;
    this.onEvent('lobby');
  };

  // ---------- Utilidades ----------
  G.bp = function () { return Game.BOT[this.settings.botLevel] || Game.BOT.easy; };
  G.freezeRange = function () { return { short: 40, normal: 55, long: 75 }[this.settings.freezeRange] || 55; };
  G.isGhost = function (p) { return !p.alive || p.ejected; };
  // Un bot solo maneja a un jugador desconectado si es TRIPULANTE (para que sus tareas no bloqueen la partida).
  // Un impostor desconectado NUNCA lo maneja un bot: se queda quieto hasta que vuelva.
  G.isBotNow = function (p) { return p.bot || (!p.connected && p.role === 'crew' && this.now - p.discAt > CFG.botTakeover); };
  G.visionOf = function (p) {
    if (this.isGhost(p)) return CFG.ghostVision;
    if (p.role === 'imp') return 200 * this.settings.impVision;
    return (this.lightsOut ? CFG.visionDark : CFG.vision) * this.settings.crewVision;
  };
  // ¿p puede ver el punto q? (distancia + sin paredes en medio; los fantasmas ven a través de las paredes)
  G.sees = function (p, q, extra) {
    var r = this.visionOf(p) + (extra || 0);
    if (dist(p, q) > r) return false;
    if (this.isGhost(p)) return true;
    return MAP.clear(p.x, p.y, q.x, q.y);
  };
  G.aliveCrew = function () { return this.list().filter(function (p) { return p.alive && !p.ejected && p.role === 'crew'; }); };
  G.aliveImps = function () { return this.list().filter(function (p) { return p.alive && !p.ejected && p.role === 'imp'; }); };
  G.taskProgress = function () {
    var total = 0, done = 0;
    this.list().forEach(function (p) {
      if (p.role !== 'crew') return;
      var gone = !p.alive || p.ejected;   // los congelados ya no pueden hacer tareas: sus pendientes dejan de contar
      p.tasks.forEach(function (t) {
        var n = t.steps ? t.steps.length : 1, d = t.done ? n : (t.steps ? t.step : 0);
        if (t.done) { total += n; done += n; } else if (!gone) { total += n; done += d; } else { total += d; done += d; }
      });
    });
    return total ? done / total : 0;
  };
  G.crisis = function () { return this.reactorAt > 0; };
  // Barra de tareas según el ajuste: siempre / solo se actualiza en reuniones / nunca (null)
  G.visibleProgress = function () {
    var m = this.settings.taskBar;
    if (m === 'never') return null;
    var v = m === 'meetings' ? (this.shownProg || 0) : this.taskProgress();
    return Math.round(v * 100) / 100;
  };

  // ---------- Bucle ----------
  G.tick = function (dt) {
    this.now += dt;
    var self = this;
    if (this.phase === 'intro') {
      if (this.now >= this.phaseEnd) { this.phase = 'play'; this.onEvent('play'); }
    } else if (this.phase === 'play') {
      this.list().forEach(function (p) {
        if (self.phase !== 'play') return;
        if (self.isBotNow(p)) self.botTick(p, dt);
        else self.moveHuman(p, dt);
      });
      if (this.phase === 'play' && this.reactorAt && this.now >= this.reactorAt) this.finish({ winner: 'imp', reason: 'reactor' });
      if (this.phase === 'play') this.checkWin();
    } else if (this.phase === 'meeting') {
      this.meetingTick();
    } else if (this.phase === 'eject') {
      if (this.now >= this.phaseEnd) {
        if (!this.checkWin()) {
          this.bodies = [];
          this.placeAtSpawn();
          this.resetCooldowns(this.settings.freezeCd * (this.aliveImps().length > 1 ? 1 : CFG.afterMeetingCd), CFG.sabCdStart);
          this.phase = 'play';
          this.onEvent('play');
        }
      }
    }
  };

  G.moveHuman = function (p, dt) {
    if (p.busy || p.vent) return;
    var ix = p.input.x, iy = p.input.y;
    if (!ix && !iy) return;
    var sp = CFG.speed * this.settings.speed * (MAP.speedK || 1);
    var nx = p.x + ix * sp * dt, ny = p.y + iy * sp * dt;
    // si por lo que sea ha quedado encima de un mueble, que pueda salir (sin contar los muebles)
    if (MAP.obstacles && MAP.obstacles.length && MAP.hitsProp(p.x, p.y)) {
      if (MAP.walkable(nx, ny, CFG.radius, true)) { p.x = nx; p.y = ny; }
      return;
    }
    if (MAP.walkable(nx, ny, CFG.radius)) { p.x = nx; p.y = ny; }
    else if (MAP.walkable(nx, p.y, CFG.radius)) { p.x = nx; }
    else if (MAP.walkable(p.x, ny, CFG.radius)) { p.y = ny; }
  };

  G.finish = function (res) {
    res.imps = this.list().filter(function (p) { return p.role === 'imp'; }).map(function (p) { return p.id; });
    res.time = Math.round(this.now - this.startedAt);
    this.endRes = res;
    this.phase = 'end';
    this.meeting = null;
    this.reactorAt = 0; this.lightsOut = false;
    this.onEvent('end');
  };
  G.checkWin = function () {
    if (this.phase === 'end') return true;
    var crew = this.aliveCrew().length, imps = this.aliveImps().length;
    var res = null;
    if (imps === 0) res = { winner: 'crew', reason: 'ejected' };
    else if (this.taskProgress() >= 1) res = { winner: 'crew', reason: 'tasks' };
    else if (imps >= crew) res = { winner: 'imp', reason: 'frozen' };
    if (!res) return false;
    this.finish(res);
    return true;
  };

  // ---------- Acciones de los jugadores ----------
  G.setInput = function (pid, x, y) {
    var p = this.players[pid];
    if (!p || !p.input) return;
    x = +x || 0; y = +y || 0;
    var m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    p.input = { x: x, y: y };
  };

  G.nearStation = function (p) {
    if (p.vent) return null;
    var best = null, bd = CFG.useRange, self = this;
    MAP.stations.forEach(function (s) {
      var d = dist(p, s);
      if (d > bd) return;
      if (!self.stationUsable(p, s)) return;
      best = s; bd = d;
    });
    return best;
  };
  G.stationUsable = function (p, s) {
    var ghost = this.isGhost(p);
    if (s.type === 'emergency') return !ghost && p.meetingsLeft > 0 && this.now >= this.meetingAllowedAt && !this.crisis();
    if (s.type === 'lights') return !ghost && this.lightsOut;
    if (s.type === 'reactor') return !ghost && p.role === 'crew' && this.crisis();
    if (s.type === 'cameras' || s.type === 'admin') return !ghost;
    if (p.role !== 'crew' || ghost) return false;   // congelado: ya no hace tareas
    for (var i = 0; i < p.tasks.length; i++) if (p.tasks[i].sid === s.id && !p.tasks[i].done) return true;
    return false;
  };

  G.use = function (pid) {
    var p = this.players[pid];
    if (!p || this.phase !== 'play' || p.busy) return;
    var s = this.nearStation(p);
    if (!s) return;
    if (s.type === 'emergency') { p.meetingsLeft--; this.startMeeting('button', p.id, null); return; }
    p.busy = s.id;
    p.input = { x: 0, y: 0 };
    this.onFloorStation(p, s);
  };
  // Máquina pegada al suelo (escáner de la Enfermería): el que la usa se sube al centro, como en Among Us
  G.onFloorStation = function (p, s) {
    if (!s || !s.floor) return;
    p.x = s.x; p.y = s.y - 17 * (MAP.charScale || 1) + 2;
  };
  G.scanning = function (p) { var s = p.busy && MAP.station(p.busy); return s && s.floor ? 1 : 0; };
  G.taskDone = function (pid, sid) {
    var p = this.players[pid];
    if (!p || p.busy !== sid) return;
    p.busy = null;
    var s = MAP.station(sid);
    if (!s) return;
    if (s.type === 'lights') { if (this.lightsOut) { this.lightsOut = false; this.onEvent('lightsOn'); } return; }
    if (s.type === 'reactor') { if (this.reactorAt) { this.reactorAt = 0; this.onEvent('reactorOff'); } return; }
    if (s.type === 'cameras' || s.type === 'admin') return;
    for (var i = 0; i < p.tasks.length; i++) {
      var tk = p.tasks[i];
      if (tk.sid !== sid || tk.done) continue;
      if (tk.steps && tk.step < tk.steps.length - 1) { tk.step++; tk.sid = tk.steps[tk.step].sid; }
      else { tk.done = true; p.stats.tasks++; }
      break;
    }
    this.onEvent('task');
  };
  G.taskCancel = function (pid) {
    var p = this.players[pid];
    if (p) p.busy = null;
  };

  G.freezeTarget = function (p) {
    if (p.role !== 'imp' || this.isGhost(p) || p.vent || this.now < p.freezeAt) return null;
    var best = null, bd = this.freezeRange();
    this.list().forEach(function (o) {
      if (o.role === 'imp' || !o.alive || o.ejected) return;
      var d = dist(p, o);
      if (d <= bd && MAP.clear(p.x, p.y, o.x, o.y)) { best = o; bd = d; }
    });
    return best;
  };
  G.freeze = function (pid) {
    var p = this.players[pid];
    if (!p || this.phase !== 'play') return;
    var v = this.freezeTarget(p);
    if (!v) return;
    v.alive = false;
    v.busy = null;
    v.input = { x: 0, y: 0 };
    v.ai = null;
    var where = {};
    this.list().forEach(function (o) { if (o.alive && !o.ejected) where[o.id] = MAP.roomAt(o.x, o.y); });
    this.bodies.push({ id: v.id, x: v.x, y: v.y, t: this.now, room: MAP.roomAt(v.x, v.y), where: where });
    p.freezeAt = this.now + this.settings.freezeCd;
    p.stats.freezes++;
    var self = this;
    this.list().forEach(function (o) {
      if (o === p || o === v || self.isGhost(o)) return;
      if (self.sees(o, v) && self.sees(o, p) && (!self.isBotNow(o) || Math.random() < self.bp().witness)) {
        o.witness[p.id] = { t: 'frz', v: v.id };
        // los bots difíciles avisan enseguida si lo han visto
        if (self.isBotNow(o) && self.settings.botLevel === 'hard' && o.ai) { self.botGo(o, v.x, v.y, 'report'); }
      }
    });
    this.onEvent('freeze');
    this.checkWin();
  };
  G.bodyNear = function (p, range) {
    if (this.isGhost(p) || p.vent) return null;
    for (var i = 0; i < this.bodies.length; i++) {
      var b = this.bodies[i];
      if (dist(p, b) <= range && MAP.clear(p.x, p.y, b.x, b.y)) return b;
    }
    return null;
  };
  G.report = function (pid) {
    var p = this.players[pid];
    if (!p || this.phase !== 'play') return;
    var b = this.bodyNear(p, CFG.reportRange);
    if (b) this.startMeeting('report', p.id, b.id);
  };

  // Sabotajes: 'lights' (apagón) o 'reactor' (cuenta atrás)
  G.canSabotage = function (p, kind) {
    if (p.role !== 'imp' || this.isGhost(p) || this.now < p.sabAt || this.lightsOut || this.reactorAt) return false;
    return kind === 'lights' || kind === 'reactor';
  };
  G.sabotage = function (pid, kind) {
    var p = this.players[pid];
    kind = kind || 'lights';
    if (!p || this.phase !== 'play' || !this.canSabotage(p, kind)) return;
    if (kind === 'lights') { this.lightsOut = true; this.lightsAt = this.now; this.onEvent('lightsOut'); }
    else { this.reactorStart = this.now; this.reactorAt = this.now + CFG.reactorTime; this.onEvent('reactorOn'); }
    var self = this;
    this.list().forEach(function (o) { if (o.role === 'imp') o.sabAt = self.now + CFG.sabCd; });
  };

  // Rejillas de ventilación (solo impostor vivo)
  G.ventNear = function (p) {
    if (p.role !== 'imp' || this.isGhost(p) || p.busy) return null;
    var best = null, bd = CFG.ventRange;
    MAP.vents.forEach(function (v) { var d = dist(p, v); if (d <= bd) { best = v; bd = d; } });
    return best;
  };
  G.vent = function (pid) {
    var p = this.players[pid];
    if (!p || this.phase !== 'play') return;
    if (p.vent) { p.vent = null; this.ventSeen(p); this.onEvent('vent'); return; }   // salir
    var v = this.ventNear(p);
    if (!v) return;
    p.vent = v.id; p.x = v.x; p.y = v.y; p.input = { x: 0, y: 0 };
    this.ventSeen(p);
    this.onEvent('vent');
  };
  // Los bots que ven a alguien entrar o salir de una rejilla sospechan de él
  G.ventSeen = function (p) {
    var self = this;
    this.list().forEach(function (o) {
      if (o === p || o.role === 'imp' || self.isGhost(o) || !self.isBotNow(o)) return;
      if (self.sees(o, p) && Math.random() < self.bp().ventSee && !o.witness[p.id]) o.witness[p.id] = { t: 'vent' };
    });
  };
  G.ventNext = function (pid) {
    var p = this.players[pid];
    if (!p || !p.vent) return;
    var cur = MAP.vent(p.vent);
    var net = MAP.vents.filter(function (v) { return v.net === cur.net; });
    var nx = net[(net.indexOf(cur) + 1) % net.length];
    p.vent = nx.id; p.x = nx.x; p.y = nx.y;
  };

  // ---------- Reuniones y votos ----------
  G.startMeeting = function (reason, callerId, victimId) {
    var self = this;
    this.list().forEach(function (p) { p.busy = null; p.vent = null; p.input = { x: 0, y: 0 }; p.vote = undefined; p.ready = false; p.ai = null; p.talkVote = null; });
    this.lightsOut = false;
    this.reactorAt = 0;
    this.shownProg = this.taskProgress();
    // los bots (normal y difícil) sospechan de quien vieron cerca del congelado poco antes
    this.list().forEach(function (o) {
      o.suspects = {};
      if (!o.pairs) return;
      // de todos los congelados desde la última reunión: ¿con quién se les vio por última vez?
      self.bodies.forEach(function (b) {
        var best = null, bt = -Infinity;
        for (var key in o.pairs) {
          var parts = key.split('|');
          if (parts[0] !== b.id || parts[1] === o.id || parts[1] === b.id) continue;
          // solo cuenta si estaban juntos justo antes de que lo congelaran
          var pt = o.pairs[key];
          if (self.now - pt <= self.bp().memory && pt <= b.t + 1 && b.t - pt < 3 && pt > bt) { bt = pt; best = parts[1]; }
        }
        if (best) o.suspects[best] = b.id;   // guardamos junto a quién lo vieron
      });
    });
    var livingHumans = this.list().filter(function (p) { return !self.isGhost(p) && !self.isBotNow(p); }).length;
    this.meeting = {
      reason: reason, caller: callerId, victim: victimId, sub: 'discuss', startedAt: this.now,
      end: this.now + CFG.splashTime + (livingHumans ? this.settings.discussTime : Math.min(4, this.settings.discussTime))
    };
    this.makeTalk();
    this.phase = 'meeting';
    this.onEvent('meeting');
  };

  // ---------- Lo que dicen los bots en la reunión ----------
  // Cada bot vivo dice una frase (una tras otra). Los tripulantes cuentan lo que saben;
  // los impostores mienten sobre dónde estaban y acusan a otros. Se muestra en la tele y en los móviles.
  G.makeTalk = function () {
    var self = this, m = this.meeting, B = this.bp(), lvl = this.settings.botLevel;
    var talk = [], claims = {};
    var last = this.bodies.length ? this.bodies[this.bodies.length - 1] : null;
    var victimBody = m.victim ? this.bodies.filter(function (b) { return b.id === m.victim; })[0] : null;
    var ref = victimBody || last;                 // el congelado del que se habla
    var rooms = MAP.rooms.map(function (r) { return r.id; });
    var living = this.list().filter(function (o) { return !self.isGhost(o); });
    function alive(id) { var o = self.players[id]; return o && !self.isGhost(o); }
    function roomOf(o) { return ref && ref.where && ref.where.hasOwnProperty(o.id) ? ref.where[o.id] : MAP.roomAt(o.x, o.y); }
    function say(o, k, a) { talk.push([o.id, k, a || {}]); }
    // alguien que estaba con o (en la misma sala) cuando congelaron
    function buddy(o) {
      if (!ref || !ref.where) return null;
      var r = ref.where[o.id];
      if (!r) return null;
      var c = Object.keys(ref.where).filter(function (id) { return id !== o.id && id !== ref.id && ref.where[id] === r && alive(id); });
      return c.length ? pick(c) : null;
    }
    var bots = shuffle(living.filter(function (o) { return self.isBotNow(o); }));
    // quien convocó la reunión habla primero
    bots.sort(function (a, b) { return (b.id === m.caller) - (a.id === m.caller); });
    var accused = {};   // a quién han acusado de verdad (para que el impostor se defienda)
    bots.forEach(function (o) {
      if (o.role === 'crew') {
        var w = null;
        for (var id in o.witness) if (alive(id)) { w = id; break; }
        if (w) accused[w] = o.id;
      }
    });
    bots.forEach(function (o) {
      var isCaller = o.id === m.caller;
      if (o.role === 'imp') {
        if (isCaller && m.reason === 'report' && victimBody) { say(o, 'found', { v: m.victim, r: victimBody.room }); return; }
        var crew = living.filter(function (x) { return x.role !== 'imp' && x !== o; });
        if (accused[o.id] && lvl !== 'easy' && alive(accused[o.id])) { say(o, 'liar', { x: accused[o.id] }); o.talkVote = accused[o.id]; return; }
        if (lvl === 'easy' && Math.random() < 0.4) { say(o, 'nervous'); return; }
        var accuseP = lvl === 'hard' ? 0.5 : lvl === 'normal' ? 0.35 : 0.15;
        if (crew.length && Math.random() < accuseP) {
          var x = pick(crew).id; say(o, 'sus', { x: x }); o.talkVote = x; return;
        }
        // coartada falsa: una sala en la que no estaba
        var real = roomOf(o), fake = pick(rooms.filter(function (r) { return r !== real; })) || real;
        say(o, 'alone' + Math.floor(Math.random() * 2), { r: fake });
        return;
      }
      // Tripulante
      var wit = null;
      for (var wid in o.witness) if (alive(wid)) { wit = wid; break; }
      if (wit) {
        var info = o.witness[wit] || {};
        if (info.t === 'vent') say(o, 'sawVent', { x: wit });
        else say(o, info.v ? 'sawFreeze' : 'sawFreeze2', { x: wit, v: info.v });
        claims[wit] = (claims[wit] || 0) + 1;
        return;
      }
      if (isCaller && m.reason === 'report' && victimBody) { say(o, 'found', { v: m.victim, r: victimBody.room }); return; }
      var sus = null;
      for (var sid in (o.suspects || {})) if (alive(sid)) { sus = sid; break; }
      if (sus) { say(o, 'wasWith', { x: sus, v: o.suspects[sus] }); claims[sus] = (claims[sus] || 0) + 0.5; return; }
      if (isCaller && m.reason !== 'report') { say(o, 'button'); return; }
      if (lvl === 'easy' && Math.random() < 0.35) { say(o, 'nothing' + Math.floor(Math.random() * 2)); return; }
      var r = roomOf(o), bud = buddy(o);
      if (bud) say(o, 'withMe', { r: r, x: bud });
      else say(o, 'alone' + Math.floor(Math.random() * 2), { r: r });
    });
    var gap = talk.length > 6 ? 1.1 : 1.5;
    m.talk = talk.map(function (x, i) { return [CFG.splashTime + 0.6 + i * gap].concat(x); });
    m.claims = claims;
  };
  G.talkNow = function () {
    var m = this.meeting;
    if (!m || !m.talk) return [];
    var since = this.now - m.startedAt;
    return m.talk.filter(function (x) { return x[0] <= since || m.sub === 'vote'; }).map(function (x) { return x.slice(1); });
  };
  G.voters = function () {
    var self = this;
    return this.list().filter(function (p) { return !self.isGhost(p); });
  };
  G.ready = function (pid) {
    var p = this.players[pid];
    if (p && this.phase === 'meeting' && this.meeting.sub === 'discuss' && !this.isGhost(p)) p.ready = true;
  };
  G.vote = function (pid, target) {
    var p = this.players[pid];
    var m = this.meeting;
    if (!p || this.phase !== 'meeting' || m.sub !== 'vote' || this.isGhost(p) || p.vote !== undefined) return;
    if (target !== 'skip') {
      var t = this.players[target];
      if (!t || this.isGhost(t)) return;
    }
    p.vote = target;
    this.onEvent('vote');
  };
  G.meetingTick = function () {
    var m = this.meeting, self = this;
    var voters = this.voters();
    var humansAlive = voters.filter(function (p) { return !self.isBotNow(p); });
    if (m.sub === 'discuss') {
      var allReady = humansAlive.length > 0 && humansAlive.every(function (p) { return p.ready; });
      if (this.now >= m.end || (allReady && this.now - m.startedAt > CFG.splashTime)) {
        m.sub = 'vote';
        m.voteStart = this.now;
        var vt = this.settings.voteTime;
        m.end = this.now + vt;
        // 05-12: los bots votan antes (entre el 10 % y el 40 % del tiempo, como mucho a los 25 s): con 60 s parecía que no votaban
        voters.forEach(function (p) { if (self.isBotNow(p)) p.voteAt = self.now + rnd(Math.min(vt * 0.1, 4), Math.min(vt * 0.4, 25)); });
        this.onEvent('voteStart');
      }
      return;
    }
    var humansDone = humansAlive.every(function (p) { return p.vote !== undefined; });
    voters.forEach(function (p) {
      if (!self.isBotNow(p) || p.vote !== undefined) return;
      if (humansDone && p.voteAt > self.now + 2.5) p.voteAt = self.now + rnd(0.5, 2.5);
      if (self.now >= p.voteAt) self.vote(p.id, self.botVote(p));
    });
    var allVoted = voters.every(function (p) { return p.vote !== undefined; });
    if (allVoted || this.now >= m.end) this.tally();
  };
  G.tally = function () {
    var counts = {}, skip = 0;
    this.voters().forEach(function (p) {
      if (p.vote === undefined) return;
      if (p.vote === 'skip') skip++; else counts[p.vote] = (counts[p.vote] || 0) + 1;
    });
    var best = null, bestN = 0, tie = false;
    for (var id in counts) {
      if (counts[id] > bestN) { best = id; bestN = counts[id]; tie = false; }
      else if (counts[id] === bestN) tie = true;
    }
    var res = { counts: counts, skip: skip, ejected: null, tie: false, skipped: false };
    if (!best || skip >= bestN) res.skipped = true;
    else if (tie) res.tie = true;
    else {
      res.ejected = best;
      var e = this.players[best];
      e.ejected = true;
      res.wasImp = e.role === 'imp';
    }
    res.impsLeft = this.aliveImps().length;
    res.confirm = this.settings.confirmEjects;
    res.anon = this.settings.anonVotes;
    if (!res.confirm) { delete res.wasImp; res.impsLeft = null; }
    res.ids = this.voters().map(function (p) { return p.id; });   // quiénes votaban (para la cuadrícula de resultados)
    res.votes = {};
    this.voters().forEach(function (p, i) { res.votes[res.anon ? ('a' + i) : p.id] = p.vote === undefined ? null : p.vote; });
    this.ejectRes = res;
    this.meeting = null;
    this.list().forEach(function (o) { o.pairs = {}; });
    this.phase = 'eject';
    this.phaseEnd = this.now + CFG.ejectTime;
    this.onEvent('eject');
  };

  G.botVote = function (p) {
    var self = this, B = this.bp();
    var candidates = this.voters().filter(function (o) { return o !== p; });
    // votos de las personas hasta ahora (así cuenta lo que habláis en voz alta)
    function topVote(filter) {
      var hv = {};
      self.voters().forEach(function (o) {
        if (o.vote && o.vote !== 'skip' && o.vote !== p.id && filter(o)) hv[o.vote] = (hv[o.vote] || 0) + 1;
      });
      var top = null, n = 0;
      for (var k in hv) if (hv[k] > n) { top = k; n = hv[k]; }
      return top;
    }
    // Cuánto arrastra un voto: 1 voto → 0,7; 2 → 0,85; 3 o más → 1 (05-12 tarde: con 0,45 la hija veía que los bots votaban poco) (varias personas de acuerdo pesan como una conversación)
    function weight(id, filter) {
      var n = 0; self.voters().forEach(function (o) { if (o.vote === id && o !== p && filter(o)) n++; });
      return n >= 3 ? 1 : n === 2 ? 0.85 : 0.7;
    }
    var claims = (this.meeting && this.meeting.claims) || {};
    if (p.role === 'imp') {
      var crew = candidates.filter(function (o) { return o.role !== 'imp'; });
      if (p.talkVote && self.players[p.talkVote] && !self.isGhost(self.players[p.talkVote]) && Math.random() < 0.8) return p.talkVote;
      var pile = topVote(function () { return true; });
      // 05-12: un solo voto no arrastra igual que varios (antes, jugando solo, los bots copiaban tu voto casi siempre)
      if (pile && self.players[pile].role !== 'imp' && Math.random() < B.impFollow * weight(pile, function () { return true; })) return pile;
      if (this.settings.botLevel !== 'easy' && crew.length && Math.random() < 0.4) return pick(crew).id;
      return Math.random() < 0.6 || !crew.length ? 'skip' : pick(crew).id;
    }
    for (var id in p.witness) {
      var w = this.players[id];
      if (w && !this.isGhost(w) && Math.random() < 0.95) return id;
    }
    // si otro tripulante ha dicho «¡lo he visto!», le hacen caso
    var claimed = Object.keys(claims).filter(function (id) { var o = self.players[id]; return o && !self.isGhost(o) && id !== p.id; });
    if (claimed.length && Math.random() < B.follow + 0.25) return claimed.sort(function (a, b) { return claims[b] - claims[a]; })[0];
    var human = function (o) { return !self.isBotNow(o); };
    var hTop = topVote(human);
    if (hTop && Math.random() < B.follow * weight(hTop, human)) return hTop;
    var sus = Object.keys(p.suspects || {}).filter(function (id) { var o = self.players[id]; return o && !self.isGhost(o); });
    if (sus.length && Math.random() < B.suspect) return pick(sus);
    // sin pistas: casi siempre saltan (los difíciles casi nunca votan al azar)
    var rand = { easy: 0.4, normal: 0.25, hard: 0.1 }[this.settings.botLevel] || 0.4;
    return Math.random() > rand || !candidates.length ? 'skip' : pick(candidates).id;
  };

  // ---------- Bots (fácil, normal, difícil) ----------
  G.nearestNodeTo = function (x, y) {
    var room = MAP.roomAt(x, y);
    if (room && MAP.nodes[room] && MAP.clear(x, y, MAP.nodes[room][0], MAP.nodes[room][1])) return room;
    var best = null, bd = Infinity;
    for (var n in MAP.nodes) {
      var d = Math.hypot(MAP.nodes[n][0] - x, MAP.nodes[n][1] - y);
      if (d < bd && MAP.clear(x, y, MAP.nodes[n][0], MAP.nodes[n][1])) { bd = d; best = n; }
    }
    return best || room || Object.keys(MAP.nodes)[0];
  };
  // Prepara un camino hasta el punto (x,y). then: qué hacer al llegar; sid: estación objetivo
  // Tramo corto en línea recta; con muebles que chocan, esquivándolos
  G.pathTo = function (p, x, y) {
    if (MAP.obstacles && MAP.obstacles.length) { var fp = MAP.findPath(p.x, p.y, x, y); if (fp) return fp; }
    return [{ x: x, y: y }];
  };
  G.botGo = function (p, x, y, then, sid) {
    if (MAP.obstacles && MAP.obstacles.length) {   // mapas con muebles que chocan: camino que los esquiva
      var fp = MAP.findPath(p.x, p.y, x, y);
      p.ai.path = fp || null; p.ai.then = fp ? then : null; p.ai.sid = fp ? (sid || null) : null;
      if (!fp) p.ai.wait = this.now + 0.5;
      return;
    }
    var from = this.nearestNodeTo(p.x, p.y);
    var to = this.nearestNodeTo(x, y);
    var pts = MAP.path(from, to).map(function (n) { return { x: MAP.nodes[n][0], y: MAP.nodes[n][1] }; });
    pts.push({ x: x, y: y });
    p.ai.path = pts;
    p.ai.then = then;
    p.ai.sid = sid || null;
  };
  G.botTick = function (p, dt) {
    if (!p.ai) p.ai = { path: null, wait: this.now + rnd(0.5, 2), then: null };
    var ai = p.ai, self = this;
    var ghost = this.isGhost(p);

    if (p.busy) {
      if (this.now >= ai.busyUntil) this.taskDone(p.id, p.busy);
      return;
    }
    // Dentro de una rejilla: esperar, saltar a otra y salir
    if (p.vent) {
      if (this.now >= ai.ventUntil) {
        if (Math.random() < 0.7) { var hops = 1 + Math.floor(Math.random() * 2); while (hops--) this.ventNext(p.id); }
        this.vent(p.id);
        ai.path = null; ai.wait = this.now + rnd(0.5, 1.5);
      }
      return;
    }

    var B = this.bp();
    // Ver cuerpos congelados (fácil: no siempre se dan cuenta) y recordar a quién se ha visto
    if (!ghost && ai.then !== 'report' && this.now >= (ai.nextLook || 0)) {
      ai.nextLook = this.now + 1;
      if (B.memory && p.role === 'crew') {
        // recuerda quién estaba junto a quién (para sospechar de quien estuvo con el congelado)
        p.pairs = p.pairs || {};
        var vis = this.list().filter(function (o) { return o !== p && !self.isGhost(o) && !o.vent && self.sees(p, o); });
        vis.push(p);
        for (var a = 0; a < vis.length; a++) for (var c = a + 1; c < vis.length; c++) {
          if (dist(vis[a], vis[c]) < 110) { p.pairs[vis[a].id + '|' + vis[c].id] = self.now; p.pairs[vis[c].id + '|' + vis[a].id] = self.now; }
        }
      }
      for (var i = 0; i < this.bodies.length; i++) {
        var b = this.bodies[i];
        if (this.sees(p, b) && Math.random() < (p.role === 'imp' ? 0.03 : B.notice)) {
          this.botGo(p, b.x, b.y, 'report');
          break;
        }
      }
    }

    // Impostor
    if (p.role === 'imp' && !ghost) {
      if (this.canSabotage(p, 'lights') && Math.random() < dt * B.sab) this.sabotage(p.id, Math.random() < B.reactorShare ? 'reactor' : 'lights');
      var tgt = this.freezeTarget(p);
      if (tgt && this.aloneWith(p, tgt) && Math.random() < dt * B.freeze) {
        var victimPos = { x: tgt.x, y: tgt.y };
        this.freeze(p.id);
        ai.hunt = null;
        // a veces huye por una rejilla
        var near = null, nd = 260;
        MAP.vents.forEach(function (v) { var d = dist(p, v); if (d < nd && MAP.clear(p.x, p.y, v.x, v.y)) { nd = d; near = v; } });
        if (Math.random() < B.selfReport) { ai.path = this.pathTo(p, victimPos.x + 20, victimPos.y); ai.then = 'report'; ai.wait = 0; }
        else if (near && Math.random() < B.ventEscape) { ai.path = this.pathTo(p, near.x, near.y); ai.then = 'vent'; ai.sid = null; }
        else { ai.path = null; ai.wait = this.now + rnd(0.5, 1.5); }
        return;
      }
      if (this.now >= p.freezeAt && ai.huntAt === undefined) ai.huntAt = this.now + rnd(B.huntDelay[0], B.huntDelay[1]);
      if (this.now < p.freezeAt) ai.huntAt = undefined;
      if (this.now >= p.freezeAt && this.now >= ai.huntAt && !ai.hunt && ai.then !== 'report' && ai.then !== 'vent') {
        var crew = this.aliveCrew();
        if (crew.length) {
          var target = pick(crew);
          if (this.settings.botLevel !== 'easy') {
            // el más aislado (con menos gente cerca)
            var best = null, bn = Infinity;
            crew.forEach(function (c) { var n = crew.filter(function (o) { return o !== c && dist(o, c) < 250; }).length + Math.random(); if (n < bn) { bn = n; best = c; } });
            if (best && (this.settings.botLevel === 'hard' || Math.random() < 0.5)) target = best;
          }
          ai.hunt = { id: target.id, until: this.now + 20, replan: 0 };
        }
      }
      if (ai.hunt && ai.then !== 'vent') {
        var h = this.players[ai.hunt.id];
        if (!h || !h.alive || h.ejected || this.now > ai.hunt.until) ai.hunt = null;
        else if (this.now >= ai.hunt.replan) {
          ai.hunt.replan = this.now + 2.5;
          this.botGo(p, h.x, h.y, 'hunt');
          ai.wait = 0;
        }
      }
    }

    // Arreglar sabotajes (fácil: tardan un poco)
    if (!ghost && p.role === 'crew' && ai.then !== 'fix' && ai.then !== 'report') {
      var fixSid = null;
      if (this.reactorAt && this.now - this.reactorStart > B.reactorDelay && this.fixers('rx', B.reactorFixers).indexOf(p) >= 0) fixSid = 'rx';
      else if (this.lightsOut && this.now - this.lightsAt > B.lightsDelay && this.fixers('lt', 1).indexOf(p) >= 0) fixSid = 'lt';
      if (fixSid) {
        var fs = MAP.station(fixSid);
        this.botGo(p, fs.x, fs.y, 'fix', fixSid);
        ai.wait = 0;
      }
    }

    if (!ai.path && this.now < ai.wait) return;

    if (ai.path && ai.path.length) {
      var target = ai.path[0];
      var step = CFG.speed * this.settings.speed * (MAP.speedK || 1) * this.bp().speed * dt;
      var d = Math.hypot(target.x - p.x, target.y - p.y);
      var ox = p.x, oy = p.y;
      if (d <= step) { p.x = target.x; p.y = target.y; ai.path.shift(); }
      else { p.x += (target.x - p.x) / d * step; p.y += (target.y - p.y) / d * step; }
      // mapas con muebles: si este paso le metería en un mueble (y antes no lo estaba), se para y vuelve a pensar
      if (!ghost && MAP.obstacles && MAP.obstacles.length && MAP.hitsProp(p.x, p.y) && !MAP.hitsProp(ox, oy)) {
        p.x = ox; p.y = oy; ai.path = null; ai.then = null; ai.wait = this.now + 0.3; return;
      }
      if (ai.path.length) return;
      ai.path = null;
      this.botArrive(p);
      return;
    }
    this.botChoose(p);
  };
  // Los n tripulantes bot vivos más cercanos a una estación
  G.fixers = function (sid, n) {
    var self = this, s = MAP.station(sid);
    return this.list().filter(function (o) { return o.role === 'crew' && !self.isGhost(o) && self.isBotNow(o); })
      .sort(function (a, b) { return dist(a, s) - dist(b, s); }).slice(0, n);
  };
  G.aloneWith = function (imp, target) {
    var self = this;
    return !this.list().some(function (o) {
      if (o === imp || o === target || self.isGhost(o) || o.role === 'imp') return false;
      return self.sees(o, imp) || self.sees(o, target);
    });
  };
  G.botArrive = function (p) {
    var ai = p.ai, then = ai.then, sid = ai.sid;
    ai.then = null; ai.sid = null;
    if (then === 'report') {
      if (this.bodyNear(p, CFG.reportRange)) { this.report(p.id); return; }
    } else if (then === 'task' || then === 'fix') {
      var s = MAP.station(sid);
      if (s && dist(p, s) <= CFG.useRange && this.stationUsable(p, s)) {
        p.busy = s.id;
        this.onFloorStation(p, s);
        ai.busyUntil = this.now + (then === 'fix' ? rnd(2, 3.5) : rnd(this.bp().task[0], this.bp().task[1]));
        return;
      }
    } else if (then === 'vent') {
      if (this.ventNear(p)) { this.vent(p.id); ai.ventUntil = this.now + rnd(1.5, 3.5); return; }
    } else if (then === 'fake') {
      ai.wait = this.now + rnd(3, 6);
      return;
    } else if (then === 'hunt') {
      ai.wait = this.now + 0.3;
      return;
    }
    ai.wait = this.now + rnd(this.bp().idle[0], this.bp().idle[1]);
  };
  G.botChoose = function (p) {
    if (p.role === 'crew' && !this.isGhost(p)) {
      var todo = p.tasks.filter(function (t) { return !t.done; });
      if (todo.length && Math.random() < 1 - this.bp().wander) {
        todo.sort(function (a, b) { return dist(p, MAP.station(a.sid)) - dist(p, MAP.station(b.sid)); });
        var s = MAP.station(todo[0].sid);
        this.botGo(p, s.x, s.y, 'task', s.id);
        return;
      }
    }
    if (p.role === 'imp' && Math.random() < 0.6) {
      var fs = pick(MAP.stations.filter(function (s) { return MAP.TASK_TYPES.indexOf(s.type) >= 0; }));
      this.botGo(p, fs.x + rnd(-10, 10), fs.y + rnd(-10, 10), 'fake');
      return;
    }
    var r = pick(MAP.rooms), wx, wy, tries = 0;
    do { wx = r.x + rnd(30, r.w - 30); wy = r.y + rnd(30, r.h - 30); } while ((!MAP.walkable(wx, wy, 12) || MAP.roomAt(wx, wy) !== r.id) && ++tries < 20);   // salas con forma: el punto tiene que caer en la sala
    if (tries >= 20) { wx = MAP.nodes[r.id][0]; wy = MAP.nodes[r.id][1]; }
    this.botGo(p, wx, wy, 'wander');
  };

  // ---------- Lo que ve cada móvil ----------
  G.roster = function () {
    var out = {};
    this.list().forEach(function (p) { out[p.id] = { n: p.name, c: p.color, b: p.bot ? 1 : 0, l: p.level || 1, k: p.look || null }; });
    return out;
  };
  G.snapshot = function (pid) {
    var p = this.players[pid];
    var self = this;
    var s = { t: 's', ph: this.phase, lang: root.I18N ? root.I18N.lang : 'es', map: this.phase === 'lobby' ? this.settings.map : (this.playMap || MAP.id) };
    if (this.phase === 'lobby') { s.autoMins = this.autoMins || 0; s.autoLeft = this.autoStartAt ? Math.max(0, Math.ceil((this.autoStartAt - Date.now()) / 1000)) : 0; }
    s.host = this.hostPid();
    if (this.phase === 'lobby' || !p || !p.role) {
      s.ph = this.phase === 'lobby' ? 'lobby' : 'spectator';
      s.players = this.humans().map(function (h) { return { id: h.id, n: h.name, c: h.color, on: h.connected, l: h.level || 1, k: h.look || null }; });
      s.settings = this.settings;
      s.me = p ? { id: p.id, n: p.name, c: p.color, k: p.look || null } : null;
      return s;
    }
    s.me = {
      id: p.id, n: p.name, c: p.color, k: p.look || null, role: p.role, ghost: this.isGhost(p), ejected: !!p.ejected,
      tasks: p.tasks.map(function (t) {
        if (!t.steps) return [t.sid, t.done ? 1 : 0];
        return [t.sid, t.done ? 1 : 0, t.steps[t.step].mg, t.step, t.steps.length, t.kind, t.code, t.steps[t.steps.length - 1].sid];
      })
    };
    if (p.role === 'imp') s.me.partners = this.list().filter(function (o) { return o.role === 'imp' && o !== p; }).map(function (o) { return o.name; });
    if (this.phase === 'intro') {
      s.left = Math.ceil(this.phaseEnd - this.now);
      s.nImp = this.list().filter(function (o) { return o.role === 'imp'; }).length;
      // en fila: el tripulante ve a todos; el impostor, solo a los impostores
      s.lineup = this.list().filter(function (o) { return p.role === 'crew' || o.role === 'imp'; }).map(function (o) { return [o.color, o.name, o === p ? 1 : 0, o.look || null]; });
      return s;
    }

    if (this.phase === 'play') {
      var vr = this.visionOf(p);
      var ghost = this.isGhost(p);
      s.me.x = Math.round(p.x); s.me.y = Math.round(p.y);
      s.me.busy = p.busy;
      s.me.scan = this.scanning(p);
      s.me.vent = p.vent;
      s.vr = vr;
      s.dark = this.lightsOut ? 1 : 0;
      s.reactor = this.reactorAt ? Math.max(0, Math.ceil(this.reactorAt - this.now)) : 0;
      s.prog = this.visibleProgress();
      s.ps = [];
      this.list().forEach(function (o) {
        if (o === p || o.vent) return;
        var og = self.isGhost(o);
        if (og && (!ghost || o.ejected)) return;
        if (!og && !o.alive) return;
        if (!self.sees(p, o, 25)) return;
        s.ps.push([Math.round(o.x), Math.round(o.y), o.color, o.name, og ? 1 : 0, (p.role === 'imp' && o.role === 'imp') ? 1 : 0, o.look || null, self.scanning(o)]);
      });
      s.bd = [];
      this.bodies.forEach(function (b) { if (self.sees(p, b, 25)) s.bd.push([Math.round(b.x), Math.round(b.y), self.players[b.id].color, self.players[b.id].look || null]); });
      // cámaras y mapa de administración (solo mientras se usan)
      if (p.busy === 'cam') {
        s.cams = MAP.cameras.map(function (c) {
          var list = [];
          self.list().forEach(function (o) {
            if (o.vent || self.isGhost(o) || dist(o, c) > CFG.camRange || !MAP.clear(c.x, c.y, o.x, o.y)) return;
            list.push([Math.round(o.x), Math.round(o.y), o.color, o.look || null, o.name]);
          });
          var bodies = self.bodies.filter(function (b) { return dist(b, c) <= CFG.camRange && MAP.clear(c.x, c.y, b.x, b.y); })
            .map(function (b) { return [Math.round(b.x), Math.round(b.y), self.players[b.id].color, self.players[b.id].look || null]; });
          return { p: list, b: bodies };
        });
      }
      if (p.busy === 'adm') {
        var counts = {};
        this.list().forEach(function (o) {
          if (o.vent || self.isGhost(o)) return;
          var r = MAP.roomAt(o.x, o.y); if (r) counts[r] = (counts[r] || 0) + 1;
        });
        this.bodies.forEach(function (b) { var r = MAP.roomAt(b.x, b.y); if (r) counts[r] = (counts[r] || 0) + 1; });
        s.admin = counts;
      }
      var st = this.nearStation(p);
      var ft = this.freezeTarget(p);
      var vn = this.ventNear(p);
      s.b = {
        use: st ? st.id : null,
        rep: this.bodyNear(p, CFG.reportRange) ? 1 : 0,
        frz: ft ? 1 : 0,
        sabL: this.canSabotage(p, 'lights') ? 1 : 0,
        sabR: this.canSabotage(p, 'reactor') ? 1 : 0,
        vent: p.vent ? 2 : (vn ? 1 : 0)
      };
      if (p.role === 'imp' && !ghost) {
        s.b.fcd = Math.max(0, Math.ceil(p.freezeAt - this.now));
        s.b.scd = (this.lightsOut || this.reactorAt) ? 0 : Math.max(0, Math.ceil(p.sabAt - this.now));
      }
      return s;
    }
    if (this.phase === 'meeting') {
      var m = this.meeting;
      s.sub = m.sub;
      s.since = Math.round((this.now - m.startedAt) * 10) / 10;
      s.left = Math.max(0, Math.ceil(m.end - this.now));
      s.reason = m.reason;
      s.caller = m.caller;
      s.victim = m.victim;
      s.roster = this.roster();
      s.players = this.list().map(function (o) {
        return { id: o.id, alive: !self.isGhost(o), voted: o.vote !== undefined ? 1 : 0, ready: o.ready ? 1 : 0 };
      });
      s.myVote = p.vote === undefined ? null : p.vote;
      s.iReady = p.ready ? 1 : 0;
      s.talk = this.talkNow();
      return s;
    }
    if (this.phase === 'eject') {
      s.res = this.ejectRes; s.roster = this.roster();
      s.since = Math.round((CFG.ejectTime - (this.phaseEnd - this.now)) * 10) / 10;
      return s;
    }
    if (this.phase === 'end') {
      s.res = this.endRes; s.roster = this.roster();
      s.iWon = (this.endRes.winner === 'crew') === (p.role === 'crew') ? 1 : 0;
      s.stats = { tasks: p.stats ? p.stats.tasks : 0, freezes: p.stats ? p.stats.freezes : 0, role: p.role };
      s.gameNo = this.gameNo;
      return s;
    }
    return s;
  };

  root.NaveGame = Game;
  root.NAVE_COLORS = COLORS;
  root.NAVE_CFG = CFG;
  // Texto de una frase de bot: e = [quién, clave, datos]; nameOf(id) da el nombre
  root.NAVE_TALK = function (e, nameOf) {
    var a = e[2] || {}, rm = a.r ? MAP.room(a.r) : null;
    return root.I18N.t('talk.' + e[1], {
      x: a.x ? nameOf(a.x) : '', v: a.v ? nameOf(a.v) : '',
      r: rm ? root.I18N.t(rm.name) : root.I18N.t('talk.corridor')
    });
  };
  if (typeof module !== 'undefined') module.exports = { Game: Game, COLORS: COLORS, CFG: CFG };
})(typeof window !== 'undefined' ? window : globalThis);
