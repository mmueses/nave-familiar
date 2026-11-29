/* Mapa de la nave: salas, pasillos, estaciones, rejillas de ventilación, cámaras y red de caminos de los bots.
   Coordenadas del "mundo": 1600 x 840. Pasillos de 80 de ancho. */
(function (root) {
  var DEF_NAVE = {
    id: 'nave',
    name: 'map.nave',
    w: 1600,
    h: 840,
    wallFace: 26,   // alto del "frente" de las paredes (solo dibujo)
    rooms: [
      { id: 'reactor',    name: 'room.reactor',    x: 30,   y: 350, w: 200, h: 200, floor: '#4a2f3a' },
      { id: 'engines',    name: 'room.engines',    x: 300,  y: 330, w: 240, h: 240, floor: '#4a3b5c' },
      { id: 'medbay',     name: 'room.medbay',     x: 420,  y: 80,  w: 200, h: 160, floor: '#3e5d6e' },
      { id: 'security',   name: 'room.security',   x: 580,  y: 250, w: 170, h: 110, floor: '#3a3f55' },
      { id: 'cafe',       name: 'room.cafe',       x: 760,  y: 50,  w: 300, h: 240, floor: '#3b4a6b' },
      { id: 'admin',      name: 'room.admin',      x: 1080, y: 250, w: 170, h: 110, floor: '#4a4a35' },
      { id: 'green',      name: 'room.green',      x: 1220, y: 80,  w: 200, h: 160, floor: '#3d5a32' },
      { id: 'bridge',     name: 'room.bridge',     x: 1340, y: 340, w: 200, h: 200, floor: '#2f5560' },
      { id: 'electrical', name: 'room.electrical', x: 300,  y: 640, w: 210, h: 160, floor: '#4d4630' },
      { id: 'lab',        name: 'room.lab',        x: 620,  y: 600, w: 240, h: 200, floor: '#3f5e57' },
      { id: 'storage',    name: 'room.storage',    x: 1020, y: 600, w: 240, h: 200, floor: '#5c4b30' },
      { id: 'weapons',    name: 'room.weapons',    x: 1360, y: 600, w: 180, h: 180, floor: '#3b3550' }
    ],
    corridors: [
      { x: 540,  y: 390, w: 800, h: 80 },  // pasillo central
      { x: 230,  y: 390, w: 70,  h: 80 },  // reactor -> motores
      { x: 870,  y: 290, w: 80,  h: 100 }, // comedor -> pasillo
      { x: 640,  y: 360, w: 80,  h: 30 },  // seguridad -> pasillo
      { x: 1130, y: 360, w: 80,  h: 30 },  // administración -> pasillo
      { x: 700,  y: 470, w: 80,  h: 130 }, // pasillo -> laboratorio
      { x: 1100, y: 470, w: 80,  h: 130 }, // pasillo -> almacén
      { x: 620,  y: 130, w: 140, h: 80 },  // enfermería -> comedor
      { x: 1060, y: 130, w: 160, h: 80 },  // comedor -> invernadero
      { x: 440,  y: 240, w: 80,  h: 90 },  // enfermería -> motores
      { x: 1340, y: 240, w: 80,  h: 100 }, // invernadero -> puente
      { x: 380,  y: 570, w: 80,  h: 70 },  // motores -> electricidad
      { x: 510,  y: 680, w: 110, h: 80 },  // electricidad -> laboratorio
      { x: 1410, y: 540, w: 80,  h: 60 },  // puente -> armas
      { x: 1260, y: 660, w: 100, h: 80 }   // almacén -> armas
    ],
    // Tipos de tarea (minijuegos): wires, numbers, download, calibrate, card, asteroids, simon
    // Especiales: emergency (reunión), lights (luces), reactor (arreglar reactor), cameras, admin
    stations: [
      { id: 's1',  room: 'cafe',       x: 800,  y: 95,  type: 'wires',     name: 'task.wires' },
      { id: 's2',  room: 'cafe',       x: 1020, y: 260, type: 'clean',     name: 'task.cleanWindow' },
      { id: 'em',  room: 'cafe',       x: 910,  y: 140, type: 'emergency', name: 'task.emergency' },
      { id: 'm1',  room: 'medbay',     x: 455,  y: 115, type: 'calibrate', name: 'task.medscan' },
      { id: 'm2',  room: 'medbay',     x: 590,  y: 210, type: 'numbers',   name: 'task.medkit' },
      { id: 'g1',  room: 'green',      x: 1255, y: 115, type: 'fill',      name: 'task.water' },
      { id: 'g2',  room: 'green',      x: 1390, y: 205, type: 'pipes',     name: 'task.irrigation' },
      { id: 's3',  room: 'engines',    x: 330,  y: 365, type: 'calibrate', name: 'task.calibrateEngine' },
      { id: 's5',  room: 'engines',    x: 510,  y: 540, type: 'fill',      name: 'task.fuelEngine' },
      { id: 's6',  room: 'bridge',     x: 1500, y: 380, type: 'maze',      name: 'task.course' },
      { id: 's7',  room: 'bridge',     x: 1370, y: 515, type: 'memory',    name: 'task.starPairs' },
      { id: 's8',  room: 'lab',        x: 650,  y: 635, type: 'sort',      name: 'task.samples' },
      { id: 's9',  room: 'lab',        x: 830,  y: 775, type: 'calibrate', name: 'task.scanner' },
      { id: 's10', room: 'storage',    x: 1050, y: 635, type: 'safe',      name: 'task.safe' },
      { id: 's11', room: 'storage',    x: 1230, y: 775, type: 'download',  name: 'task.fuel' },
      { id: 'lt',  room: 'electrical', x: 330,  y: 670, type: 'lights',    name: 'task.lights' },
      { id: 'e1',  room: 'electrical', x: 480,  y: 775, type: 'wires',     name: 'task.electricWires' },
      { id: 'rx',  room: 'reactor',    x: 60,   y: 380, type: 'reactor',   name: 'task.reactorFix' },
      { id: 'r1',  room: 'reactor',    x: 60,   y: 520, type: 'simon',     name: 'task.startReactor' },
      { id: 'cam', room: 'security',   x: 630,  y: 280, type: 'cameras',   name: 'task.cameras' },
      { id: 'adm', room: 'admin',      x: 1140, y: 290, type: 'admin',     name: 'task.adminMap' },
      { id: 'a1',  room: 'admin',      x: 1225, y: 290, type: 'card',      name: 'task.card' },
      { id: 'w1',  room: 'weapons',    x: 1450, y: 690, type: 'asteroids', name: 'task.asteroids' }
    ],
    // Rejillas de ventilación (solo el impostor). Las de la misma red están conectadas.
    vents: [
      { id: 'vR',  net: 'A', x: 190,  y: 380 }, { id: 'vE',  net: 'A', x: 510,  y: 365 }, { id: 'vEl', net: 'A', x: 330,  y: 775 },
      { id: 'vM',  net: 'B', x: 590,  y: 120 }, { id: 'vS',  net: 'B', x: 725,  y: 285 }, { id: 'vL',  net: 'B', x: 650,  y: 775 },
      { id: 'vC',  net: 'C', x: 1020, y: 145 }, { id: 'vA',  net: 'C', x: 1232, y: 345 }, { id: 'vG',  net: 'C', x: 1245, y: 215 },
      { id: 'vB',  net: 'D', x: 1505, y: 500 }, { id: 'vW',  net: 'D', x: 1395, y: 750 }, { id: 'vSt', net: 'D', x: 1120, y: 780 }
    ],
    // Cámaras de seguridad (se ven desde la sala de Seguridad)
    cameras: [
      { id: 'c1', x: 910,  y: 175, room: 'cafe' },  { id: 'c2', x: 420,  y: 440, room: 'engines' },
      { id: 'c3', x: 820,  y: 430, room: 'hall' },  { id: 'c4', x: 740,  y: 700, room: 'lab' },
      { id: 'c5', x: 1140, y: 700, room: 'storage' }, { id: 'c6', x: 1420, y: 440, room: 'bridge' }
    ],
    labels: {
      reactor: [130, 372], engines: [420, 352], medbay: [520, 100], security: [622, 345], cafe: [910, 276],
      admin: [1155, 352], green: [1335, 100], bridge: [1440, 360], electrical: [405, 656], lab: [740, 618],
      storage: [1140, 618], weapons: [1450, 620]
    },
    spawn: { x: 910, y: 200, r: 70 },
    // Red de caminos (bots). Todas las uniones son líneas rectas que no atraviesan paredes.
    nodes: {
      reactor: [130, 430], engines: [420, 430], medbay: [480, 160], security: [680, 330], cafe: [910, 170],
      admin: [1170, 335], green: [1380, 160], bridge: [1400, 430], electrical: [420, 720], lab: [740, 700],
      storage: [1140, 700], weapons: [1450, 700],
      mDoor: [480, 285], jSec: [680, 430], jL: [740, 430], jMid: [910, 430], jR: [1140, 430], jAdm: [1170, 430]
    },
    edges: [
      ['cafe', 'medbay'], ['cafe', 'green'], ['medbay', 'mDoor'], ['mDoor', 'engines'], ['green', 'bridge'], ['cafe', 'jMid'],
      ['engines', 'jSec'], ['jSec', 'jL'], ['jL', 'jMid'], ['jMid', 'jR'], ['jR', 'jAdm'], ['jAdm', 'bridge'],
      ['jSec', 'security'], ['jAdm', 'admin'], ['jL', 'lab'], ['jR', 'storage'],
      ['reactor', 'engines'], ['engines', 'electrical'], ['electrical', 'lab'], ['bridge', 'weapons'], ['storage', 'weapons']
    ]
  };

  // ---------- Segundo mapa: Base Abisal (base submarina con cúpula central y acuario) ----------
  var DEF_ABISAL = {
    id: 'abisal',
    name: 'map.abisal',
    w: 1640,
    h: 880,
    wallFace: 26,
    rooms: [
      { id: 'comms',    name: 'room.comms',    x: 360,  y: 60,  w: 160, h: 150 },
      { id: 'cafe',     name: 'room.cafe',     x: 560,  y: 40,  w: 300, h: 200 },
      { id: 'dorms',    name: 'room.dorms',    x: 900,  y: 60,  w: 190, h: 160 },
      { id: 'oxygen',   name: 'room.oxygen',   x: 1130, y: 60,  w: 180, h: 160 },
      { id: 'sonar',    name: 'room.sonar',    x: 340,  y: 240, w: 200, h: 140 },
      { id: 'biolab',   name: 'room.biolab',   x: 40,   y: 330, w: 240, h: 220 },
      { id: 'robotics', name: 'room.robotics', x: 340,  y: 520, w: 220, h: 160 },
      { id: 'trench',   name: 'room.trench',   x: 40,   y: 640, w: 240, h: 190 },
      { id: 'dome',     name: 'room.dome',     x: 640,  y: 300, w: 360, h: 300 },
      { id: 'foundry',  name: 'room.foundry',  x: 1100, y: 240, w: 200, h: 140 },
      { id: 'storage',  name: 'room.tools',    x: 1080, y: 520, w: 220, h: 160 },
      { id: 'reactor',  name: 'room.geo',      x: 1360, y: 320, w: 240, h: 240 },
      { id: 'pods',     name: 'room.pods',     x: 1360, y: 640, w: 220, h: 200 },
      { id: 'security', name: 'room.emergency', x: 470, y: 720, w: 170, h: 130 },
      { id: 'admin',    name: 'room.command',  x: 700,  y: 700, w: 240, h: 160 },
      { id: 'electrical', name: 'room.electrical', x: 1000, y: 720, w: 180, h: 130 }
    ],
    // Huecos que no se pisan (el acuario en medio de la cúpula)
    holes: [{ x: 720, y: 380, w: 200, h: 140 }],
    corridors: [
      { x: 280,  y: 410, w: 360, h: 80 },  // ala oeste
      { x: 1000, y: 410, w: 360, h: 80 },  // ala este
      { x: 760,  y: 240, w: 80,  h: 60 },  // comedor -> cúpula
      { x: 780,  y: 600, w: 80,  h: 100 }, // cúpula -> mando
      { x: 520,  y: 100, w: 40,  h: 80 },  // comedor -> comunicaciones
      { x: 860,  y: 100, w: 40,  h: 80 },  // comedor -> dormitorios
      { x: 1090, y: 100, w: 40,  h: 80 },  // dormitorios -> oxígeno
      { x: 400,  y: 210, w: 80,  h: 30 },  // comunicaciones -> sónar
      { x: 400,  y: 380, w: 80,  h: 30 },  // sónar -> ala oeste
      { x: 420,  y: 490, w: 80,  h: 30 },  // ala oeste -> robótica
      { x: 120,  y: 550, w: 80,  h: 90 },  // biología -> fosa
      { x: 480,  y: 680, w: 80,  h: 40 },  // robótica -> emergencias
      { x: 280,  y: 750, w: 190, h: 80 },  // fosa -> emergencias
      { x: 640,  y: 750, w: 60,  h: 80 },  // emergencias -> mando
      { x: 940,  y: 750, w: 60,  h: 80 },  // mando -> electricidad
      { x: 1180, y: 220, w: 80,  h: 20 },  // oxígeno -> fundición
      { x: 1160, y: 380, w: 80,  h: 30 },  // fundición -> ala este
      { x: 1140, y: 490, w: 80,  h: 30 },  // ala este -> herramientas
      { x: 1090, y: 680, w: 80,  h: 40 },  // herramientas -> electricidad
      { x: 1440, y: 560, w: 80,  h: 80 },  // reactor -> cápsulas
      { x: 1180, y: 750, w: 180, h: 80 }   // electricidad -> cápsulas
    ],
    stations: [
      { id: 'em',  room: 'cafe',     x: 710,  y: 110, type: 'emergency', name: 'task.emergency' },
      { id: 'k1',  room: 'cafe',     x: 595,  y: 205, type: 'wires',     name: 'task.wires' },
      { id: 'k2',  room: 'cafe',     x: 830,  y: 75,  type: 'clean',     name: 'task.cleanWindow' },
      { id: 'cm',  room: 'comms',    x: 395,  y: 95,  type: 'download',  name: 'task.comms' },
      { id: 'd1',  room: 'dorms',    x: 1055, y: 95,  type: 'safe',      name: 'task.lockers' },
      { id: 'o1',  room: 'oxygen',   x: 1165, y: 95,  type: 'clean',     name: 'task.oxyFilter' },
      { id: 'o2',  room: 'oxygen',   x: 1275, y: 190, type: 'pipes',     name: 'task.oxyPump' },
      { id: 'so',  room: 'sonar',    x: 505,  y: 275, type: 'calibrate', name: 'task.sonar' },
      { id: 'b1',  room: 'biolab',   x: 75,   y: 365, type: 'sort',      name: 'task.samples' },
      { id: 'b2',  room: 'biolab',   x: 245,  y: 515, type: 'fill',      name: 'task.fishFeed' },
      { id: 'ro',  room: 'robotics', x: 375,  y: 645, type: 'wires',     name: 'task.robot' },
      { id: 'tr',  room: 'trench',   x: 245,  y: 795, type: 'asteroids', name: 'task.trench' },
      { id: 'dm',  room: 'dome',     x: 960,  y: 330, type: 'simon',     name: 'task.domeLights' },
      { id: 'dk',  room: 'dome',     x: 680,  y: 570, type: 'card',      name: 'task.card' },
      { id: 'fo',  room: 'foundry',  x: 1135, y: 275, type: 'fill',      name: 'task.forge' },
      { id: 'st',  room: 'storage',  x: 1265, y: 645, type: 'sort',      name: 'task.boxes' },
      { id: 'rx',  room: 'reactor',  x: 1395, y: 355, type: 'reactor',   name: 'task.reactorFix' },
      { id: 'r2',  room: 'reactor',  x: 1565, y: 525, type: 'simon',     name: 'task.startReactor' },
      { id: 'pd',  room: 'pods',     x: 1545, y: 675, type: 'maze',      name: 'task.podPilot' },
      { id: 'cam', room: 'security', x: 545,  y: 750, type: 'cameras',   name: 'task.cameras' },
      { id: 'adm', room: 'admin',    x: 760,  y: 735, type: 'admin',     name: 'task.adminMap' },
      { id: 'a1',  room: 'admin',    x: 905,  y: 735, type: 'memory',    name: 'task.reports' },
      { id: 'lt',  room: 'electrical', x: 1035, y: 750, type: 'lights',  name: 'task.lights' },
      { id: 'e1',  room: 'electrical', x: 1145, y: 820, type: 'wires',   name: 'task.electricWires' }
    ],
    vents: [
      { id: 'vBi', net: 'A', x: 65,   y: 525 }, { id: 'vTr', net: 'A', x: 70,   y: 805 }, { id: 'vSo', net: 'A', x: 365,  y: 360 },
      { id: 'vCa', net: 'B', x: 585,  y: 65  }, { id: 'vCo', net: 'B', x: 495,  y: 190 }, { id: 'vDo', net: 'B', x: 1065, y: 200 },
      { id: 'vOx', net: 'C', x: 1285, y: 85  }, { id: 'vFo', net: 'C', x: 1275, y: 360 }, { id: 'vRe', net: 'C', x: 1575, y: 345 },
      { id: 'vSe', net: 'D', x: 615,  y: 830 }, { id: 'vRo', net: 'D', x: 535,  y: 660 }, { id: 'vDm', net: 'D', x: 965,  y: 575 },
      { id: 'vSt', net: 'E', x: 1105, y: 660 }, { id: 'vEl', net: 'E', x: 1030, y: 830 }, { id: 'vPo', net: 'E', x: 1385, y: 815 }
    ],
    cameras: [
      { id: 'c1', x: 710,  y: 150, room: 'cafe' },  { id: 'c2', x: 160,  y: 450, room: 'biolab' },
      { id: 'c3', x: 450,  y: 450, room: 'hall' },  { id: 'c4', x: 820,  y: 340, room: 'dome' },
      { id: 'c5', x: 1190, y: 450, room: 'hall' },  { id: 'c6', x: 1470, y: 440, room: 'reactor' }
    ],
    spawn: { x: 710, y: 175, r: 70 },
    nodes: {
      cafe: [710, 150], comms: [440, 135], dorms: [995, 140], oxygen: [1220, 140], sonar: [440, 310], biolab: [160, 440],
      robotics: [450, 600], trench: [160, 760], dome: [800, 340], foundry: [1200, 310], storage: [1190, 600], reactor: [1480, 440],
      pods: [1470, 760], admin: [820, 780], security: [555, 785], electrical: [1090, 785],
      jTop: [800, 270], jWc: [450, 450], jEc: [1190, 450], dW: [680, 450], dE: [960, 450], dNW: [680, 340], dNE: [960, 340],
      dSW: [680, 560], dSE: [960, 560], dS: [820, 560], jBot: [820, 650]
    },
    edges: [
      ['cafe', 'comms'], ['cafe', 'dorms'], ['dorms', 'oxygen'], ['cafe', 'jTop'], ['jTop', 'dome'],
      ['comms', 'sonar'], ['sonar', 'jWc'], ['jWc', 'biolab'], ['jWc', 'robotics'], ['jWc', 'dW'],
      ['dW', 'dNW'], ['dNW', 'dome'], ['dome', 'dNE'], ['dNE', 'dE'], ['dE', 'dSE'], ['dSE', 'dS'], ['dS', 'dSW'], ['dSW', 'dW'],
      ['dS', 'jBot'], ['jBot', 'admin'], ['admin', 'security'], ['admin', 'electrical'], ['security', 'robotics'],
      ['security', 'trench'], ['biolab', 'trench'], ['dE', 'jEc'], ['jEc', 'foundry'], ['jEc', 'storage'], ['jEc', 'reactor'],
      ['oxygen', 'foundry'], ['reactor', 'pods'], ['electrical', 'storage'], ['electrical', 'pods']
    ]
  };

  // ---------- Nave (pruebas): copia exacta de la Nave para trabajar mejoras (colisiones, muebles...) ----------
  // La Nave normal NO se toca hasta que el usuario dé por buenas las mejoras. Todo cambio nuevo va solo en 'nave2'.
  var DEF_NAVE2 = JSON.parse(JSON.stringify(DEF_NAVE));
  DEF_NAVE2.id = 'nave2';
  DEF_NAVE2.name = 'map.nave2';
  // Personajes un 25 % más grandes en la Nave (pruebas) (28-11, elegido por el usuario): dibujo, pies y choques
  DEF_NAVE2.charScale = 1.25;
  // Muebles de la Nave (pruebas): posición de su base (x, y) en coordenadas base y ancho w. Una sola lista:
  // de aquí salen el dibujo (js/nave.js) y los choques (HUELLAS, de js/huellas.js).
  // Cosas dibujadas con código que también chocan (rectángulos en coordenadas base): la barra del Comedor
  DEF_NAVE2.solids = [{ x0: 830, y0: 56, x1: 950, y1: 78 }];
  DEF_NAVE2.props = [
    { id: 'comedor-mesa', x: 835, y: 255, w: 88 }, { id: 'comedor-mesa', x: 985, y: 255, w: 88 },
    { id: 'comedor2-maquina', x: 1001, y: 112, w: 34 },   // expendedora de frente (28-11; la vieja estaba en diagonal)
    { id: 'comedor-planta', x: 778, y: 94, w: 34 }, { id: 'comedor-planta', x: 1043, y: 284, w: 30 },
    { id: 'comedor-papelera', x: 781, y: 284, w: 24 },
    { id: 'enfermeria3-cama', x: 522, y: 150, w: 30 }, { id: 'enfermeria3-cama', x: 578, y: 150, w: 30 },   // camas de cabecera contra la pared de arriba, separadas (R1b, 28-11)
    // Enfermería más completa (idea de la hija del usuario, 28-11): en la pared de arriba, gel, estante y un monitor encima de cada cama;
    // cortinas entre las camas y a la derecha; gotero, carrito, silla y papelera de residuos pegados a las paredes
    { id: 'enfermeria3-gel', x: 436, y: 74, w: 10 }, { id: 'enfermeria3-estante', x: 490, y: 70, w: 24 },
    { id: 'enfermeria3-monitor', x: 522, y: 76, w: 22 }, { id: 'enfermeria3-monitor', x: 578, y: 76, w: 22 },
    { id: 'enfermeria3-cortina', x: 550, y: 150, w: 10 }, { id: 'enfermeria3-cortina', x: 604, y: 150, w: 10 },
    { id: 'enfermeria3-gotero', x: 498, y: 122, w: 12 }, { id: 'enfermeria3-carrito', x: 437, y: 152, w: 30 },
    { id: 'enfermeria3-papelera', x: 548, y: 236, w: 21 },   // papelera de residuos, más grande (la silla se quitó: no gustó)
    { id: 'motores2-medidores', x: 404, y: 356, w: 44 }, { id: 'motores2-deposito', x: 318, y: 510, w: 20 },
    { id: 'motores-turbina', x: 344, y: 566, w: 70 },
    { id: 'reactor2-tanques', x: 140, y: 384, w: 44 }, { id: 'reactor2-refrigerador', x: 214, y: 544, w: 24 },
    { id: 'reactor-nucleo', x: 140, y: 542, w: 100 },
    { id: 'seguridad2-servidor', x: 678, y: 280, w: 20 }, { id: 'seguridad2-silla', x: 630, y: 318, w: 18 },
    { id: 'seguridad2-taquilla', x: 596, y: 356, w: 18 }, { id: 'seguridad2-archivador', x: 734, y: 356, w: 22 },
    // Tanda 2 (29-11): Administración, Invernadero, Puente y Electricidad con muebles de Gemini (P7, P9, P11, P14)
    { id: 'admin2-archivador', x: 1092, y: 282, w: 16 }, { id: 'admin2-fuente', x: 1110, y: 276, w: 12 },
    { id: 'admin2-escritorio', x: 1188, y: 280, w: 36 }, { id: 'admin2-planta', x: 1096, y: 356, w: 18 },
    { id: 'invernadero2-jardinera', x: 1305, y: 104, w: 44 }, { id: 'invernadero2-jardinera', x: 1360, y: 104, w: 44 },
    { id: 'invernadero2-arbol', x: 1402, y: 118, w: 28 }, { id: 'invernadero2-deposito', x: 1406, y: 168, w: 20 },
    { id: 'invernadero2-regadera', x: 1300, y: 234, w: 18 },
    // Puente como cabina de pilotaje (29-11, B2 y B3b): cristalera en la pared derecha (código), consolas y paneles por todas partes
    { id: 'puente3-relojes', x: 1468, y: 337, w: 22 }, { id: 'puente3-grafica', x: 1492, y: 337, w: 17 },
    { id: 'puente3-palancas', x: 1514, y: 337, w: 19 }, { id: 'puente3-botones', x: 1533, y: 337, w: 15 },
    { id: 'puente3-armario', x: 1429, y: 376, w: 15 }, { id: 'puente3-armario', x: 1446, y: 376, w: 15 },
    { id: 'puente3-consola', x: 1484, y: 446, w: 56 }, { id: 'puente3-asiento', x: 1470, y: 474, w: 18 }, { id: 'puente3-asiento', x: 1498, y: 474, w: 18 },
    { id: 'puente3-radar', x: 1356, y: 388, w: 26 },
    { id: 'electricidad2-armarios', x: 485, y: 668, w: 40 }, { id: 'electricidad2-generador', x: 400, y: 796, w: 30 },
    { id: 'electricidad2-senal', x: 432, y: 796, w: 14 }
  ];

  // Enfermería de la Nave (pruebas) (28-11): máquinas propias en vez de las del tipo de tarea.
  // tex = imagen (img/mapas/nave-<tex>.webp), tw = ancho, dy = base respecto al punto de la tarea (18 si no se dice),
  // floor = va pegada al suelo: se pinta debajo de los personajes y no choca (se puede pisar).
  DEF_NAVE2.stations.forEach(function (st) {
    if (st.id === 'm1') { st.x = 468; st.y = 192; st.tex = 'enfermeria3-escaner'; st.tw = 50; st.dy = 15; st.floor = true; }   // escáner redondo en el suelo
    // Comedor (28-11, idea de la hija): el botón de emergencia pasa a ser una tercera mesa (la de reuniones, con un teléfono de conferencias)
    if (st.id === 's1') { st.x = 800; st.y = 70; st.tex = 'comedor2-cables'; st.tw = 18; st.dy = -22; }    // caja de cables pequeña, colgada en la pared de arriba a la izquierda (la pared del Comedor acaba en y 50; a la derecha van las ventanas)
    if (st.id === 'em') { st.y = 135; st.tex = 'comedor-reunion'; st.tw = 88; st.dy = 15; }
    if (st.id === 's10') { st.x = 1036; st.y = 660; st.tex = 'almacen2-caja'; st.tw = 22; st.dy = 0; }   // caja fuerte de frente (P5, 29-11; la vieja estaba en diagonal), contra la pared izquierda: arriba tapaba el cartel
    if (st.id === 'm2') { st.x = 462; st.y = 104; st.tex = 'enfermeria3-botiquin'; st.tw = 22; st.dy = -14; }                  // botiquín de pared (tarea «botiquín»)
  });
  // Comedor: la escotilla redonda (tarea «Limpiar la ventana») se quita del todo (28-11, pedido del usuario)
  DEF_NAVE2.stations = DEF_NAVE2.stations.filter(function (st) { return st.id !== 's2'; });
  DEF_NAVE2.vents.forEach(function (v) {
    if (v.id === 'vM') { v.x = 590; v.y = 210; }   // Enfermería: abajo a la derecha (sitio definitivo, 28-11)
    if (v.id === 'vC') { v.x = 1042; v.y = 68; }   // Comedor: esquina de arriba a la derecha, junto a la expendedora (29-11; antes se tocaba por error 'c1', que es una cámara)
    if (v.id === 'vA') v.y = 336;   // un poco más arriba: con los pies dentro de la sala no se podía pisar
    if (v.id === 'vSt') v.y = 776;
  });   // rejilla de la Enfermería: abajo a la derecha (sitio definitivo, 28-11)

  var MAP = {};

  // ---------- Nave nueva (29-11, en obras): la punta hacia arriba, Puente arriba en el centro ----------
  // Plano aprobado por el usuario el 29-11 (16 salas). Más ancha que alta para que se vea bien en la tele.
  // Columnas: L1 x 90–320 · L2 x 350–590 · centro x 680–1020 · R2 x 1110–1350 · R1 x 1380–1610
  // Filas: fila 1 y 160–340 · pasillo 1 y 400–470 · fila 2 y 530–700 · pasillo 2 y 760–830 · fila 3 y 870–990
  var DEF_NAVE3 = {
    id: 'nave3',
    name: 'map.nave3',
    w: 1700,
    h: 1030,
    wallFace: 26,
    charScale: 1.25,
    props: [],   // los muebles llegarán sala por sala (fase 3); con la lista (aunque vacía) las máquinas de las tareas ya chocan
    rooms: [
      { id: 'bridge',     name: 'room.bridge',     x: 740,  y: 30,  w: 220, h: 140, floor: '#2f5560' },
      { id: 'cafe',       name: 'room.cafe',       x: 690,  y: 210, w: 320, h: 170, floor: '#3b4a6b' },
      { id: 'crew',       name: 'room.crew',       x: 90,   y: 160, w: 230, h: 180, floor: '#4a4058' },
      { id: 'admin',      name: 'room.admin',      x: 350,  y: 160, w: 240, h: 180, floor: '#4a4a35' },
      { id: 'security',   name: 'room.security',   x: 1110, y: 160, w: 240, h: 180, floor: '#3a3f55' },
      { id: 'medbay',     name: 'room.medbay',     x: 1380, y: 160, w: 230, h: 180, floor: '#3e5d6e' },
      { id: 'bath',       name: 'room.bath',       x: 90,   y: 530, w: 230, h: 170, floor: '#3f5866' },
      { id: 'armory',     name: 'room.armory',     x: 350,  y: 530, w: 240, h: 170, floor: '#3b3550' },
      { id: 'reactor',    name: 'room.reactor',    x: 720,  y: 520, w: 260, h: 200, floor: '#4a2f3a' },
      { id: 'lab',        name: 'room.lab',        x: 1110, y: 530, w: 240, h: 170, floor: '#3f5e57' },
      { id: 'green',      name: 'room.green',      x: 1380, y: 530, w: 230, h: 170, floor: '#3d5a32' },
      { id: 'engineL',    name: 'room.engineL',    x: 90,   y: 870, w: 230, h: 120, floor: '#4a3b5c' },
      { id: 'cargo1',     name: 'room.cargo1',     x: 350,  y: 870, w: 240, h: 120, floor: '#5c4b30' },
      { id: 'electrical', name: 'room.electrical', x: 720,  y: 870, w: 260, h: 120, floor: '#4d4630' },
      { id: 'cargo2',     name: 'room.cargo2',     x: 1110, y: 870, w: 240, h: 120, floor: '#5c4b30' },
      { id: 'engineR',    name: 'room.engineR',    x: 1380, y: 870, w: 230, h: 120, floor: '#4a3b5c' }
    ],
    corridors: [
      { x: 90,   y: 400, w: 1520, h: 70 },  // pasillo 1 (de lado a lado)
      { x: 90,   y: 760, w: 1520, h: 70 },  // pasillo 2
      { x: 810,  y: 170, w: 80,   h: 40 },  // puente -> comedor
      { x: 810,  y: 380, w: 80,   h: 20 },  // comedor -> pasillo 1
      { x: 320,  y: 210, w: 30,   h: 80 },  // camarotes <-> administración
      { x: 590,  y: 250, w: 100,  h: 70 },  // administración <-> comedor
      { x: 1010, y: 250, w: 100,  h: 70 },  // comedor <-> seguridad
      { x: 1350, y: 210, w: 30,   h: 80 },  // seguridad <-> enfermería
      { x: 165,  y: 340, w: 80,   h: 60 },  // camarotes -> pasillo 1
      { x: 430,  y: 340, w: 80,   h: 60 },  // administración -> pasillo 1
      { x: 1190, y: 340, w: 80,   h: 60 },  // seguridad -> pasillo 1
      { x: 1455, y: 340, w: 80,   h: 60 },  // enfermería -> pasillo 1
      { x: 165,  y: 470, w: 80,   h: 60 },  // pasillo 1 -> baños (una sola puerta)
      { x: 430,  y: 470, w: 80,   h: 60 },  // pasillo 1 -> armería
      { x: 810,  y: 470, w: 80,   h: 50 },  // pasillo 1 -> reactor
      { x: 1190, y: 470, w: 80,   h: 60 },  // pasillo 1 -> laboratorio
      { x: 1455, y: 470, w: 80,   h: 60 },  // pasillo 1 -> invernadero
      { x: 430,  y: 700, w: 80,   h: 60 },  // armería -> pasillo 2
      { x: 810,  y: 720, w: 80,   h: 40 },  // reactor -> pasillo 2
      { x: 1190, y: 700, w: 80,   h: 60 },  // laboratorio -> pasillo 2
      { x: 165,  y: 830, w: 80,   h: 40 },  // pasillo 2 -> motor izquierdo
      { x: 430,  y: 830, w: 80,   h: 40 },  // pasillo 2 -> bodega 1
      { x: 810,  y: 830, w: 80,   h: 40 },  // pasillo 2 -> electricidad
      { x: 1190, y: 830, w: 80,   h: 40 },  // pasillo 2 -> bodega 2
      { x: 1455, y: 830, w: 80,   h: 40 }   // pasillo 2 -> motor derecho
    ],
    stations: [
      { id: 's6',  room: 'bridge',     x: 920,  y: 70,  type: 'maze',      name: 'task.course' },
      { id: 's7',  room: 'bridge',     x: 780,  y: 70,  type: 'memory',    name: 'task.starPairs' },
      { id: 'em',  room: 'cafe',       x: 850,  y: 285, type: 'emergency', name: 'task.emergency', tex: 'comedor-reunion', tw: 88, dy: 15 },
      { id: 's1',  room: 'cafe',       x: 730,  y: 245, type: 'wires',     name: 'task.wires' },
      { id: 'k1',  room: 'crew',       x: 130,  y: 200, type: 'safe',      name: 'task.locker' },
      { id: 'adm', room: 'admin',      x: 450,  y: 205, type: 'admin',     name: 'task.adminMap' },
      { id: 'a1',  room: 'admin',      x: 555,  y: 205, type: 'card',      name: 'task.card' },
      { id: 'cam', room: 'security',   x: 1200, y: 200, type: 'cameras',   name: 'task.cameras' },
      { id: 'm1',  room: 'medbay',     x: 1440, y: 280, type: 'calibrate', name: 'task.medscan', tex: 'enfermeria3-escaner', tw: 50, dy: 15, floor: true },
      { id: 'm2',  room: 'medbay',     x: 1560, y: 184, type: 'numbers',   name: 'task.medkit', tex: 'enfermeria3-botiquin', tw: 22, dy: -14 },
      { id: 'b1',  room: 'bath',       x: 130,  y: 570, type: 'clean',     name: 'task.mirror' },
      { id: 'w1',  room: 'armory',     x: 470,  y: 570, type: 'asteroids', name: 'task.asteroids' },
      { id: 'rx',  room: 'reactor',    x: 760,  y: 560, type: 'reactor',   name: 'task.reactorFix' },
      { id: 'r1',  room: 'reactor',    x: 940,  y: 680, type: 'simon',     name: 'task.startReactor' },
      { id: 's8',  room: 'lab',        x: 1150, y: 570, type: 'sort',      name: 'task.samples' },
      { id: 's9',  room: 'lab',        x: 1310, y: 665, type: 'calibrate', name: 'task.scanner' },
      { id: 'g1',  room: 'green',      x: 1420, y: 570, type: 'fill',      name: 'task.water' },
      { id: 'g2',  room: 'green',      x: 1570, y: 665, type: 'pipes',     name: 'task.irrigation' },
      { id: 's3',  room: 'engineL',    x: 130,  y: 905, type: 'calibrate', name: 'task.calibrateEngine' },
      { id: 's10', room: 'cargo1',     x: 390,  y: 905, type: 'safe',      name: 'task.safe', tex: 'almacen2-caja', tw: 22, dy: 0 },
      { id: 'lt',  room: 'electrical', x: 760,  y: 905, type: 'lights',    name: 'task.lights' },
      { id: 'e1',  room: 'electrical', x: 940,  y: 960, type: 'wires',     name: 'task.electricWires' },
      { id: 's11', room: 'cargo2',     x: 1310, y: 905, type: 'download',  name: 'task.fuel' },
      { id: 's5',  room: 'engineR',    x: 1570, y: 905, type: 'fill',      name: 'task.fuelEngine' }
    ],
    vents: [
      { id: 'vK',  net: 'A', x: 285,  y: 305 }, { id: 'vBa', net: 'A', x: 285,  y: 670 }, { id: 'vEL', net: 'A', x: 285,  y: 965 },
      { id: 'vAd', net: 'B', x: 385,  y: 305 }, { id: 'vAr', net: 'B', x: 555,  y: 670 }, { id: 'vC1', net: 'B', x: 555,  y: 965 },
      { id: 'vS',  net: 'C', x: 1315, y: 305 }, { id: 'vL',  net: 'C', x: 1145, y: 670 }, { id: 'vC2', net: 'C', x: 1145, y: 965 },
      { id: 'vM',  net: 'D', x: 1575, y: 305 }, { id: 'vG',  net: 'D', x: 1415, y: 670 }, { id: 'vER', net: 'D', x: 1415, y: 965 },
      { id: 'vB',  net: 'E', x: 935,  y: 140 }, { id: 'vR',  net: 'E', x: 945,  y: 560 }, { id: 'vEl', net: 'E', x: 945,  y: 905 }
    ],
    cameras: [
      { id: 'c1', x: 500,  y: 435, room: 'hall' }, { id: 'c2', x: 1200, y: 435, room: 'hall' },
      { id: 'c3', x: 850,  y: 795, room: 'hall' }, { id: 'c4', x: 850,  y: 620, room: 'reactor' },
      { id: 'c5', x: 470,  y: 620, room: 'armory' }, { id: 'c6', x: 1230, y: 930, room: 'cargo2' }
    ],
    labels: {
      bridge: [850, 50], cafe: [850, 230], crew: [205, 180], admin: [470, 180], security: [1230, 180], medbay: [1495, 180],
      bath: [205, 550], armory: [470, 550], reactor: [850, 540], lab: [1230, 550], green: [1495, 550],
      engineL: [205, 890], cargo1: [470, 890], electrical: [850, 890], cargo2: [1230, 890], engineR: [1495, 890]
    },
    spawn: { x: 850, y: 335, r: 55 },
    nodes: {
      bridge: [850, 110], cafe: [850, 295], crew: [205, 255], admin: [470, 255], security: [1230, 255], medbay: [1495, 255],
      bath: [205, 615], armory: [470, 615], reactor: [850, 620], lab: [1230, 615], green: [1495, 615],
      engineL: [205, 930], cargo1: [470, 930], electrical: [850, 930], cargo2: [1230, 930], engineR: [1495, 930],
      h1a: [205, 435], h1b: [470, 435], h1c: [850, 435], h1d: [1230, 435], h1e: [1495, 435],
      h2a: [205, 795], h2b: [470, 795], h2c: [850, 795], h2d: [1230, 795], h2e: [1495, 795]
    },
    edges: [
      ['bridge', 'cafe'], ['cafe', 'h1c'], ['crew', 'admin'], ['admin', 'cafe'], ['cafe', 'security'], ['security', 'medbay'],
      ['crew', 'h1a'], ['admin', 'h1b'], ['security', 'h1d'], ['medbay', 'h1e'],
      ['h1a', 'h1b'], ['h1b', 'h1c'], ['h1c', 'h1d'], ['h1d', 'h1e'],
      ['h1a', 'bath'], ['h1b', 'armory'], ['h1c', 'reactor'], ['h1d', 'lab'], ['h1e', 'green'],
      ['armory', 'h2b'], ['reactor', 'h2c'], ['lab', 'h2d'],
      ['h2a', 'h2b'], ['h2b', 'h2c'], ['h2c', 'h2d'], ['h2d', 'h2e'],
      ['h2a', 'engineL'], ['h2b', 'cargo1'], ['h2c', 'electrical'], ['h2d', 'cargo2'], ['h2e', 'engineR']
    ]
  };

  var DEFS = { nave: DEF_NAVE, nave2: DEF_NAVE2, nave3: DEF_NAVE3, abisal: DEF_ABISAL };
  MAP.DEFS = DEFS;
  MAP.IDS = ['nave', 'nave2', 'nave3', 'abisal'];
  MAP.TASK_TYPES = ['wires', 'numbers', 'download', 'calibrate', 'card', 'asteroids', 'simon', 'pipes', 'memory', 'fill', 'clean', 'maze', 'sort', 'safe'];

  MAP.inRect = function (x, y) {
    for (var h = 0; h < MAP.holes.length; h++) {
      var o = MAP.holes[h];
      if (x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h) return false;
    }
    for (var i = 0; i < MAP.rects.length; i++) {
      var r = MAP.rects[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return true;
    }
    return false;
  };
  // Rejilla rápida (celdas de 5) para calcular lo que se ve
  var CELL = 5, GW = 0, GH = 0, GRID = null;
  MAP.open = function (x, y) {
    if (!GRID) {
      GRID = new Uint8Array(GW * GH);
      for (var gy = 0; gy < GH; gy++) for (var gx = 0; gx < GW; gx++) GRID[gy * GW + gx] = MAP.inRect(gx * CELL + CELL / 2, gy * CELL + CELL / 2) ? 1 : 0;
    }
    var cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return false;
    return GRID[cy * GW + cx] === 1;
  };
  // ¿Hay línea de visión entre dos puntos? (sin paredes en medio)
  MAP.clear = function (ax, ay, bx, by) {
    var d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 6);
    for (var i = 1; i < n; i++) {
      if (!MAP.open(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return false;
    }
    return true;
  };
  // Un personaje (radio r) cabe si sus 4 esquinas están dentro de alguna zona transitable.
  MAP.walkable = function (x, y, r, ignoreProps) {
    r = (r || 10) * (MAP.charScale || 1);   // los personajes pueden ser más grandes en algunos mapas
    // En mapas con muebles (Nave (pruebas)), por abajo choca el borde de los pies: así nadie pisa la pared de abajo
    // ni tapa lo que está pegado a ella (28-11).
    var yb = (MAP.props && MAP.props.length) ? y + (FEET_DY + FEET_RY) * (MAP.charScale || 1) : y + r;
    return MAP.inRect(x - r, y - r) && MAP.inRect(x + r, y - r) &&
           MAP.inRect(x - r, yb) && MAP.inRect(x + r, yb) && (ignoreProps || !MAP.hitsProp(x, y));
  };
  // Punto transitable más cercano (busca en anillos). Para no quedarse dentro de un mueble.
  MAP.nearestWalkable = function (x, y, r) {
    if (MAP.walkable(x, y, r)) return { x: x, y: y };
    for (var d = 6; d <= 120; d += 6) {
      for (var a = 0; a < 16; a++) {
        var px = x + Math.cos(a * Math.PI / 8) * d, py = y + Math.sin(a * Math.PI / 8) * d;
        if (MAP.walkable(px, py, r)) return { x: px, y: py };
      }
    }
    return { x: x, y: y };
  };
  // Camino que esquiva los muebles (A* sobre una rejilla de celdas de 8, y luego se estira en líneas rectas).
  // Devuelve una lista de puntos {x, y} que termina en el destino (o en el punto libre más cercano a él).
  var PG = null, PGW = 0, PGH = 0, PC = 8, PR = 10;
  function pgrid() {
    if (PG) return PG;
    PGW = Math.ceil(MAP.w / PC) + 1; PGH = Math.ceil(MAP.h / PC) + 1;
    PG = new Uint8Array(PGW * PGH);
    // una celda vale si se puede estar en ella y también un poco alrededor (así, al ir de una celda a la de al lado, no se roza ningún mueble)
    function ok(x, y) { return MAP.walkable(x, y, PR) && MAP.walkable(x - 4, y, PR) && MAP.walkable(x + 4, y, PR) && MAP.walkable(x, y - 4, PR) && MAP.walkable(x, y + 4, PR); }
    for (var gy = 0; gy < PGH; gy++) for (var gx = 0; gx < PGW; gx++) PG[gy * PGW + gx] = ok(gx * PC, gy * PC) ? 1 : 0;
    return PG;
  }
  function lineWalk(ax, ay, bx, by) {
    var d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 2);
    for (var i = 1; i <= n; i++) if (!MAP.walkable(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, PR)) return false;
    return true;
  }
  function nearCell(x, y) {
    var G = pgrid(), cx = Math.round(x / PC), cy = Math.round(y / PC);
    for (var rad = 0; rad < 20; rad++) {
      var best = -1, bd = Infinity;
      for (var dy = -rad; dy <= rad; dy++) for (var dx = -rad; dx <= rad; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
        var gx = cx + dx, gy = cy + dy;
        if (gx < 0 || gy < 0 || gx >= PGW || gy >= PGH || !G[gy * PGW + gx]) continue;
        var dd = Math.hypot(gx * PC - x, gy * PC - y);
        if (dd < bd) { bd = dd; best = gy * PGW + gx; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  MAP.findPath = function (ax, ay, bx, by) {
    var G = pgrid();
    if (lineWalk(ax, ay, bx, by)) return [{ x: bx, y: by }];
    var s = nearCell(ax, ay), g = nearCell(bx, by);
    if (s < 0 || g < 0) return null;
    var N = PGW * PGH, gs = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    var heap = [], gxg = g % PGW, gyg = (g / PGW) | 0;
    function h(i) { var x = i % PGW, y = (i / PGW) | 0, dx = Math.abs(x - gxg), dy = Math.abs(y - gyg); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); }
    function push(i, f) { heap.push([f, i]); var k = heap.length - 1; while (k > 0) { var q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; var t = heap[q]; heap[q] = heap[k]; heap[k] = t; k = q; } }
    function pop() { var top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; var k = 0; for (;;) { var l = 2 * k + 1, r = l + 1, m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; var t = heap[m]; heap[m] = heap[k]; heap[k] = t; k = m; } } return top; }
    gs[s] = 0; push(s, h(s));
    var D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    var bestC = s, bestH = h(s);   // si no se puede llegar al destino, se va lo más cerca posible
    while (heap.length) {
      var u = pop()[1];
      if (done[u]) continue; done[u] = 1;
      if (u === g) break;
      var hu = h(u); if (hu < bestH) { bestH = hu; bestC = u; }
      var ux = u % PGW, uy = (u / PGW) | 0;
      for (var k = 0; k < 8; k++) {
        var vx = ux + D[k][0], vy = uy + D[k][1];
        if (vx < 0 || vy < 0 || vx >= PGW || vy >= PGH) continue;
        var v = vy * PGW + vx;
        if (!G[v] || done[v]) continue;
        if (D[k][2] > 1 && (!G[uy * PGW + vx] || !G[vy * PGW + ux])) continue;   // sin cortar esquinas
        var nd = gs[u] + D[k][2];
        if (nd < gs[v]) { gs[v] = nd; prev[v] = u; push(v, nd + h(v)); }
      }
    }
    var reached = !!done[g];
    if (!reached) g = bestC;
    var cells = []; for (var c = g; c >= 0; c = prev[c]) cells.unshift(c);
    var pts = cells.map(function (i) { return { x: (i % PGW) * PC, y: ((i / PGW) | 0) * PC }; });
    if (reached && MAP.walkable(bx, by, PR) && lineWalk(pts[pts.length - 1].x, pts[pts.length - 1].y, bx, by)) pts.push({ x: bx, y: by });
    // estirar: desde cada punto, saltar al más lejano que se vea en línea recta transitable
    var out = [], cur = { x: ax, y: ay }, i = 0;
    if (!lineWalk(ax, ay, pts[0].x, pts[0].y)) cur = pts[0], out.push(pts[0]), i = 1;   // arranque pegado a un mueble
    while (i < pts.length) {
      var j = pts.length - 1;
      while (j > i && !lineWalk(cur.x, cur.y, pts[j].x, pts[j].y)) j--;
      out.push(pts[j]); cur = pts[j]; i = j + 1;
    }
    return out;
  };
  MAP.roomAt = function (x, y) {
    for (var i = 0; i < MAP.rooms.length; i++) {
      var r = MAP.rooms[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id;
    }
    return null;
  };
  MAP.room = function (id) {
    for (var i = 0; i < MAP.rooms.length; i++) if (MAP.rooms[i].id === id) return MAP.rooms[i];
    return null;
  };
  MAP.station = function (id) {
    for (var i = 0; i < MAP.stations.length; i++) if (MAP.stations[i].id === id) return MAP.stations[i];
    return null;
  };
  MAP.vent = function (id) {
    for (var i = 0; i < MAP.vents.length; i++) if (MAP.vents[i].id === id) return MAP.vents[i];
    return null;
  };
  // Tramos del borde superior de una sala/pasillo que son pared (sin hueco de puerta)
  MAP.topWalls = function (r) {
    var segs = [[r.x, r.x + r.w]];
    MAP.rects.forEach(function (o) {
      if (o === r) return;
      if (!(o.y < r.y && o.y + o.h >= r.y)) return;   // algo que toca el borde superior desde arriba
      var a = Math.max(o.x, r.x), b = Math.min(o.x + o.w, r.x + r.w);
      if (b <= a) return;
      var out = [];
      segs.forEach(function (sg) {
        if (b <= sg[0] || a >= sg[1]) { out.push(sg); return; }
        if (a > sg[0]) out.push([sg[0], a]);
        if (b < sg[1]) out.push([b, sg[1]]);
      });
      segs = out;
    });
    return segs;
  };

  // Camino más corto entre dos nodos (Dijkstra sencillo; la red es pequeña).
  MAP.path = function (from, to) {
    var dist = {}, prev = {}, todo = [];
    for (var n in MAP.nodes) { dist[n] = Infinity; todo.push(n); }
    dist[from] = 0;
    while (todo.length) {
      todo.sort(function (a, b) { return dist[a] - dist[b]; });
      var u = todo.shift();
      if (u === to) break;
      MAP.edges.forEach(function (e) {
        var v = e[0] === u ? e[1] : (e[1] === u ? e[0] : null);
        if (!v || todo.indexOf(v) < 0) return;
        var a = MAP.nodes[u], b = MAP.nodes[v];
        var d = dist[u] + Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (d < dist[v]) { dist[v] = d; prev[v] = u; }
      });
    }
    var p = [to];
    while (p[0] !== from) { p.unshift(prev[p[0]]); if (p[0] === undefined) return [from]; }
    return p;
  };

  // Cambia de mapa. Todos los archivos usan el mismo objeto MAP, así que basta con rellenarlo.
  // Los mapas se diseñan a escala 1 ("base") y se agrandan al usarlos (SCALE). El dibujo se hace en coordenadas base
  // con el lienzo agrandado (MAP.withBase), así que todo se ve igual pero más grande que los personajes.
  var SCALE = { nave: 1.3, nave2: 1.3, nave3: 1.3, abisal: 1.3 };
  function sc(v, k) { return Math.round(v * k); }
  function scaleDef(d, k) {
    function R(r) { var o = {}; for (var q in r) o[q] = r[q]; o.x = sc(r.x, k); o.y = sc(r.y, k); if (r.w != null) { o.w = sc(r.w, k); o.h = sc(r.h, k); } return o; }
    var nodes = {}; for (var n in d.nodes) nodes[n] = [sc(d.nodes[n][0], k), sc(d.nodes[n][1], k)];
    return {
      id: d.id, name: d.name, w: sc(d.w, k), h: sc(d.h, k), wallFace: sc(d.wallFace, k),
      rooms: d.rooms.map(R), corridors: d.corridors.map(R), stations: d.stations.map(R), vents: d.vents.map(R),
      cameras: d.cameras.map(R), holes: (d.holes || []).map(R), labels: d.labels,
      spawn: { x: sc(d.spawn.x, k), y: sc(d.spawn.y, k), r: sc(d.spawn.r, k) }, nodes: nodes, edges: d.edges,
      props: d.props && d.props.map(function (p) { return { id: p.id, x: p.x * k, y: p.y * k, w: p.w * k }; }),
      solids: d.solids && d.solids.map(function (o) { return { x0: o.x0 * k, y0: o.y0 * k, x1: o.x1 * k, y1: o.y1 * k }; }),
      k: k
    };
  }
  var FIELDS = ['id', 'name', 'w', 'h', 'wallFace', 'rooms', 'corridors', 'stations', 'vents', 'cameras', 'labels', 'spawn', 'nodes', 'edges', 'holes'];
  function load(src) {
    FIELDS.forEach(function (k) { MAP[k] = src[k]; });
    MAP.holes = src.holes || [];
    MAP.rects = MAP.rooms.concat(MAP.corridors);
    MAP.props = src.props || [];
    if (!src.drawables) build(src);
    MAP.drawables = src.drawables; MAP.obstacles = src.obstacles;
  }

  // ---------- Choques con los muebles (solo mapas con 'props': hoy la Nave (pruebas)) ----------
  // Cada mueble se dibuja con su base en (x, y) y ancho w; sus formas (HUELLAS) están en fracciones de la imagen.
  // Lo que choca son los PIES del personaje: un óvalo pequeño a FEET_DY por debajo de su punto (x, y).
  // Pies = el círculo que se ve en el suelo bajo el personaje (en js/draw.js: óvalo de ~22 × 6,5 a 16,5 por debajo).
  var FEET_DY = 16, FEET_RX = 17, FEET_RY = 5.5;
  // Ancho de las máquinas de las tareas (lo usa también js/nave.js para dibujarlas)
  MAP.TASK_W = { wires: 38, numbers: 26, download: 44, upload: 44, calibrate: 34, card: 26, simon: 36, pipes: 36, memory: 42, fill: 30,
    clean: 34, maze: 48, sort: 48, safe: 36, reactor: 42, cameras: 62, admin: 52, lights: 32, asteroids: 36 };
  // Para mapas con muebles (src.props): lista de cosas con imagen que chocan y que pueden tapar a un personaje
  // (muebles + máquinas de las tareas + botón de emergencia). Cada una: tex (nombre de la imagen en js/nave.js),
  // x, y (base), w, key (borde de abajo de su forma principal: decide quién va delante al dibujar).
  function build(src) {
    src.drawables = []; src.obstacles = [];
    if (!src.props) return;
    var k = src.k || 1, H = root.HUELLAS || {};
    src.props.forEach(function (p) { src.drawables.push({ hu: p.id, tex: p.id.replace(/^comedor-/, 'cafe-'), x: p.x, y: p.y, w: p.w }); });
    src.stations.forEach(function (st) {
      if (st.tex) { if (!st.floor) src.drawables.push({ hu: st.tex, tex: st.tex, x: st.x, y: st.y + (st.dy != null ? st.dy : 18) * k, w: st.tw * k, st: st.id }); }
      else if (st.type === 'emergency') src.drawables.push({ hu: 'comedor-boton', tex: 'cafe-boton', x: st.x, y: st.y + 20 * k, w: 40 * k, st: st.id });
      else {
        var ty = st.type === 'upload' ? 'download' : st.type;
        if (MAP.TASK_W[st.type]) src.drawables.push({ hu: 'tarea-' + ty, tex: 'tarea-' + ty, x: st.x, y: st.y + 18 * k, w: MAP.TASK_W[st.type] * k, st: st.id });
      }
    });
    src.drawables = src.drawables.filter(function (d) { return H[d.hu]; });
    src.drawables.forEach(function (d) {
      var sh = shapesOf(d, H[d.hu]);
      function bottom(o) { return o.t === 'e' ? o.cy + o.ry : o.t === 'r' ? o.y1 : Math.max.apply(null, o.pts.map(function (q) { return q[1]; })); }
      d.key = bottom(sh[0]);
      // Muebles compuestos (mesa con taburetes): cada trozo del dibujo con su propio orden
      if (H[d.hu].formas.some(function (f) { return f.zona; })) {
        d.parts = H[d.hu].formas.map(function (f, i) { return { key: bottom(sh[i]), zona: f.zona || null }; });
      }
      sh.forEach(function (o) { src.obstacles.push(o); });
    });
    (src.solids || []).forEach(function (o) { src.obstacles.push({ t: 'r', x0: o.x0, y0: o.y0, x1: o.x1, y1: o.y1 }); });
    src.obstacles.forEach(function (o) {   // caja envolvente, para descartar rápido
      if (o.t === 'e') { o.bx0 = o.cx - o.rx; o.bx1 = o.cx + o.rx; o.by0 = o.cy - o.ry; o.by1 = o.cy + o.ry; }
      else if (o.t === 'r') { o.bx0 = o.x0; o.bx1 = o.x1; o.by0 = o.y0; o.by1 = o.y1; }
      else { var xs = o.pts.map(function (q) { return q[0]; }), ys = o.pts.map(function (q) { return q[1]; });
        o.bx0 = Math.min.apply(null, xs); o.bx1 = Math.max.apply(null, xs); o.by0 = Math.min.apply(null, ys); o.by1 = Math.max.apply(null, ys); }
    });
  }
  function shapesOf(p, hu) {
    var out = [];
    var w = p.w, h = w * hu.alto / hu.ancho, x0 = p.x - w / 2, y0 = p.y - h;
    hu.formas.forEach(function (f) {
        if (f.tipo === 'poligono') {
          out.push({ t: 'p', pts: f.puntos.map(function (q) { return [x0 + q[0] * w, y0 + q[1] * h]; }) });
        } else {
          var a = x0 + f.caja[0] * w, b = y0 + f.caja[1] * h, c = x0 + f.caja[2] * w, d = y0 + f.caja[3] * h;
          out.push(f.tipo === 'elipse' ? { t: 'e', cx: (a + c) / 2, cy: (b + d) / 2, rx: (c - a) / 2, ry: (d - b) / 2 } : { t: 'r', x0: a, y0: b, x1: c, y1: d });
        }
    });
    return out;
  }
  function inShape(o, x, y) {
    if (o.t === 'e') { var u = (x - o.cx) / o.rx, v = (y - o.cy) / o.ry; return u * u + v * v <= 1; }
    if (o.t === 'r') return x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1;
    var inside = false, P = o.pts;
    for (var i = 0, j = P.length - 1; i < P.length; j = i++) {
      if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) inside = !inside;
    }
    return inside;
  }
  // ¿Los pies de un personaje en (x, y) pisan algún mueble? Cálculo exacto: se estira el dibujo en vertical
  // (factor FEET_RX / FEET_RY) para que el óvalo de los pies sea un círculo de radio FEET_RX.
  function segDist2(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    var qx = ax + t * dx - px, qy = ay + t * dy - py; return qx * qx + qy * qy;
  }
  function feetHit(o, x, fy, cs) {
    cs = cs || 1;
    var S = FEET_RX / FEET_RY, R = FEET_RX * cs, R2 = R * R;
    if (o.t === 'r') {
      var cx = Math.max(o.x0, Math.min(x, o.x1)), cy = Math.max(o.y0, Math.min(fy, o.y1));
      var dx = x - cx, dy = (fy - cy) * S; return dx * dx + dy * dy <= R2;
    }
    if (o.t === 'e') {   // óvalo agrandado con los pies (aproximación muy buena para óvalos)
      var u = (x - o.cx) / (o.rx + R), v = (fy - o.cy) / (o.ry + FEET_RY * cs); return u * u + v * v <= 1;
    }
    if (inShape(o, x, fy)) return true;
    var P = o.pts;
    for (var i = 0, j = P.length - 1; i < P.length; j = i++) {
      if (segDist2(x, fy * S, P[j][0], P[j][1] * S, P[i][0], P[i][1] * S) <= R2) return true;
    }
    return false;
  }
  MAP.hitsProp = function (x, y) {
    var O = MAP.obstacles; if (!O || !O.length) return false;
    var cs = MAP.charScale || 1, fy = y + FEET_DY * cs, RX = FEET_RX * cs, RY = FEET_RY * cs;
    for (var i = 0; i < O.length; i++) {
      var o = O[i];
      if (x + RX < o.bx0 || x - RX > o.bx1 || fy + RY < o.by0 || fy - RY > o.by1) continue;
      if (feetHit(o, x, fy, cs)) return true;
    }
    return false;
  };
  MAP.FEET_DY = FEET_DY;
  var SCALED = {};
  MAP.use = function (id) {
    var d = DEFS[id] || DEF_NAVE;
    if (MAP.id === d.id) return false;
    MAP.scale = SCALE[d.id] || 1;
    MAP.charScale = d.charScale || 1;
    MAP.base = d;
    load(SCALED[d.id] || (SCALED[d.id] = scaleDef(d, MAP.scale)));
    GW = Math.ceil(MAP.w / CELL) + 2; GH = Math.ceil(MAP.h / CELL) + 2; GRID = null; PG = null;
    return true;
  };
  // Dibuja con la geometría base (sin agrandar). El que llama ya ha escalado el lienzo por MAP.scale.
  MAP.withBase = function (fn) {
    var cur = SCALED[MAP.id], k = MAP.scale;
    if (k === 1 || !cur) return fn();
    load(MAP.base); MAP.scale = 1;
    try { return fn(); } finally { load(cur); MAP.scale = k; }
  };
  // ¿Es una de las dos naves? (se dibujan igual)
  MAP.isShip = function () { return MAP.id === 'nave' || MAP.id === 'nave2' || MAP.id === 'nave3'; };
  MAP.use('nave');

  root.NAVE_MAP = MAP;
  if (typeof module !== 'undefined') module.exports = MAP;
})(typeof window !== 'undefined' ? window : globalThis);
