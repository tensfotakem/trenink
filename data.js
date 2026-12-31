// Cviky (pohyb + technika) a tréninkový plán.
// Póza: p = pánev [x, y], th = náklon trupu ve stupních (0 stoj, 90 předklon, -90 leh na zádech),
// arm = směry nadloktí/předloktí (u, f) nebo cíl ruky (h, ht), foot = kotník. Přípona L = levá strana.
(function () {
  const seatFeet = { foot: [0.44, 0.08, 0.2] };
  const stand = { p: [0, 0.9], th: 3, foot: [0.02, 0.08, 0.13] };
  const kneel = { p: [0, 0.49], th: 6, foot: [-0.42, 0.07, 0.12], knee: [1, -0.6, 0], toe: [-1, 0, 0] };

  // dead bug
  const dbN = { p: [0, 0.14], th: -90, arm: { u: [0.05, 1, 0], f: [0, 1, 0] }, foot: [0.41, 0.56, 0.1], knee: [-0.6, 1, 0], toe: [0.2, 1, 0] };
  const upArm = dbN.arm, farArm = { u: [-1, 0.22, 0.05], f: [-1, 0.16, 0] }, farLeg = [0.8, 0.24, 0.1];
  // bird dog
  const bdArm = { h: [0.45, 0.035, 0.18], pole: [-1, 0, 0.2], hd: [1, -0.1, 0] };
  const bdN = { p: [0, 0.49], th: 75, arm: bdArm, foot: [-0.41, 0.07, 0.1], knee: [0.6, -1, 0], toe: [-1, 0, 0] };
  const bdReach = { u: [1, 0.12, 0.05], f: [1, 0.12, 0] }, bdLeg = [-0.8, 0.56, 0.1];

  const bridgeLow = { p: [0, 0.14], th: -90, foot: [0.37, 0.08, 0.13], knee: [0, 1, 0.1] };
  const bridgeTop = { p: [-0.083, 0.395], th: -125, head: -92, foot: [0.37, 0.08, 0.13], knee: [0, 1, 0.1] };
  const floorArm = { u: [1, -0.12, 0.3], f: [1, -0.04, 0.05] };
  const hipArm = { ht: [0.04, 0.17, 0.15], pole: [0, -0.2, 1] };
  const hang = { u: [0, -1, 0.1], f: [0.08, -1, 0.02] };
  const pushArm = { h: [0.47, 0.035, 0.25], pole: [-1, 0.2, 0.75], hd: [1, -0.05, 0] };
  const goblet = { ht: [0.36, 0.25, 0.045], pole: [0, -1, 0.35] };

  // přítah jednoruč: levé koleno a ruka na lavičce, pravá noha na zemi
  const oneArm = {
    p: [0, 0.89], th: 83, head: 72, foot: [0.0, 0.08, 0.17], footL: [-0.40, 0.505, 0.1], knee: [1, 0, 0.15], kneeL: [0.6, -1, 0], toeL: [-1, 0, 0],
    armL: { h: [0.47, 0.475, 0.17], pole: [-1, 0, 0.2], hd: [1, -0.08, 0] }
  };

  window.EX = {
    bench: {
      name: 'Tlak na rovné lavičce', target: 'Prsa, ramena, triceps', muscles: ['chest', 'delts', 'triceps'], palm: [1, 0, 0], db: 'pair', bench: 'back', flatback: 1, yaw: 40, pitch: 22,
      frames: [
        [{ p: [0, 0.58], th: -90, ...seatFeet, arm: { u: [0.05, 1, 0.08], f: [0, 1, -0.12] } }, 2.6],
        [{ p: [0, 0.58], th: -90, ...seatFeet, arm: { u: [0.5, -0.2, 0.8], f: [0, 1, 0] } }, 1.6]],
      cues: ['Lopatky stáhni k sobě a dolů, drž je tak celou sérii.', 'Lokty asi 45–60° od těla, ne kolmo do stran.', 'Dolů pomalu 2–3 sekundy, předloktí pořád svisle.'],
      watch: 'Nahoře lokty neprošlapuj natvrdo. Chodidla nech celou dobu na zemi.'
    },
    row: {
      name: 'Přítahy s oporou hrudníku', target: 'Záda, zadní ramena, biceps', muscles: ['back', 'biceps'], palm: 'med', db: 'pair', bench: 'prone', yaw: -28, pitch: 14,
      setup: 'Opěrku nastav asi na 35–45° a lehni si na ni hrudníkem.',
      frames: [
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.09, 0.26], arm: { u: [0.02, -1, 0.06], f: [0, -1, 0] } }, 1.5],
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.09, 0.26], arm: { u: [-0.9, -0.05, 0.35], f: [0.1, -1, -0.08] } }, 2.4]],
      cues: ['Hrudník drž přilepený k opěrce, spodní záda tak odpočívají.', 'Táhni lokty dozadu ke kyčlím, ne ruce nahoru.', 'Nahoře na vteřinu stiskni lopatky k sobě.'],
      watch: 'Nekrč ramena k uším a nezvedej hlavu, dívej se šikmo dolů.'
    },
    squat: {
      name: 'Dřep na lavičku', target: 'Stehna, hýždě', muscles: ['legs', 'glutes'], palm: [0.2, 0.3, -1], db: 'goblet', one: 1, bench: 'flat', benchBox: [-1.3, -0.2, 0.44], yaw: 42, pitch: 12,
      frames: [
        [{ ...stand, p: [0, 0.9], foot: [0.02, 0.08, 0.17], knee: [1, 0.2, 0.35], toe: [1, 0, 0.3], arm: goblet }, 2.6],
        [{ p: [-0.34, 0.56], th: 36, foot: [0.02, 0.08, 0.17], knee: [1, 0.2, 0.35], toe: [1, 0, 0.3], arm: goblet }, 1.6]],
      cues: ['Jednu činku drž svisle u hrudníku.', 'Zadek posílej dozadu, lavičky se jen lehce dotkni.', 'Kolena tlač ven ve směru špiček.'],
      watch: 'Záda drž rovná a nesedej si na lavičku celou vahou.'
    },
    lateral: {
      name: 'Upažování vsedě', target: 'Boční ramena', muscles: ['delts'], palm: 'med', db: 'pair', bench: 'back', yaw: 62, pitch: 10,
      setup: 'Opěrku nastav skoro svisle a opři si záda.',
      frames: [
        [{ p: [0, 0.57], th: -10, ...seatFeet, arm: { u: [0.02, -1, 0.16], f: [0.14, -1, 0.14] } }, 1.5],
        [{ p: [0, 0.57], th: -10, ...seatFeet, arm: { u: [0.2, -0.04, 1], f: [0.36, -0.04, 0.95] } }, 2.6]],
      cues: ['Lokty měj lehce pokrčené a nech je tak.', 'Zvedej jen do výšky ramen.', 'Veď pohyb loktem, ne zápěstím.'],
      watch: 'Když musíš švihat, vezmi lehčí činky.'
    },
    pushdown: {
      name: 'Stahování gumy na triceps', target: 'Triceps, šetrně k loktům', muscles: ['triceps'], palm: [-1, -1, 0], anchor: [0.78, 1.98], yaw: 10, pitch: 8,
      setup: 'Gumu ukotvi v horní části zavřených dveří.',
      frames: [
        [{ ...stand, th: 8, arm: { u: [0.02, -1, 0.08], f: [0.95, 0.12, -0.05] } }, 1.5],
        [{ ...stand, th: 8, arm: { u: [0.02, -1, 0.08], f: [0.14, -1, 0.04] } }, 2.8]],
      cues: ['Lokty drž u těla, hýbe se jen předloktí.', 'Dolů plynule, nahoru pomalu 3 sekundy.', 'Předloktí pouštěj jen lehce nad vodorovnou.'],
      watch: 'Lokty dole neprošlapuj. Když se ozvou, vezmi lehčí gumu nebo cvik přeskoč.'
    },
    deadbug: {
      name: 'Dead bug', target: 'Střed těla, stabilita zad', muscles: ['abs'], palm: [0, 0, -1], yaw: 12, pitch: 24,
      frames: [
        [dbN, 2.2], [{ ...dbN, arm: farArm, armL: upArm, footL: farLeg }, 1.8],
        [dbN, 2.2], [{ ...dbN, arm: upArm, armL: farArm, foot: farLeg, footL: dbN.foot }, 1.8]],
      cues: ['Spodní záda přitiskni k zemi a nepouštěj je.', 'Natahuj opačnou ruku a nohu zároveň.', 'S natažením pomalu vydechni.'],
      watch: 'Jakmile se bedra zvednou, natahuj nohu jen tak daleko, kam je udržíš dole.'
    },
    pulldown: {
      name: 'Stahování gumy shora vkleče', target: 'Široký sval zádový, biceps', muscles: ['back', 'biceps'], palm: [1, -0.4, 0], anchor: [0.8, 2.0], yaw: 18, pitch: 8,
      setup: 'Gumu ukotvi v horní části dveří, klekni si čelem k nim.',
      frames: [
        [{ ...kneel, arm: { u: [0.5, 0.85, 0.16], f: [0.55, 0.83, -0.05] } }, 1.6],
        [{ ...kneel, arm: { u: [-0.2, -0.9, 0.42], f: [0.42, 0.9, 0] } }, 2.6]],
      cues: ['Začni stažením ramen dolů, až pak ohýbej lokty.', 'Lokty táhni dolů k žebrům.', 'Nahoru pouštěj gumu pomalu a pod kontrolou.'],
      watch: 'Neprohýbej se v bedrech, břicho a hýždě měj zpevněné.'
    },
    incline: {
      name: 'Tlak na šikmé lavičce', target: 'Horní prsa, ramena', muscles: ['chest', 'delts', 'triceps'], palm: [1, 0, 0], db: 'pair', bench: 'back', yaw: 48, pitch: 14,
      setup: 'Opěrku nastav asi na 30°.',
      frames: [
        [{ p: [0, 0.57], th: -60, ...seatFeet, arm: { u: [0.05, 1, 0.08], f: [0, 1, -0.12] } }, 2.6],
        [{ p: [0, 0.57], th: -60, ...seatFeet, arm: { u: [0.26, -0.42, 0.85], f: [0, 1, 0] } }, 1.6]],
      cues: ['Lopatky stažené, hrudník vystrčený.', 'Činky spouštěj k horní části hrudníku.', 'Tlač svisle nahoru, ne dopředu.'],
      watch: 'Zadek i záda nech na lavičce, neprohýbej se kvůli dalšímu opakování.'
    },
    bridge: {
      name: 'Most s činkou', target: 'Hýždě, zadní stehna', muscles: ['glutes', 'hams'], palm: [0.2, -1, -0.3], db: 'hip', one: 1, yaw: 22, pitch: 14,
      frames: [[{ ...bridgeLow, arm: hipArm }, 1.7], [{ ...bridgeTop, arm: hipArm }, 2.4]],
      cues: ['Činku si polož na boky a přidržuj ji.', 'Tlač přes paty, nahoře stiskni hýždě.', 'Skonči, když jsou ramena, boky a kolena v přímce.'],
      watch: 'Zvedej se hýžděmi, ne prohnutím v bedrech.'
    },
    facepull: {
      name: 'Přítahy gumy k obličeji', target: 'Zadní ramena, mezi lopatkami', muscles: ['back', 'delts'], palm: [1, -1, 0], anchor: [1.2, 1.5], yaw: -40, pitch: 10,
      setup: 'Gumu ukotvi ve dveřích ve výšce obličeje.',
      frames: [
        [{ ...stand, arm: { u: [1, 0.08, 0.05], f: [1, 0.08, -0.1] } }, 1.6],
        [{ ...stand, arm: { u: [-0.12, 0.08, 1], f: [0.25, 0.75, -0.5] } }, 2.6]],
      cues: ['Táhni ruce k uším, lokty vysoko do stran.', 'Na konci stiskni lopatky a vydrž vteřinu.', 'Vracej se pomalu, guma tě nesmí utrhnout.'],
      watch: 'Nezaklánej se. Skvělý cvik proti hrbení u počítače.'
    },
    hammer: {
      name: 'Kladivový zdvih vsedě', target: 'Biceps, předloktí', muscles: ['biceps', 'forearm'], palm: 'med', db: 'pair', bench: 'back', yaw: 40, pitch: 10,
      setup: 'Opěrku nastav skoro svisle a opři si záda.',
      frames: [
        [{ p: [0, 0.57], th: -10, ...seatFeet, arm: { u: [0, -1, 0.12], f: [0.12, -1, 0.05] } }, 1.5],
        [{ p: [0, 0.57], th: -10, ...seatFeet, arm: { u: [0.04, -1, 0.12], f: [0.6, 0.8, -0.03] } }, 2.6]],
      cues: ['Palce míří celou dobu nahoru.', 'Lokty nech u těla, neputují dopředu.', 'Dolů pomalu, tam se dělá půlka práce.'],
      watch: 'Zápěstí drž rovné. Neutrální úchop bývá k loktům šetrnější.'
    },
    birddog: {
      name: 'Bird dog', target: 'Spodní záda, hýždě, střed těla', muscles: ['abs', 'glutes', 'back'], palm: [0, -1, 0], yaw: 18, pitch: 14,
      frames: [
        [bdN, 2.0], [{ ...bdN, arm: bdReach, armL: bdArm, footL: bdLeg }, 2.0],
        [bdN, 2.0], [{ ...bdN, arm: bdArm, armL: bdReach, foot: bdLeg, footL: bdN.foot }, 2.0]],
      cues: ['Ruce pod rameny, kolena pod boky.', 'Natáhni opačnou ruku a nohu do dálky, ne do výšky.', 'V natažení vydrž 2 vteřiny.'],
      watch: 'Boky nech rovně, jako bys měl na zádech sklenici vody.'
    },
    fly: {
      name: 'Rozpažky na rovné lavičce', target: 'Prsa', muscles: ['chest'], palm: [0, 0.8, -1], db: 'pair', bench: 'back', flatback: 1, yaw: 48, pitch: 24,
      frames: [
        [{ p: [0, 0.58], th: -90, ...seatFeet, arm: { u: [0.05, 1, 0.12], f: [0, 1, -0.16] } }, 3.0],
        [{ p: [0, 0.58], th: -90, ...seatFeet, arm: { u: [0.25, -0.02, 1], f: [0.12, 0.5, 0.9] } }, 1.8]],
      cues: ['Lokty měj mírně pokrčené a úhel neměň.', 'Spouštěj 3 sekundy, jen dokud cítíš příjemný tah v prsou.', 'Nahoru jako bys objímal strom.'],
      watch: 'Ber lehčí činky než na tlaky. Níž než do úrovně ramen nechoď.'
    },
    neutral: {
      name: 'Tlak s dlaněmi k sobě', target: 'Prsa, triceps, šetrné k ramenům', muscles: ['chest', 'triceps'], palm: [0, 0, -1], db: 'pair', bench: 'back', flatback: 1, yaw: 40, pitch: 20,
      frames: [
        [{ p: [0, 0.58], th: -90, ...seatFeet, arm: { u: [0.05, 1, 0.04], f: [0, 1, -0.06] } }, 2.6],
        [{ p: [0, 0.58], th: -90, ...seatFeet, arm: { u: [0.85, -0.25, 0.25], f: [0, 1, 0] } }, 1.6]],
      cues: ['Dlaně míří celou dobu k sobě.', 'Lokty veď blízko u těla.', 'Dolů pomalu, nahoru plynule.'],
      watch: 'Zápěstí drž rovně nad loktem.'
    },
    incfly: {
      name: 'Rozpažky na šikmé lavičce', target: 'Horní prsa', muscles: ['chest'], palm: [0, 0.8, -1], db: 'pair', bench: 'back', yaw: 50, pitch: 16,
      setup: 'Opěrku nastav asi na 30°.',
      frames: [
        [{ p: [0, 0.57], th: -60, ...seatFeet, arm: { u: [0.05, 1, 0.12], f: [0, 1, -0.16] } }, 3.0],
        [{ p: [0, 0.57], th: -60, ...seatFeet, arm: { u: [0.15, 0, 1], f: [0.1, 0.5, 0.9] } }, 1.8]],
      cues: ['Lokty mírně pokrčené, úhel neměň.', 'Spouštěj 3 sekundy do příjemného tahu.', 'Nahoře stiskni prsa, činky o sebe netluč.'],
      watch: 'Níž než do úrovně ramen nechoď.'
    },
    bandpress: {
      name: 'Tlak s gumou vstoje', target: 'Prsa, triceps', muscles: ['chest', 'triceps'], palm: [0, -1, 0], anchor: [-0.95, 1.35], yaw: 38, pitch: 10,
      setup: 'Gumu ukotvi ve dveřích ve výšce hrudníku a postav se k nim zády.',
      frames: [
        [{ p: [0.02, 0.86], th: 7, foot: [0.22, 0.08, 0.11], footL: [-0.24, 0.10, 0.11], arm: { u: [-0.45, -0.5, 0.74], f: [1, 0.08, -0.12] } }, 1.5],
        [{ p: [0.02, 0.86], th: 7, foot: [0.22, 0.08, 0.11], footL: [-0.24, 0.10, 0.11], arm: { u: [1, -0.05, 0.04], f: [1, 0, -0.12] } }, 2.6]],
      cues: ['Jedna noha vpředu, břicho zpevněné.', 'Tlač dopředu a ruce sbližuj k sobě.', 'Vracej se pomalu, guma tě nesmí táhnout.'],
      watch: 'Neprohýbej se v bedrech. Lokty vpředu neprošlapuj.'
    },
    inccurl: {
      name: 'Bicepsový zdvih na šikmé lavičce', target: 'Biceps v protažení', muscles: ['biceps'], palm: 'front', db: 'pair', bench: 'back', yaw: 42, pitch: 12,
      setup: 'Opěrku nastav asi na 50°, paže nech volně viset.',
      frames: [
        [{ p: [0, 0.57], th: -42, ...seatFeet, arm: { u: [-0.04, -1, 0.10], f: [0.10, -1, 0.05] } }, 1.5],
        [{ p: [0, 0.57], th: -42, ...seatFeet, arm: { u: [0.04, -1, 0.10], f: [0.62, 0.78, 0.02] } }, 2.8]],
      cues: ['Paže visí svisle dolů, lokty se nehýbou.', 'Dlaně otoč nahoru.', 'Dolů 3 sekundy, biceps se pěkně protáhne.'],
      watch: 'Ber o něco lehčí činky než vsedě. Ramena nech opřená.'
    },
    bandcurl: {
      name: 'Bicepsový zdvih s gumou', target: 'Biceps', muscles: ['biceps'], palm: 'front', anchor: [0.95, 0.12], yaw: 24, pitch: 10,
      setup: 'Gumu ukotvi dole ve dveřích a postav se čelem k nim.',
      frames: [
        [{ ...stand, th: 0, arm: { u: [0, -1, 0.08], f: [0.22, -1, 0.03] } }, 1.5],
        [{ ...stand, th: 0, arm: { u: [0.03, -1, 0.08], f: [0.5, 0.85, 0] } }, 2.6]],
      cues: ['Lokty drž u těla.', 'Nahoře na vteřinu stiskni biceps.', 'Dolů pomalu, gumu nepouštěj.'],
      watch: 'Nezaklánej se. Když musíš, ustup blíž ke dveřím.'
    },
    onearm: {
      name: 'Přítah jednoruč v opoře', target: 'Široký sval zádový, biceps', muscles: ['back', 'biceps'], palm: 'med', palmL: [0, -1, 0], db: 'right', one: 1, bench: 'flat', benchBox: [-0.62, 0.72, 0.44, -0.14], yaw: 18, pitch: 12,
      setup: 'Opři se o lavičku rukou a kolenem stejné strany.',
      frames: [
        [{ ...oneArm, arm: { u: [0.04, -1, 0.02], f: [0, -1, 0] } }, 1.5],
        [{ ...oneArm, arm: { u: [-0.93, 0.02, 0.22], f: [0.02, -1, 0] } }, 2.6]],
      cues: ['Záda rovná, opřená ruka pod ramenem.', 'Táhni loket ke kyčli, ne do strany.', 'Dolů pomalu, až se záda protáhnou.'],
      watch: 'Trup nevytáčej. Opora šetří spodní záda, tak se do ní opři.'
    },
    reardelt: {
      name: 'Upažování v opoře hrudníku', target: 'Zadní ramena', muscles: ['delts'], palm: [0, -1, -0.3], db: 'pair', bench: 'prone', yaw: -35, pitch: 16,
      setup: 'Opěrku nastav asi na 35–45° a lehni si na ni hrudníkem.',
      frames: [
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.09, 0.26], arm: { u: [0.04, -1, 0.10], f: [0.02, -1, 0.06] } }, 1.5],
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.09, 0.26], arm: { u: [0.10, 0.02, 1], f: [0.16, -0.06, 1] } }, 2.6]],
      cues: ['Lokty lehce pokrčené.', 'Zvedej do stran, ne dozadu.', 'Hrudník nech přilepený k opěrce.'],
      watch: 'Stačí opravdu lehké činky, tady nejde o váhu.'
    },
    widerow: {
      name: 'Přítahy s lokty od těla', target: 'Horní záda, zadní ramena, biceps', muscles: ['back', 'delts'], palm: [-1, 0, 0], db: 'pair', bench: 'prone', yaw: -35, pitch: 16,
      setup: 'Opěrku nastav asi na 35–45° a lehni si na ni hrudníkem.',
      frames: [
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.09, 0.26], arm: { u: [0.03, -1, 0.08], f: [0, -1, 0.02] } }, 1.5],
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.09, 0.26], arm: { u: [-0.28, 0.06, 0.95], f: [0.04, -1, 0.04] } }, 2.6]],
      cues: ['Hřbety rukou míří dopředu.', 'Lokty táhni do stran a nahoru.', 'Nahoře stiskni lopatky k sobě.'],
      watch: 'Ber lehčí činky než u klasických přítahů. Ramena nekrč k uším.'
    },
    kickback: {
      name: 'Zanožování činek na triceps', target: 'Triceps, bez tahu za hlavou', muscles: ['triceps'], palm: 'med', db: 'pair', bench: 'prone', yaw: -20, pitch: 12,
      setup: 'Opěrku nastav asi na 35–45° a lehni si na ni hrudníkem.',
      frames: [
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.09, 0.26], arm: { u: [-0.88, -0.36, 0.20], f: [0.12, -1, 0] } }, 1.6],
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.09, 0.26], arm: { u: [-0.88, -0.36, 0.20], f: [-0.90, -0.42, 0.04] } }, 2.8]],
      cues: ['Lokty drž u těla a nehýbej s nimi.', 'Natahuj plynule, bez švihu.', 'Zpátky pomalu 3 sekundy.'],
      watch: 'Stačí lehké činky. Lokty nahoře neprošlapuj, a když se ozvou, cvik ukonči.'
    },
    straightarm: {
      name: 'Stahování gumy s rovnými pažemi', target: 'Široký sval zádový', muscles: ['back'], palm: [-0.3, -1, 0], anchor: [0.95, 1.98], yaw: 14, pitch: 8,
      setup: 'Gumu ukotvi v horní části dveří a o krok ustup.',
      frames: [
        [{ ...stand, th: 14, arm: { u: [0.9, 0.42, 0.06], f: [0.93, 0.35, -0.02] } }, 1.6],
        [{ ...stand, th: 14, arm: { u: [0.02, -1, 0.12], f: [0.16, -1, 0.04] } }, 2.8]],
      cues: ['Paže skoro natažené, lokty se neohýbají.', 'Stahuj obloukem až ke stehnům.', 'Nahoru pouštěj pomalu.'],
      watch: 'Loktů se to téměř netýká, práci cítíš pod podpažím.'
    },
    ropedown: {
      name: 'Triceps s gumou, dlaně k sobě', target: 'Triceps, šetrně k loktům', muscles: ['triceps'], palm: 'med', anchor: [0.78, 1.98], yaw: 10, pitch: 8,
      setup: 'Gumu ukotvi v horní části zavřených dveří.',
      frames: [
        [{ ...stand, th: 8, arm: { u: [0.02, -1, 0.08], f: [0.95, 0.12, -0.05] } }, 1.5],
        [{ ...stand, th: 8, arm: { u: [0.02, -1, 0.08], f: [0.14, -1, 0.12] } }, 2.8]],
      cues: ['Dlaně míří k sobě, palce nahoru.', 'Dole ruce lehce roztáhni od sebe.', 'Nahoru pomalu 3 sekundy.'],
      watch: 'Lokty dole neprošlapuj. Když se ozvou, cvik ukonči.'
    },
    bandrow: {
      name: 'Přítahy gumy vsedě', target: 'Střed zad, biceps', muscles: ['back', 'biceps'], palm: [0, -1, 0], anchor: [1.35, 0.98], bench: 'flat', benchBox: [-0.95, 0.16, 0.455], yaw: -15, pitch: 12,
      setup: 'Gumu ukotvi ve dveřích ve výšce břicha, sedni si čelem k nim.',
      frames: [
        [{ p: [0, 0.57], th: 2, foot: [0.46, 0.08, 0.17], arm: { u: [1, -0.3, 0.04], f: [1, -0.12, -0.04] } }, 1.5],
        [{ p: [0, 0.57], th: -2, foot: [0.46, 0.08, 0.17], arm: { u: [-0.68, -0.72, 0.26], f: [1, 0.05, -0.05] } }, 2.6]],
      cues: ['Seď vzpřímeně, hrudník ven.', 'Lokty táhni podél těla dozadu.', 'Vpředu nech lopatky vyjet, ale nehrb se.'],
      watch: 'Trup se nehoupe, pracují jen ruce a lopatky.'
    },
    lunge: {
      name: 'Výpad na místě', target: 'Stehna, hýždě', muscles: ['legs', 'glutes'], palm: 'med', db: 'pair', yaw: 22, pitch: 10,
      frames: [
        [{ p: [0, 0.83], th: 4, foot: [0.32, 0.08, 0.1], footL: [-0.42, 0.17, 0.1], kneeL: [1, -0.8, 0], toeL: [0.55, -0.6, 0], arm: hang }, 2.4],
        [{ p: [-0.02, 0.52], th: 8, foot: [0.32, 0.08, 0.1], footL: [-0.42, 0.17, 0.1], kneeL: [1, -0.8, 0], toeL: [0.55, -0.6, 0], arm: hang }, 1.6]],
      cues: ['Udělej dlouhý krok a nohy už nepřesouvej.', 'Klesej svisle dolů, zadní koleno míří k zemi.', 'Zvedej se přes patu přední nohy.'],
      watch: 'Přední koleno se nesmí bortit dovnitř. Klidně se jednou rukou přidržuj.'
    },
    pushup: {
      name: 'Kliky', target: 'Prsa, triceps, střed těla', muscles: ['chest', 'triceps', 'abs'], palm: [0, -1, 0], yaw: 28, pitch: 14,
      frames: [
        [{ p: [0, 0.427], th: 68.3, foot: [-0.77, 0.12, 0.08], knee: [0, -1, 0], toe: [0.35, -0.8, 0], arm: pushArm }, 2.6],
        [{ p: [0.056, 0.20], th: 85, foot: [-0.77, 0.12, 0.08], knee: [0, -1, 0], toe: [0.35, -0.8, 0], arm: pushArm }, 1.6]],
      cues: ['Tělo je jedna rovná linka od hlavy k patám.', 'Lokty šikmo dozadu, asi 45° od těla.', 'Hrudník jde k zemi první, ne boky.'],
      watch: 'Moc těžké nebo tě tlačí lokty? Opři ruce o lavičku.'
    },
    curl: {
      name: 'Bicepsový zdvih vsedě', target: 'Biceps', muscles: ['biceps'], palm: 'front', db: 'pair', bench: 'back', yaw: 40, pitch: 10,
      setup: 'Opěrku nastav asi na 70°.',
      frames: [
        [{ p: [0, 0.57], th: -18, ...seatFeet, arm: { u: [-0.04, -1, 0.12], f: [0.14, -1, 0.06] } }, 1.5],
        [{ p: [0, 0.57], th: -18, ...seatFeet, arm: { u: [0.02, -1, 0.12], f: [0.6, 0.8, 0.02] } }, 2.6]],
      cues: ['Dlaně míří nahoru.', 'Lokty zůstávají na místě.', 'Dole ruku skoro natáhni, ale nepovol ji úplně.'],
      watch: 'Bez houpání. Poslední opakování má vypadat stejně jako první.'
    },
    plank: {
      name: 'Plank na předloktí', target: 'Střed těla', muscles: ['abs'], palm: [0, -1, 0], yaw: 22, pitch: 14,
      frames: [
        [{ p: [0.049, 0.262], th: 80.6, foot: [-0.77, 0.12, 0.08], knee: [0, -1, 0], toe: [0.35, -0.8, 0], arm: { u: [0, -1, 0], f: [1, -0.02, -0.15] } }, 1.8],
        [{ p: [0.049, 0.272], th: 81, foot: [-0.77, 0.12, 0.08], knee: [0, -1, 0], toe: [0.35, -0.8, 0], arm: { u: [0, -1, 0], f: [1, -0.02, -0.15] } }, 1.8]],
      cues: ['Lokty přesně pod rameny.', 'Stiskni hýždě a podsaď pánev.', 'Normálně dýchej.'],
      watch: 'Když se propadnou bedra, série končí, i kdyby čas ještě běžel.'
    },
    pullapart: {
      name: 'Roztahování gumy', target: 'Rozehřátí ramen a lopatek', muscles: ['back', 'delts'], palm: [0, -1, 0], pullband: 1, yaw: 48, pitch: 14,
      frames: [
        [{ ...stand, arm: { u: [1, -0.05, 0.02], f: [1, 0, 0] } }, 1.5],
        [{ ...stand, arm: { u: [0.08, -0.05, 1], f: [0.14, 0, 1] } }, 2.0]],
      cues: ['Lehká guma, ruce ve výšce ramen.', 'Roztáhni ji až k hrudníku.', 'Plynule, bez trhání.'],
      watch: 'Ramena drž dole, ne u uší.'
    },
    warmbridge: {
      name: 'Most bez zátěže', target: 'Probuzení hýždí a zad', muscles: ['glutes'], palm: [0, -1, 0], yaw: 22, pitch: 14,
      frames: [[{ ...bridgeLow, arm: floorArm }, 1.6], [{ ...bridgeTop, arm: floorArm }, 2.2]],
      cues: ['Chodidla blízko zadku.', 'Zvedni boky a nahoře stiskni hýždě.', 'Dolů pokládej záda pomalu.'],
      watch: 'Dělej to lehce, tohle je rozcvička.'
    }
  };

  // Které svaly cvik opravdu unaví; podle toho se počítá regenerace.
  const LOAD = {
    'chest triceps': 'bench neutral incline bandpress pushup', chest: 'fly incfly', 'back biceps': 'row onearm widerow pulldown bandrow', back: 'straightarm',
    biceps: 'curl hammer inccurl bandcurl', triceps: 'pushdown ropedown kickback', delts: 'lateral reardelt facepull', legs: 'squat lunge bridge'
  };
  for (const m in LOAD) for (const id of LOAD[m].split(' ')) EX[id].load = m.split(' ');

  // Startovní zátěž: kg na jednu činku (váha asi na 10 opakování), nebo síla gumy 0–2.
  const START = {
    bench: { kg: 14 }, neutral: { kg: 14 }, incline: { kg: 12 }, fly: { kg: 6 }, incfly: { kg: 6 }, row: { kg: 12 }, onearm: { kg: 16 }, curl: { kg: 8 }, hammer: { kg: 8 }, inccurl: { kg: 6 }, widerow: { kg: 8 }, kickback: { kg: 4 },
    lateral: { kg: 4 }, reardelt: { kg: 4 }, squat: { kg: 14 }, lunge: { kg: 6 }, bridge: { kg: 16 },
    bandpress: { band: 1 }, pulldown: { band: 1 }, bandrow: { band: 1 }, straightarm: { band: 0 }, facepull: { band: 0 }, bandcurl: { band: 1 }, pushdown: { band: 0 }, ropedown: { band: 0 }
  };
  // Týdny: [série, od, do] pro hlavní (M), doplňkové (I) a nožní (L) cviky, kliky (P) a střed těla (C); f = násobek váhy.
  const WEEKS = [
    { name: 'Základ', note: 'Technika a klidné tempo', f: 1, M: [3, 10, 12], I: [3, 12, 14], L: [2, 10, 12], P: [3, 8, 10], C: [2, 8, 10], s: 25 },
    { name: 'Objem', note: 'Víc sérií a opakování', f: 0.9, M: [4, 12, 14], I: [3, 15, 17], L: [2, 12, 14], P: [3, 10, 12], C: [2, 10, 12], s: 30 },
    { name: 'Síla', note: 'Těžší činky, méně opakování', f: 1.15, M: [4, 6, 8], I: [3, 10, 12], L: [2, 8, 10], P: [3, 12, 14], C: [2, 8, 10], s: 35 },
    { name: 'Odlehčení', note: 'Lehčí týden, svaly doženou růst', f: 0.8, M: [2, 10, 10], I: [2, 12, 12], L: [2, 10, 10], P: [2, 8, 8], C: [2, 8, 8], s: 25, easy: 1 }
  ];
  const DAYS = {
    A: ['Prsa a triceps', ['bench incfly pushup pushdown deadbug', 'incline fly pushup kickback plank', 'bench neutral incfly pushdown deadbug', 'neutral fly pushup pushdown deadbug']],
    B: ['Záda a biceps', ['onearm widerow curl hammer plank', 'row onearm inccurl curl deadbug', 'onearm row curl hammer plank', 'row widerow curl hammer birddog']],
    C: ['Prsa a ruce', ['incline fly inccurl kickback hammer', 'neutral pushup incfly hammer pushdown', 'incline pushup inccurl kickback curl', 'bench incfly inccurl kickback']],
    D: ['Ramena, nohy a střed těla', ['squat lateral reardelt bridge birddog', 'lunge lateral reardelt bridge birddog', 'squat reardelt lateral lunge plank', 'bridge reardelt lateral birddog']]
  };
  const TYPE = { M: 'bench neutral incline row onearm', L: 'squat lunge bridge', P: 'pushup', C: 'deadbug birddog plank' };
  const typeOf = id => Object.keys(TYPE).find(k => TYPE[k].split(' ').includes(id)) || 'I';
  const REST = { M: 100, I: 60, L: 75, P: 75, C: 45 };
  const warm = [
    { id: 'pullapart', sets: 1, lo: 15, hi: 15, rest: 15, band: 0, warm: 1 },
    { id: 'warmbridge', sets: 1, lo: 12, hi: 12, rest: 30, warm: 1 }
  ];
  // Klíče '1A' až '4D' jdou po sobě tak, jak se cvičí.
  window.PLAN = {};
  WEEKS.forEach((w, i) => {
    for (const d in DAYS) {
      const items = DAYS[d][1][i].split(' ').map((id, n) => {
        const k = typeOf(id), [sets, lo, hi] = w[k], it = { id, sets, lo, hi, rest: REST[k], f: w.f, ...START[id] };
        if (w.easy) it.easy = 1;
        if (n === 0 && it.kg) it.prep = 1;
        if (id === 'onearm' || id === 'lunge' || id === 'deadbug' || id === 'birddog') it.side = 1;
        if (id === 'plank') Object.assign(it, { sec: 1, lo: w.s, hi: w.s + 10 });
        return it;
      });
      PLAN[i + 1 + d] = { title: DAYS[d][0], week: i + 1, letter: d, items: [...warm, ...items] };
    }
  });
  window.WEEKS = WEEKS;
  window.BANDS = ['Lehká', 'Střední', 'Silná'];
})();
