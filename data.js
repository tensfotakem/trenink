// Cviky (pohyb + technika) a tréninkový plán.
// Póza: p = pánev [x, y], th = náklon trupu ve stupních (0 stoj, 90 předklon, -90 leh na zádech),
// arm = směry nadloktí/předloktí (u, f) nebo cíl ruky (h, ht), foot = kotník. Přípona L = levá strana.
(function () {
  const seatFeet = { foot: [0.44, 0.08, 0.2] };
  const stand = { p: [0, 0.9], th: 3, foot: [0.02, 0.08, 0.13] };
  const kneel = { p: [0, 0.474], th: 6, foot: [-0.42, 0.034, 0.12], knee: [1, -0.6, 0], toe: [-1, 0, 0] };

  // dead bug
  const dbN = { p: [0, 0.087], th: -90, head: -107, arm: { u: [0.05, 1, 0], f: [0, 1, 0] }, foot: [0.41, 0.507, 0.1], knee: [-0.6, 1, 0], toe: [0.2, 1, 0] };
  const upArm = dbN.arm, farArm = { u: [-1, 0.22, 0.05], f: [-1, 0.16, 0] }, farLeg = [0.8, 0.20, 0.1];
  // bird dog
  const bdArm = { h: [0.45, 0.037, 0.18], pole: [-1, 0, 0.2], hd: [1, -0.07, 0] };
  const bdN = { p: [0, 0.472], th: 75, arm: bdArm, foot: [-0.41, 0.034, 0.1], knee: [0.6, -1, 0], toe: [-1, 0, 0] };
  const bdReach = { u: [1, 0.12, 0.05], f: [1, 0.12, 0] }, bdLeg = [-0.8, 0.56, 0.1];

  const bridgeLow = { p: [0, 0.092], th: -90, head: -107, foot: [0.37, 0.08, 0.13], knee: [0, 1, 0.1] };
  const bridgeTop = { p: [-0.083, 0.395], th: -125, head: -101, foot: [0.37, 0.08, 0.13], knee: [0, 1, 0.1] };
  const floorArm = { h: [0.015, 0.03, 0.30], pole: [0, -0.3, 1], hd: [1, -0.03, 0.05] };
  const floorArmUp = { ...floorArm, pole: [0, -1, 0.7] };
  const hipArm = hd => ({ ht: [0.19, 0.212, 0.216], pole: [-0.3, -0.2, 1], hd });
  const hang = { u: [0, -1, 0.30], f: [0.06, -1, 0.20] };
  const pushArm = { h: [0.47, 0.035, 0.25], pole: [-1, 0.2, 0.75], hd: [1, -0.05, 0] };
  const goblet = th => ({ ht: [0.33, 0.25, 0.108], pole: [0, -1, 0.5], hd: [Math.sin((th + 23.5) * Math.PI / 180), Math.cos((th + 23.5) * Math.PI / 180), 0] });

  // přítah jednoruč: levé koleno a ruka na lavičce, pravá noha na zemi
  const oneArm = {
    p: [0, 0.911], th: 83, head: 72, foot: [0.0, 0.08, 0.17], footL: [-0.40, 0.474, 0.1], knee: [1, 0, 0.15], kneeL: [0.6, -1, 0], toeL: [-1, 0, 0],
    armL: { h: [0.47, 0.477, 0.17], pole: [-1, 0, 0.2], hd: [1, -0.08, 0] }
  };

  window.EX = {
    bench: {
      name: 'Tlak na rovné lavičce', target: 'Prsa, ramena, triceps', muscles: ['chest', 'delts', 'triceps'], palm: [1, 0, 0], db: 'pair', bench: 'back', flatback: 1, yaw: 40, pitch: 22,
      frames: [
        [{ p: [0, 0.58], th: -90, ...seatFeet, arm: { u: [0.05, 1, 0.08], f: [0, 1, -0.05] } }, 2.6],
        [{ p: [0, 0.58], th: -90, ...seatFeet, arm: { u: [0.5, -0.2, 0.8], f: [0, 1, 0] } }, 1.6]],
      cues: ['Lopatky stáhni k sobě a dolů, drž je tak celou sérii.', 'Lokty asi 45–60° od těla, ne kolmo do stran.', 'Dolů pomalu 2–3 sekundy, předloktí pořád svisle.'],
      watch: 'Nahoře lokty neprošlapuj natvrdo. Chodidla nech celou dobu na zemi.'
    },
    row: {
      name: 'Přítahy s oporou hrudníku', target: 'Záda, zadní ramena, biceps', muscles: ['back', 'biceps'], palm: 'med', db: 'pair', bench: 'prone', yaw: -28, pitch: 14,
      setup: 'Opěrku nastav asi na 35–45° a lehni si na ni hrudníkem.',
      frames: [
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.08, 0.26], arm: { u: [0.02, -1, 0.14], f: [0, -1, 0.06] } }, 1.5],
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.08, 0.26], arm: { u: [-0.9, -0.05, 0.35], f: [0.1, -1, -0.08] } }, 2.4]],
      cues: ['Hrudník drž přilepený k opěrce, spodní záda tak odpočívají.', 'Táhni lokty dozadu ke kyčlím, ne ruce nahoru.', 'Nahoře na vteřinu stiskni lopatky k sobě.'],
      watch: 'Nekrč ramena k uším a nezvedej hlavu, dívej se šikmo dolů.'
    },
    squat: {
      name: 'Dřep na lavičku', target: 'Stehna, hýždě', muscles: ['legs', 'glutes'], palm: [0, 0, -1], db: 'goblet', one: 1, bench: 'flat', benchBox: [-1.3, -0.2, 0.465], yaw: 42, pitch: 12,
      frames: [
        [{ ...stand, p: [0, 0.9], foot: [0.02, 0.08, 0.17], knee: [1, 0.2, 0.35], toe: [1, 0, 0.3], arm: goblet(3) }, 2.6],
        [{ p: [-0.34, 0.56], th: 36, foot: [0.02, 0.08, 0.17], knee: [1, 0.2, 0.35], toe: [1, 0, 0.3], arm: goblet(36) }, 1.6]],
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
        [{ ...stand, th: 8, arm: { u: [0.02, -1, 0.08], f: [0.44, -1, 0.06] } }, 2.8]],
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
        [{ p: [0, 0.57], th: -60, ...seatFeet, arm: { u: [0.05, 1, 0.08], f: [0, 1, -0.05] } }, 2.6],
        [{ p: [0, 0.57], th: -60, ...seatFeet, arm: { u: [0.26, -0.42, 0.85], f: [0, 1, 0] } }, 1.6]],
      cues: ['Lopatky stažené, hrudník vystrčený.', 'Činky spouštěj k horní části hrudníku.', 'Tlač svisle nahoru, ne dopředu.'],
      watch: 'Zadek i záda nech na lavičce, neprohýbej se kvůli dalšímu opakování.'
    },
    bridge: {
      name: 'Most s činkou', target: 'Hýždě, zadní stehna', muscles: ['glutes', 'hams'], palm: [0, 0, -1], db: 'hip', one: 1, yaw: 22, pitch: 14,
      frames: [[{ ...bridgeLow, arm: hipArm([1, -0.05, 0]) }, 1.7], [{ ...bridgeTop, arm: hipArm([0.9, 0.42, 0]) }, 2.4]],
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
        [{ p: [0, 0.57], th: -10, ...seatFeet, arm: { u: [0, -1, 0.22], f: [0.10, -1, 0.12] } }, 1.5],
        [{ p: [0, 0.57], th: -10, ...seatFeet, arm: { u: [0.04, -1, 0.20], f: [0.6, 0.8, 0.03] } }, 2.6]],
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
        [{ p: [0, 0.57], th: -42, ...seatFeet, arm: { u: [-0.10, -1, 0.26], f: [0.02, -1, 0.16] } }, 1.5],
        [{ p: [0, 0.57], th: -42, ...seatFeet, arm: { u: [-0.02, -1, 0.24], f: [0.62, 0.78, 0.06] } }, 2.8]],
      cues: ['Paže visí svisle dolů, lokty se nehýbou.', 'Dlaně otoč nahoru.', 'Dolů 3 sekundy, biceps se pěkně protáhne.'],
      watch: 'Ber o něco lehčí činky než vsedě. Ramena nech opřená.'
    },
    bandcurl: {
      name: 'Bicepsový zdvih s gumou', target: 'Biceps', muscles: ['biceps'], palm: 'front', anchor: [0.95, 0.12], yaw: 24, pitch: 10,
      setup: 'Gumu ukotvi dole ve dveřích a postav se čelem k nim.',
      frames: [
        [{ ...stand, th: 0, arm: { u: [0, -1, 0.08], f: [0.36, -1, 0.06] } }, 1.5],
        [{ ...stand, th: 0, arm: { u: [0.03, -1, 0.08], f: [0.5, 0.85, 0] } }, 2.6]],
      cues: ['Lokty drž u těla.', 'Nahoře na vteřinu stiskni biceps.', 'Dolů pomalu, gumu nepouštěj.'],
      watch: 'Nezaklánej se. Když musíš, ustup blíž ke dveřím.'
    },
    onearm: {
      name: 'Přítah jednoruč v opoře', target: 'Široký sval zádový, biceps', muscles: ['back', 'biceps'], palm: 'med', palmL: [0, -1, 0], db: 'right', one: 1, bench: 'flat', benchBox: [-0.62, 0.72, 0.44, -0.14], yaw: 18, pitch: 12,
      setup: 'Opři se o lavičku rukou a kolenem stejné strany.',
      frames: [
        [{ ...oneArm, arm: { u: [0.04, -1, 0.17], f: [0, -1, 0.10] } }, 1.5],
        [{ ...oneArm, arm: { u: [-0.93, 0.02, 0.27], f: [0.02, -1, 0.04] } }, 2.6]],
      cues: ['Záda rovná, opřená ruka pod ramenem.', 'Táhni loket ke kyčli, ne do strany.', 'Dolů pomalu, až se záda protáhnou.'],
      watch: 'Trup nevytáčej. Opora šetří spodní záda, tak se do ní opři.'
    },
    reardelt: {
      name: 'Upažování v opoře hrudníku', target: 'Zadní ramena', muscles: ['delts'], palm: [0, -1, -0.3], db: 'pair', bench: 'prone', yaw: -35, pitch: 16,
      setup: 'Opěrku nastav asi na 35–45° a lehni si na ni hrudníkem.',
      frames: [
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.08, 0.26], arm: { u: [0.04, -1, 0.10], f: [0.02, -1, 0.06] } }, 1.5],
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.08, 0.26], arm: { u: [0.10, 0.02, 1], f: [0.16, -0.06, 1] } }, 2.6]],
      cues: ['Lokty lehce pokrčené.', 'Zvedej do stran, ne dozadu.', 'Hrudník nech přilepený k opěrce.'],
      watch: 'Stačí opravdu lehké činky, tady nejde o váhu.'
    },
    widerow: {
      name: 'Přítahy s lokty od těla', target: 'Horní záda, zadní ramena, biceps', muscles: ['back', 'delts'], palm: [-1, 0, 0], db: 'pair', bench: 'prone', yaw: -35, pitch: 16,
      setup: 'Opěrku nastav asi na 35–45° a lehni si na ni hrudníkem.',
      frames: [
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.08, 0.26], arm: { u: [0.03, -1, 0.08], f: [0, -1, 0.02] } }, 1.5],
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.08, 0.26], arm: { u: [-0.28, 0.06, 0.95], f: [0.04, -1, 0.04] } }, 2.6]],
      cues: ['Hřbety rukou míří dopředu.', 'Lokty táhni do stran a nahoru.', 'Nahoře stiskni lopatky k sobě.'],
      watch: 'Ber lehčí činky než u klasických přítahů. Ramena nekrč k uším.'
    },
    kickback: {
      name: 'Zapažování činek na triceps', target: 'Triceps, bez tahu za hlavou', muscles: ['triceps'], palm: 'med', db: 'pair', bench: 'prone', yaw: -20, pitch: 12,
      setup: 'Opěrku nastav asi na 35–45° a lehni si na ni hrudníkem.',
      frames: [
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.08, 0.26], arm: { u: [-0.88, -0.36, 0.30], f: [0.12, -1, 0.10] } }, 1.6],
        [{ p: [0, 0.78], th: 55, foot: [-0.35, 0.08, 0.26], arm: { u: [-0.88, -0.36, 0.30], f: [-0.90, -0.42, 0.22] } }, 2.8]],
      cues: ['Lokty drž u těla a nehýbej s nimi.', 'Natahuj plynule, bez švihu.', 'Zpátky pomalu 3 sekundy.'],
      watch: 'Stačí lehké činky. Lokty nahoře neprošlapuj, a když se ozvou, cvik ukonči.'
    },
    straightarm: {
      name: 'Stahování gumy s rovnými pažemi', target: 'Široký sval zádový', muscles: ['back'], palm: [-0.3, -1, 0], anchor: [0.95, 1.98], yaw: 14, pitch: 8,
      setup: 'Gumu ukotvi v horní části dveří a o krok ustup.',
      frames: [
        [{ ...stand, th: 14, arm: { u: [0.9, 0.42, 0.06], f: [0.93, 0.35, -0.02] } }, 1.6],
        [{ ...stand, th: 14, arm: { u: [0.14, -1, 0.16], f: [0.28, -1, 0.08] } }, 2.8]],
      cues: ['Paže skoro natažené, lokty se neohýbají.', 'Stahuj obloukem až ke stehnům.', 'Nahoru pouštěj pomalu.'],
      watch: 'Loktů se to téměř netýká, práci cítíš pod podpažím.'
    },
    ropedown: {
      name: 'Triceps s gumou, dlaně k sobě', target: 'Triceps, šetrně k loktům', muscles: ['triceps'], palm: 'med', anchor: [0.78, 1.98], yaw: 10, pitch: 8,
      setup: 'Gumu ukotvi v horní části zavřených dveří.',
      frames: [
        [{ ...stand, th: 8, arm: { u: [0.02, -1, 0.08], f: [0.95, 0.12, -0.05] } }, 1.5],
        [{ ...stand, th: 8, arm: { u: [0.02, -1, 0.08], f: [0.30, -1, 0.14] } }, 2.8]],
      cues: ['Dlaně míří k sobě, palce nahoru.', 'Dole ruce lehce roztáhni od sebe.', 'Nahoru pomalu 3 sekundy.'],
      watch: 'Lokty dole neprošlapuj. Když se ozvou, cvik ukonči.'
    },
    bandrow: {
      name: 'Přítahy gumy vsedě', target: 'Střed zad, biceps', muscles: ['back', 'biceps'], palm: [0, -1, 0], anchor: [1.35, 0.98], bench: 'flat', benchBox: [-0.95, 0.16, 0.484], yaw: -15, pitch: 12,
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
        [{ p: [0, 0.409], th: 69.5, foot: [-0.77, 0.18, 0.08], knee: [0, -1, 0], toe: [0.35, -0.8, 0], arm: pushArm }, 2.6],
        [{ p: [0.056, 0.20], th: 85, foot: [-0.77, 0.18, 0.08], knee: [0, -1, 0], toe: [0.35, -0.8, 0], arm: pushArm }, 1.6]],
      cues: ['Tělo je jedna rovná linka od hlavy k patám.', 'Lokty šikmo dozadu, asi 45° od těla.', 'Hrudník jde k zemi první, ne boky.'],
      watch: 'Moc těžké nebo tě tlačí lokty? Opři ruce o lavičku.'
    },
    curl: {
      name: 'Bicepsový zdvih vsedě', target: 'Biceps', muscles: ['biceps'], palm: 'front', db: 'pair', bench: 'back', yaw: 40, pitch: 10,
      setup: 'Opěrku nastav asi na 70°.',
      frames: [
        [{ p: [0, 0.57], th: -18, ...seatFeet, arm: { u: [-0.10, -1, 0.34], f: [0.02, -1, 0.28] } }, 1.5],
        [{ p: [0, 0.57], th: -18, ...seatFeet, arm: { u: [0, -1, 0.28], f: [0.6, 0.8, 0.10] } }, 2.6]],
      cues: ['Dlaně míří nahoru.', 'Lokty zůstávají na místě.', 'Dole ruku skoro natáhni, ale nepovol ji úplně.'],
      watch: 'Bez houpání. Poslední opakování má vypadat stejně jako první.'
    },
    plank: {
      name: 'Plank na předloktí', target: 'Střed těla', muscles: ['abs'], palm: [0, -1, 0], yaw: 22, pitch: 14,
      frames: [
        [{ p: [0.049, 0.268], th: 80.6, foot: [-0.77, 0.18, 0.08], knee: [0, -1, 0], toe: [0.35, -0.8, 0], arm: { u: [0, -1, 0], f: [1, 0.02, -0.12], hd: [1, -0.03, -0.12] } }, 1.8],
        [{ p: [0.049, 0.271], th: 80.8, foot: [-0.77, 0.18, 0.08], knee: [0, -1, 0], toe: [0.35, -0.8, 0], arm: { u: [0, -1, 0], f: [1, 0.02, -0.12], hd: [1, -0.03, -0.12] } }, 1.8]],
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
      frames: [[{ ...bridgeLow, arm: floorArm }, 1.6], [{ ...bridgeTop, arm: floorArmUp }, 2.2]],
      cues: ['Chodidla blízko zadku.', 'Zvedni boky a nahoře stiskni hýždě.', 'Dolů pokládej záda pomalu.'],
      watch: 'Dělej to lehce, tohle je rozcvička.'
    }
  };

  // ---------- varianty cviků ----------
  const floor = { p: [0, 0.087], th: -90, head: -107, foot: [0.38, 0.08, 0.13], knee: [0, 1, 0.1] };
  const quad = (arm, foot) => ({ ...bdN, arm, armL: bdArm, ...(foot ? { foot } : {}) });
  const seat = { p: [0, 0.57], th: -10, ...seatFeet }, straight = { ...stand, th: 0 }, lap = { h: [0.27, 0.621, 0.125], pole: [-0.6, 0.1, 1], hd: [1, -0.05, 0] };
  const V = (name, target, muscles, paint, view, o, frames, cues, watch, setup) => ({ name, target, muscles: muscles.split(' '), paint: paint.split(' '), yaw: view[0], pitch: view[1], ...o, frames, cues, watch, ...(setup ? { setup } : {}) });
  const pr = h => ({ h, pole: [-1, 0.2, 0.75], hd: [1, -0.05, 0] });
  Object.assign(EX, {
    floorpress: V('Tlak na zemi', 'Prsa, triceps, šetrný k ramenům', 'chest delts triceps', 'chest deltF triceps', [40, 22], { palm: [1, 0, 0], db: 'pair' },
      [[{ ...floor, arm: { u: [0.05, 1, 0.08], f: [0, 1, -0.05] } }, 2.6], [{ ...floor, arm: { u: [0.5, -0.27, 0.8], f: [0, 1, 0] } }, 1.6]],
      ['Lež na zádech, kolena pokrčená.', 'Spouštěj, až se lokty lehce dotknou země.', 'Na vteřinu zastav a zatlač nahoru.'], 'Lokty o zem nebouchej, jen ji lízni.'),
    squeeze: V('Tlak se stlačenými činkami', 'Vnitřní prsa, triceps', 'chest triceps', 'chest triceps', [40, 24], { palm: [0, 0, -1], db: 'pair' },
      [[{ ...floor, arm: { h: [-0.43, 0.57, 0.102], pole: [0.5, -0.2, 1], hd: [0, 1, 0] } }, 2.6], [{ ...floor, arm: { h: [-0.35, 0.30, 0.102], pole: [0.5, -0.2, 1], hd: [0, 1, 0] } }, 1.8]],
      ['Činky drž vedle sebe a pořád je tlač k sobě.', 'Spouštěj pomalu k hrudníku.', 'Nahoru jdi, aniž bys povolil stisk.'], 'Ber lehčí činky než na běžný tlak, práci dělá stisk.'),
    inclinepush: V('Kliky o lavičku', 'Prsa, triceps, lehčí kliky', 'chest triceps abs', 'chest deltF triceps abs', [28, 12], { palm: [0, -1, 0], bench: 'cross', benchBox: [0.50, 0.44] },
      [[{ p: [-0.065, 0.704], th: 51, foot: [-0.70, 0.18, 0.08], knee: [0, -1, 0], toe: [0.5, -0.8, 0], arm: pr([0.43, 0.474, 0.24]) }, 2.6], [{ p: [0.063, 0.520], th: 66, foot: [-0.70, 0.18, 0.08], knee: [0, -1, 0], toe: [0.4, -0.8, 0], arm: pr([0.43, 0.474, 0.24]) }, 1.6]],
      ['Ruce na lavičce o něco šíř než ramena.', 'Tělo drž v jedné přímce.', 'Hrudník spouštěj k hraně lavičky.'], 'Lavička se nesmí hýbat, opři ji o zeď.', 'Místo lavičky poslouží i pevný stůl nebo gauč.'),
    kneepush: V('Kliky na kolenou', 'Prsa, triceps, lehčí kliky', 'chest triceps', 'chest deltF triceps', [28, 14], { palm: [0, -1, 0] },
      [[{ p: [-0.07, 0.312], th: 56.5, foot: [-0.79, 0.20, 0.08], knee: [0, -1, 0], toe: [-1, 0.25, 0], arm: pr([0.42, 0.035, 0.25]) }, 2.6], [{ p: [0.0, 0.186], th: 75.5, foot: [-0.79, 0.20, 0.08], knee: [0, -1, 0], toe: [-1, 0.25, 0], arm: pr([0.42, 0.035, 0.25]) }, 1.6]],
      ['Od kolen k hlavě drž rovnou linku.', 'Lokty šikmo dozadu, asi 45° od těla.', 'Hrudník jde k zemi první.'], 'Nevystrkuj zadek nahoru. Pod kolena si dej podložku.'),
    declinepush: V('Kliky s nohama na lavičce', 'Horní prsa, ramena, triceps', 'chest delts triceps abs', 'chest deltF triceps abs', [28, 14], { palm: [0, -1, 0], bench: 'cross', benchBox: [-0.80, 0.42] },
      [[{ p: [0.030, 0.600], th: 91.5, foot: [-0.80, 0.60, 0.08], knee: [0, -1, 0], toe: [0.35, -0.8, 0], arm: pr([0.50, 0.035, 0.25]) }, 2.6], [{ p: [0.005, 0.400], th: 104, foot: [-0.80, 0.60, 0.08], knee: [0, -1, 0], toe: [0.35, -0.8, 0], arm: pr([0.50, 0.035, 0.25]) }, 1.6]],
      ['Špičky opři o lavičku, ruce pod rameny.', 'Zpevni břicho, ať se neprohneš.', 'Dolů pomalu, nahoru plynule.'], 'Těžší než obyčejné kliky. Když se prohýbáš v bedrech, vrať se k nim.', 'Místo lavičky stačí gauč nebo pevná židle u zdi.'),
    closepush: V('Kliky s rukama u sebe', 'Triceps, vnitřní prsa', 'triceps chest', 'triceps chest deltF', [28, 14], { palm: [0, -1, 0] },
      [[{ ...EX.pushup.frames[0][0], arm: { h: [0.47, 0.035, 0.135], pole: [-1, 0.2, 0.3], hd: [1, -0.05, 0] } }, 2.6], [{ ...EX.pushup.frames[1][0], p: [0.050, 0.235], th: 82, arm: { h: [0.47, 0.035, 0.135], pole: [-1, 0.2, 0.3], hd: [1, -0.05, 0] } }, 1.6]],
      ['Ruce na šířku hrudníku, ne těsně u sebe.', 'Lokty veď podél těla.', 'Dolů jen tak hluboko, jak je to loktům příjemné.'], 'Cítíš loket? Přejdi na tlak na zemi nebo zapažování.'),
    floorfly: V('Rozpažky na zemi', 'Prsa, bezpečné pro ramena', 'chest', 'chest', [48, 24], { palm: [0, 0.8, -1], db: 'pair' },
      [[{ ...floor, arm: { u: [0.05, 1, 0.12], f: [0, 1, -0.10] } }, 3.0], [{ ...floor, arm: { u: [0.25, -0.24, 1], f: [0.10, 0.45, 0.9] } }, 1.8]],
      ['Lokty mírně pokrčené, úhel neměň.', 'Otevírej 3 sekundy, až se paže dotknou země.', 'Nahoře stiskni prsa.'], 'Zem tě sama zastaví, ramena se nepřetáhnou.'),
    lowfly: V('Předpažování podhmatem', 'Horní prsa, přední ramena', 'chest delts', 'chest deltF', [55, 8], { palm: [1, 1, 0], db: 'pair' },
      [[{ ...straight, arm: { u: [0.0, -1, 0.40], f: [0.06, -1, 0.34] } }, 1.5], [{ ...straight, arm: { u: [0.95, -0.02, 0.02], f: [0.95, 0.30, -0.02] } }, 2.6]],
      ['Dlaně míří dopředu a nahoru.', 'Zvedej obloukem dopředu a k sobě.', 'Nahoře stiskni horní prsa.'], 'Ber lehké činky a nezaklánej se.'),
    supportrow: V('Přítah s oporou o koleno', 'Široký sval zádový, biceps', 'back biceps', 'lats back biceps', [25, 10], { palm: 'med', palmL: [0, -1, 0], db: 'right', one: 1 },
      [[{ p: [0, 0.80], th: 58, head: 46, foot: [-0.34, 0.08, 0.14], footL: [0.32, 0.08, 0.12], knee: [1, 0.2, 0.1], toe: [1, 0, 0.25], toeL: [1, 0, 0], arm: { u: [0.04, -1, 0.14], f: [0, -1, 0.08] }, armL: { h: [0.34, 0.580, 0.13], pole: [-0.6, 0.2, 1], hd: [0.8, -0.6, 0] } }, 1.5],
        [{ p: [0, 0.80], th: 58, head: 46, foot: [-0.34, 0.08, 0.14], footL: [0.32, 0.08, 0.12], knee: [1, 0.2, 0.1], toe: [1, 0, 0.25], toeL: [1, 0, 0], arm: { u: [-0.93, -0.12, 0.26], f: [0.02, -1, 0.02] }, armL: { h: [0.34, 0.580, 0.13], pole: [-0.6, 0.2, 1], hd: [0.8, -0.6, 0] } }, 2.6]],
      ['Dlouhý krok, volnou rukou se opři nad koleno.', 'Táhni loket ke kyčli.', 'Dolů pomalu, až se záda protáhnou.'], 'Opora o koleno šetří bedra, nepouštěj ji. Trup nevytáčej.'),
    quadrow: V('Přítah vkleče na čtyřech', 'Široký sval zádový, střed těla', 'back biceps', 'lats back biceps', [22, 14], { palm: 'med', palmL: [0, -1, 0], db: 'right', one: 1 },
      [[quad({ h: [0.45, 0.185, 0.22], pole: [-1, 0, 0.3], hd: [0, -1, 0] }), 1.5], [quad({ u: [-0.92, -0.06, 0.30], f: [0.05, -1, 0.02] }), 2.6]],
      ['Kolena pod boky, opřená ruka pod ramenem.', 'Táhni loket ke kyčli.', 'Boky drž rovně, nevytáčej se.'], 'Pod kolena si dej podložku. Bedra drž v klidu.'),
    standcurl: V('Bicepsový zdvih ve stoje', 'Biceps', 'biceps', 'biceps', [40, 8], { palm: 'front', db: 'pair' },
      [[{ ...straight, arm: { u: [-0.04, -1, 0.38], f: [0.02, -1, 0.34] } }, 1.5], [{ ...straight, arm: { u: [0.02, -1, 0.30], f: [0.6, 0.8, 0.06] } }, 2.6]],
      ['Dlaně míří nahoru.', 'Lokty zůstávají u těla.', 'Dolů pomalu 3 sekundy.'], 'Nezaklánej se. Když se houpeš, vezmi lehčí činky.'),
    standhammer: V('Kladivový zdvih ve stoje', 'Biceps, předloktí', 'biceps forearm', 'biceps forearm', [40, 8], { palm: 'med', db: 'pair' },
      [[{ ...straight, arm: { u: [0, -1, 0.24], f: [0.06, -1, 0.20] } }, 1.5], [{ ...straight, arm: { u: [0.04, -1, 0.22], f: [0.6, 0.8, 0.03] } }, 2.6]],
      ['Palce míří celou dobu nahoru.', 'Lokty drž u těla.', 'Dolů pomalu, bez švihu.'], 'Neutrální úchop bývá k loktům nejšetrnější.'),
    crosscurl: V('Zdvih k opačnému rameni', 'Biceps, předloktí', 'biceps forearm', 'biceps forearm', [62, 8], { palm: 'med', db: 'pair' },
      (() => { const d = { u: [0, -1, 0.24], f: [0.06, -1, 0.20] }, t = { u: [0.22, -1, 0.16], f: [0.66, 0.60, -0.42] }; return [[{ ...straight, arm: d }, 1.3], [{ ...straight, arm: t, armL: d }, 2.2], [{ ...straight, arm: d }, 1.3], [{ ...straight, arm: d, armL: t }, 2.2]]; })(),
      ['Střídej ruce, palec míří nahoru.', 'Činku veď přes tělo k opačnému rameni.', 'Loket zůstává u žeber.'], 'Trup se nevytáčí, pracuje jen ruka.'),
    conccurl: V('Koncentrovaný zdvih', 'Biceps, vrchol svalu', 'biceps', 'biceps', [70, 12], { palm: 'front', palmL: [0, -1, 0], db: 'right', one: 1, bench: 'flat', benchBox: [-0.62, 0.10, 0.44] },
      (() => { const b = { p: [0, 0.538], th: 46, head: 32, foot: [0.40, 0.08, 0.36], knee: [1, 0.4, 0.55], toe: [1, 0, 0.45], armL: { h: [0.36, 0.583, 0.25], pole: [-0.4, 0.2, 1], hd: [0.9, -0.3, 0.1] } }; return [[{ ...b, arm: { u: [-0.05, -1, 0.11], f: [0.16, -1, -0.22] } }, 1.5], [{ ...b, arm: { u: [-0.05, -1, 0.09], f: [0.80, 0.34, -0.40] } }, 2.8]]; })(),
      ['Loket opři o vnitřní stranu stehna.', 'Zvedej jen předloktí.', 'Nahoře na vteřinu stiskni biceps.'], 'Loket se od stehna neodlepuje.', 'Sedni si na kraj lavičky, židle nebo postele, nohy široko.'),
    spider: V('Zdvih s oporou hrudníku', 'Biceps bez švihu', 'biceps', 'biceps', [-28, 14], { palm: 'front', db: 'pair', bench: 'prone' },
      [[{ ...EX.row.frames[0][0], arm: { u: [0.06, -1, 0.12], f: [0.08, -1, 0.10] } }, 1.5], [{ ...EX.row.frames[0][0], arm: { u: [0.08, -1, 0.12], f: [0.85, 0.50, 0.04] } }, 2.8]],
      ['Paže visí svisle dolů.', 'Zvedej jen předloktí.', 'Dolů 3 sekundy.'], 'Ber lehčí činky, švih tu nepomůže.', 'Opěrku nastav asi na 35–45° a lehni si na ni hrudníkem.'),
    floorclose: V('Tricepsový tlak na zemi', 'Triceps, šetrný k loktům', 'triceps chest', 'triceps', [40, 22], { palm: [0, 0, -1], db: 'pair' },
      [[{ ...floor, arm: { u: [0.05, 1, 0.04], f: [0, 1, 0] } }, 2.6], [{ ...floor, arm: { u: [0.92, -0.27, 0.28], f: [0, 1, 0] } }, 1.6]],
      ['Dlaně míří k sobě.', 'Lokty veď těsně podél žeber.', 'Nahoru tlač tricepsem, ne rameny.'], 'Lokty nahoře neprošlapuj natvrdo.'),
    quadkick: V('Zapažování vkleče na čtyřech', 'Triceps, bez lavičky', 'triceps', 'triceps', [22, 14], { palm: 'med', palmL: [0, -1, 0], db: 'right', one: 1 },
      [[quad({ u: [-0.95, -0.10, 0.30], f: [0.10, -1, 0.06] }), 1.6], [quad({ u: [-0.95, -0.10, 0.30], f: [-0.95, -0.12, 0.20] }), 2.8]],
      ['Loket zvedni k boku a nehýbej s ním.', 'Natahuj předloktí dozadu.', 'Zpátky pomalu 3 sekundy.'], 'Stačí lehká činka. Když se loket ozve, skonči.'),
    press: V('Tlak nad hlavu vsedě', 'Přední a boční ramena', 'delts triceps', 'deltF deltM triceps', [50, 10], { palm: [1, 0, 0], db: 'pair', bench: 'back' },
      [[{ ...seat, arm: { u: [0.30, -0.45, 0.80], f: [0.04, 1, 0.02] } }, 1.6], [{ ...seat, arm: { u: [0.10, 1, 0.30], f: [0, 1, 0] } }, 2.6]],
      ['Činky začínají u uší, lokty lehce před tělem.', 'Tlač svisle nahoru.', 'Dolů pomalu do výšky uší.'], 'Neprohýbej se. Když rameno píchne, vrať se k upažování.', 'Opěrku nastav skoro svisle a opři si záda.'),
    standpress: V('Tlak nad hlavu ve stoje', 'Přední a boční ramena', 'delts triceps', 'deltF deltM triceps', [50, 8], { palm: [1, 0, 0], db: 'pair' },
      [[{ ...straight, arm: { u: [0.30, -0.45, 0.80], f: [0.04, 1, 0.02] } }, 1.6], [{ ...straight, arm: { u: [0.10, 1, 0.30], f: [0, 1, 0] } }, 2.6]],
      ['Stiskni hýždě a zpevni břicho.', 'Tlač svisle nahoru.', 'Dolů pomalu do výšky uší.'], 'Nezaklánej se. Jestli cítíš bedra, sedni si a opři záda.'),
    standlat: V('Upažování ve stoje', 'Boční ramena', 'delts', 'deltM', [62, 8], { palm: 'med', db: 'pair' },
      [[{ ...straight, arm: { u: [0.04, -1, 0.26], f: [0.12, -1, 0.22] } }, 1.5], [{ ...straight, arm: { u: [0.2, -0.04, 1], f: [0.36, -0.04, 0.95] } }, 2.6]],
      ['Lokty lehce pokrčené.', 'Zvedej jen do výšky ramen.', 'Dolů pomalu, bez pádu.'], 'Když musíš švihat tělem, vezmi lehčí činky.'),
    floort: V('Rozpažky na břiše', 'Zadní ramena, mezi lopatkami', 'back delts', 'traps back deltR', [-35, 24], { palm: [0, -1, 0] },
      (() => { const b = { p: [0, 0.155], th: 89.5, head: 80, foot: [-0.83, 0.065, 0.10], knee: [0, -1, 0], toe: [-1, -0.08, 0] }; return [[{ ...b, arm: { u: [0.05, -0.29, 1], f: [0.1, -0.06, 1] } }, 1.5], [{ ...b, arm: { u: [0.02, 0.22, 1], f: [0.05, 0.22, 1] } }, 2.4]]; })(),
      ['Lež na břiše, čelo těsně nad zemí.', 'Zvedni ruce do stran a stiskni lopatky.', 'Nahoře vydrž 2 vteřiny.'], 'Nezvedej hrudník, pracují jen ruce a lopatky.'),
    quadrear: V('Upažování vkleče na čtyřech', 'Zadní ramena', 'delts', 'deltR', [-35, 16], { palm: [0, -1, -0.3], palmL: [0, -1, 0], db: 'right', one: 1 },
      [[quad({ h: [0.45, 0.185, 0.20], pole: [-0.4, 0, 1], hd: [0, -1, 0.1] }), 1.5], [quad({ u: [0.10, -0.04, 1], f: [0.16, -0.06, 1] }), 2.6]],
      ['Opřená ruka pod ramenem.', 'Zvedej činku do strany.', 'Nahoře krátce zastav.'], 'Trup se nevytáčí, stačí opravdu lehká činka.'),
    gobsquat: V('Dřep s činkou u hrudníku', 'Stehna, hýždě', 'legs glutes', 'legs glutes', [42, 10], { palm: [0, 0, -1], db: 'goblet', one: 1 },
      [[{ ...stand, foot: [0.02, 0.08, 0.19], knee: [1, 0.2, 0.35], toe: [1, 0, 0.3], arm: goblet(3) }, 2.6], [{ p: [-0.28, 0.47], th: 30, foot: [0.02, 0.08, 0.19], knee: [1, 0.2, 0.45], toe: [1, 0, 0.3], arm: goblet(30) }, 1.6]],
      ['Činku drž svisle u hrudníku.', 'Sedej si dolů mezi kolena.', 'Kolena tlač ven ve směru špiček.'], 'Paty zůstávají na zemi, záda rovná.'),
    sumo: V('Dřep se širokým postojem', 'Vnitřní stehna, hýždě', 'legs glutes', 'legs glutes adductors', [60, 10], { palm: [0, 0, -1], db: 'goblet', one: 1 },
      [[{ p: [0, 0.855], th: 4, foot: [0, 0.08, 0.34], knee: [0.8, 0.2, 0.8], toe: [0.75, 0, 0.65], arm: goblet(4) }, 2.6], [{ p: [-0.13, 0.52], th: 18, foot: [0, 0.08, 0.34], knee: [0.7, 0.2, 1], toe: [0.75, 0, 0.65], arm: goblet(18) }, 1.6]],
      ['Chodidla široko, špičky ven.', 'Klesej svisle dolů.', 'Nahoře stiskni hýždě.'], 'Kolena se nesmí bortit dovnitř.'),
    wallsit: V('Sed u zdi', 'Stehna, výdrž', 'legs', 'legs', [35, 10], { palm: [0, -1, 0], wall: -0.122 },
      [[{ p: [0, 0.50], th: 0, foot: [0.42, 0.08, 0.14], toe: [1, 0, 0.1], arm: lap }, 2], [{ p: [0, 0.495], th: 0, foot: [0.42, 0.08, 0.14], toe: [1, 0, 0.1], arm: lap }, 2]],
      ['Celá záda opři o zeď.', 'Kolena v pravém úhlu, přímo nad kotníky.', 'Dýchej klidně a vydrž.'], 'Když tlačí kolena, seď o kousek výš.'),
    onebridge: V('Most na jedné noze', 'Hýždě, zadní stehna', 'glutes hams', 'glutes hams', [22, 14], { palm: [0, -1, 0] },
      [[{ ...bridgeLow, footL: [0.60, 0.56, 0.11], toeL: [0.5, 0.9, 0], arm: floorArm }, 1.7], [{ ...bridgeTop, footL: [0.56, 0.90, 0.11], toeL: [0.5, 0.9, 0], arm: floorArmUp }, 2.4]],
      ['Jedna noha na zemi, druhá natažená.', 'Tlač přes patu, boky drž rovně.', 'Nahoře na vteřinu stiskni hýždi.'], 'Když se pánev naklání, vrať se k mostu na obou nohách.'),
    highplank: V('Plank na natažených rukou', 'Střed těla, ramena', 'abs', 'abs oblique deltF', [22, 14], { palm: [0, -1, 0] },
      [[{ ...EX.pushup.frames[0][0], arm: pr([0.45, 0.035, 0.19]) }, 1.8], [{ ...EX.pushup.frames[0][0], p: [0, 0.415], arm: pr([0.45, 0.035, 0.19]) }, 1.8]],
      ['Ruce přesně pod rameny.', 'Odtlač zem a stiskni hýždě.', 'Normálně dýchej.'], 'Když se propadnou bedra, série končí.'),
    bear: V('Medvědí výdrž', 'Střed těla, stehna', 'abs legs', 'abs oblique legs', [25, 14], { palm: [0, -1, 0] },
      [[{ p: [-0.02, 0.512], th: 79, foot: [-0.37, 0.18, 0.10], knee: [0.8, -1, 0], toe: [0.35, -0.8, 0], arm: bdArm }, 1.8], [{ p: [-0.02, 0.518], th: 79.6, foot: [-0.37, 0.18, 0.10], knee: [0.8, -1, 0], toe: [0.35, -0.8, 0], arm: bdArm }, 1.8]],
      ['Na čtyřech zvedni kolena kousek nad zem.', 'Záda drž rovná jako stůl.', 'Klidně dýchej a nehýbej se.'], 'Kolena stačí mít pár centimetrů nad zemí.'),
    revcrunch: V('Přitahování kolen vleže', 'Spodní břicho', 'abs', 'abs', [14, 22], { palm: [0, -1, 0] },
      [[{ ...floor, foot: [0.44, 0.44, 0.10], knee: [-0.6, 1, 0], toe: [0.3, 1, 0], arm: floorArm }, 1.6], [{ p: [-0.035, 0.180], th: -101, head: -105, foot: [0.10, 0.62, 0.10], knee: [-1, 0.6, 0], toe: [0.1, 1, 0], arm: floorArmUp }, 2.4]],
      ['Ruce podél těla, kolena pokrčená.', 'Přitáhni kolena a odlep pánev od země.', 'Dolů pomalu, bez švihu.'], 'Nejde o švih nohou. Bedra pokládej pomalu.'),
    heeltap: V('Střídavé spouštění pat', 'Spodní břicho, stabilita zad', 'abs', 'abs oblique', [14, 22], { palm: [0, -1, 0] },
      (() => { const b = { ...floor, foot: [0.41, 0.507, 0.10], knee: [-0.6, 1, 0], toe: [0.3, 1, 0], arm: floorArm }, d = [0.56, 0.09, 0.10]; return [[b, 2], [{ ...b, foot: d, footL: b.foot, toe: [0.8, 0.6, 0], toeL: b.toe }, 1.8], [b, 2], [{ ...b, footL: d, toeL: [0.8, 0.6, 0] }, 1.8]]; })(),
      ['Bedra přitiskni k zemi.', 'Spusť jednu patu a lehce ťukni o zem.', 'Vrať ji a vystřídej nohy.'], 'Jakmile se bedra zvednou, spouštěj nohu výš.'),
    // ---------- další svaly: předloktí, lýtka, trapézy, přední ramena, šikmé břicho ----------
    revcurl: V('Zdvih nadhmatem', 'Předloktí, biceps', 'forearm biceps', 'forearm', [40, 8], { palm: [-0.2, -1, 0], db: 'pair' },
      [[{ ...straight, arm: { u: [-0.04, -1, 0.38], f: [0.02, -1, 0.34] } }, 1.5], [{ ...straight, arm: { u: [0.02, -1, 0.30], f: [0.72, 0.62, 0.08] } }, 2.6]],
      ['Hřbety rukou míří nahoru.', 'Lokty drž u těla.', 'Zápěstí rovné, dolů pomalu.'], 'Ber výrazně lehčí činky než na biceps.'),
    wristcurl: V('Zdvih zápěstí vsedě', 'Předloktí, síla stisku', 'forearm', 'forearm', [50, 16], { palm: [0.3, 1, 0], db: 'pair', bench: 'flat', benchBox: [-0.62, 0.10, 0.44] },
      (() => { const b = { p: [0, 0.528], th: 50, head: 46, foot: [0.42, 0.08, 0.18], knee: [1, 0.4, 0.1] }, a = hd => ({ h: [0.46, 0.557, 0.185], pole: [-1, -0.1, 0.35], hd }); return [[{ ...b, arm: a([0.75, -0.66, 0]) }, 1.4], [{ ...b, arm: a([0.72, 0.70, 0]) }, 2.2]]; })(),
      ['Předloktí polož na stehna, dlaně nahoru.', 'Hýbou se jen zápěstí.', 'Nahoře krátce stiskni.'], 'Malý pohyb a lehká činka stačí. Zápěstí nesmí bolet.', 'Sedni si na lavičku, židli nebo kraj postele.'),
    farmer: V('Držení činek', 'Předloktí, trapézy, stisk', 'forearm back', 'forearm trapU', [35, 8], { palm: 'med', db: 'pair' },
      [[{ ...straight, arm: { u: [0, -1, 0.24], f: [0.03, -1, 0.20] } }, 2], [{ ...straight, p: [0, 0.902], arm: { u: [0, -1, 0.24], f: [0.03, -1, 0.20] } }, 2]],
      ['Stůj rovně, činky drž u boků.', 'Stiskni rukojeti co nejpevněji.', 'Ramena drž dole a vzadu.'], 'Skonči dřív, než ti činky vyklouznou.'),
    shrug: V('Krčení ramen', 'Horní trapézy', 'back', 'trapU', [-140, 10], { palm: 'med', db: 'pair' },
      [[{ ...straight, arm: { u: [0, -1, 0.24], f: [0.03, -1, 0.20] } }, 1.5], [{ ...straight, lift: 0.045, arm: { u: [0, -1, 0.24], f: [0.03, -1, 0.20] } }, 2.2]],
      ['Zvedni ramena rovně k uším.', 'Nahoře na vteřinu vydrž.', 'Dolů pomalu, až se trapéz protáhne.'], 'Ramena nekruž, jen nahoru a dolů.'),
    calfraise: V('Výpony s činkami', 'Lýtka', 'calves', 'calves', [-140, 10], { palm: 'med', db: 'pair' },
      [[{ ...straight, arm: { u: [0, -1, 0.24], f: [0.03, -1, 0.20] } }, 1.5], [{ ...straight, p: [0.045, 0.998], foot: [0.085, 0.173, 0.13], toe: [0.77, -0.64, 0], arm: { u: [0, -1, 0.24], f: [0.03, -1, 0.20] } }, 2.4]],
      ['Chodidla na šířku boků.', 'Zvedni se na špičky co nejvýš.', 'Nahoře vydrž vteřinu, dolů 3 sekundy.'], 'Kotníky drž rovně, nevytáčej je ven.'),
    onecalf: V('Výpony na jedné noze', 'Lýtka, rovnováha', 'calves', 'calves', [-125, 10], { palm: 'med', palmL: [1, 0, 0], wall: 0.56 },
      (() => { const up = { footL: [-0.22, 0.34, 0.11], toeL: [0.1, -1, 0], kneeL: [1, 0.1, 0], arm: { u: [0.02, -1, 0.2], f: [0.1, -1, 0.1] }, armL: { h: [0.496, 1.22, 0.2], pole: [-0.3, -1, 0.4], hd: [0.05, 1, 0] } }; return [[{ ...straight, ...up }, 1.5], [{ ...straight, ...up, p: [0.045, 0.998], foot: [0.085, 0.173, 0.10], toe: [0.77, -0.64, 0] }, 2.4]]; })(),
      ['Jednou rukou se opři o zeď.', 'Zvedni se na špičku co nejvýš.', 'Dolů pomalu 3 sekundy.'], 'Zeď je jen na rovnováhu, neopírej se do ní.'),
    frontraise: V('Předpažování ve stoje', 'Přední ramena', 'delts', 'deltF', [55, 8], { palm: 'med', db: 'pair' },
      [[{ ...straight, arm: { u: [0.04, -1, 0.24], f: [0.08, -1, 0.20] } }, 1.5], [{ ...straight, arm: { u: [1, -0.05, 0.10], f: [1, 0.05, 0.02] } }, 2.6]],
      ['Lokty lehce pokrčené, palce nahoru.', 'Zvedej do výšky ramen.', 'Dolů pomalu, bez švihu.'], 'Nezaklánej se, stačí lehké činky.'),
    suitcase: V('Pochod s jednou činkou', 'Šikmé břicho, střed těla', 'abs', 'abs oblique', [55, 8], { palm: 'med', db: 'right', one: 1 },
      (() => { const a = { arm: { u: [0, -1, 0.26], f: [0.03, -1, 0.22] }, armL: { u: [0, -1, 0.3], f: [0.15, -1, 0.1] } }, k = [0.20, 0.42, 0.11]; return [[{ ...straight, ...a }, 1], [{ ...straight, ...a, foot: [0.02, 0.08, 0.13], footL: k, toeL: [1, -0.25, 0] }, 1.4], [{ ...straight, ...a }, 1], [{ ...straight, ...a, foot: k, toe: [1, -0.25, 0], footL: [0.02, 0.08, 0.13], toeL: [1, 0, 0.12] }, 1.4]]; })(),
      ['Činku drž jen v jedné ruce.', 'Střídavě zvedej kolena.', 'Trup drž svisle, nenakláněj se k činci.'], 'Jdi pomalu. Jakmile se nakloníš, vezmi lehčí činku.'),
    bicycle: V('Kolo vleže', 'Šikmé a spodní břicho', 'abs', 'abs oblique', [14, 22], { palm: [0, -1, 0] },
      (() => { const n = [0.30, 0.46, 0.10], f = [0.80, 0.26, 0.10], b = { ...floor, knee: [-0.8, 1, 0], arm: floorArm }; return [[{ ...b, foot: n, footL: f, toe: [0.3, 1, 0], toeL: [0.8, 0.6, 0] }, 1.5], [{ ...b, foot: f, footL: n, toe: [0.8, 0.6, 0], toeL: [0.3, 1, 0] }, 1.5]]; })(),
      ['Bedra přitiskni k zemi.', 'Pomalu šlap, jedna noha k tělu, druhá do dálky.', 'S každým šlápnutím vydechni.'], 'Když se bedra zvednou, natahuj nohu výš.'),
    armraise: V('Zvedání rukou nad hlavu', 'Rozehřátí ramen', 'delts', 'deltF deltM', [50, 8], { palm: 'med' },
      [[{ ...straight, arm: { u: [0.04, -1, 0.22], f: [0.1, -1, 0.16] } }, 1.6], [{ ...straight, arm: { u: [0.14, 1, 0.40], f: [0.05, 1, 0.16] } }, 2.0]],
      ['Zvedej ruce velkým obloukem do stran.', 'Nahoře se vytáhni do výšky.', 'Dýchej zhluboka.'], 'Jdi jen tam, kam to rameno pustí bez bolesti.'),
    airsquat: V('Dřep bez zátěže', 'Rozehřátí nohou', 'legs glutes', 'legs glutes', [42, 10], { palm: [0, -1, 0] },
      [[{ ...stand, foot: [0.02, 0.08, 0.17], knee: [1, 0.2, 0.35], toe: [1, 0, 0.3], arm: { u: [0.7, -0.72, 0.10], f: [1, -0.25, 0] } }, 1.8], [{ p: [-0.30, 0.52], th: 34, foot: [0.02, 0.08, 0.17], knee: [1, 0.2, 0.4], toe: [1, 0, 0.3], arm: { u: [1, 0.05, 0.10], f: [1, 0.05, 0] } }, 1.6]],
      ['Chodidla na šířku ramen.', 'Zadek posílej dozadu, ruce předpaž.', 'Jdi jen do pohodlné hloubky.'], 'Lehce a plynule, tohle je rozcvička.')
  });

  // Podložka pod cviky na zemi (délka v metrech).
  for (const id of 'deadbug bridge birddog pushup kneepush closepush plank highplank bear warmbridge onebridge revcrunch heeltap bicycle floort floorpress squeeze floorfly floorclose quadrow quadkick quadrear'.split(' ')) EX[id].mat = 1.9;
  for (const id in EX) if (EX[id].frames[0][0].p[1] === 0.474) EX[id].mat = 1;
  // Ruce položené naplocho (podlaha, lavička, zeď). Jinde jsou prsty uvolněné, nebo svírají činku.
  for (const id of 'pushup inclinepush kneepush declinepush closepush highplank bear birddog onecalf onearm quadrow quadkick quadrear plank warmbridge onebridge revcrunch heeltap bicycle floort wallsit'.split(' ')) EX[id].flat = 1;

  // Brief ke cviku: body = nastavení těla, tip = představa, která pomůže, feel = kde to má být cítit, not = co je signál k opravě.
  const BRIEF = {
    bench: { body: { Lopatky: 'stáhni k sobě a dolů, jako do zadních kapes', Břicho: 'lehce zpevni, zadek nech na lavičce', Nohy: 'celá chodidla zapři do země', Pohled: 'rovně do stropu, hlava leží', Dech: 'dolů nádech, nahoru výdech' },
      tip: 'Odtlačuj sebe do lavičky, ne činky od sebe.', feel: 'V prsou, trochu v tricepsu.', not: 'Cítíš hlavně přední ramena? Stáhni lopatky a lokty dej blíž k tělu.' },
    incline: { body: { Lopatky: 'k sobě a dolů, hrudník vystrč ke stropu', Břicho: 'zpevni, bedra netlač do oblouku', Nohy: 'celá chodidla na zemi', Pohled: 'šikmo nahoru, hlava opřená', Dech: 'dolů nádech, nahoru výdech' },
      tip: 'Představ si, že nahoře svíráš prsy tužku.', feel: 'V horní části prsou pod klíční kostí.', not: 'Táhne tě to v ramenou? Sniž opěrku a uber váhu.' },
    neutral: { body: { Lopatky: 'k sobě a dolů', Břicho: 'lehce zpevni, zadek na lavičce', Zápěstí: 'rovně, činka přímo nad loktem', Pohled: 'do stropu', Dech: 'dolů nádech, nahoru výdech' },
      tip: 'Lokty jedou po kolejích těsně vedle žeber.', feel: 'V prsou a v zadní straně paže.', not: 'Ozve se loket? Zkrať pohyb dole a nahoře ho nepropínej.' },
    fly: { body: { Lopatky: 'k sobě a dolů po celou sérii', Břicho: 'zpevni, bedra se nezvedají', Lokty: 'mírně pokrčené, úhel je zamčený', Pohled: 'do stropu', Dech: 'při otevírání nádech, při zavírání výdech' },
      tip: 'Objímej silný strom.', feel: 'Tah přes celá prsa, nahoře jejich stisk.', not: 'Tah v rameni nebo v bicepsu znamená, že jdeš moc nízko nebo moc těžce.' },
    incfly: { body: { Lopatky: 'k sobě a dolů, hrudník nahoru', Břicho: 'zpevni, záda nech opřená', Lokty: 'mírně pokrčené, úhel neměň', Pohled: 'šikmo nahoru', Dech: 'při otevírání nádech, při zavírání výdech' },
      tip: 'Pohyb vede loket, ruka se jen veze.', feel: 'V horních prsou, blíž ke středu hrudníku.', not: 'Cítíš přední ramena? Dej lokty níž a uber váhu.' },
    pushup: { body: { Lopatky: 'dolů od uší, dole se přiblíží a nahoře rozestoupí', Břicho: 'zpevni, jako by tě měl někdo šťouchnout', Pánev: 'podsaď a stiskni hýždě', Pohled: 'na zem kousek před ruce', Dech: 'dolů nádech, nahoru výdech' },
      tip: 'Odtlačuj zemi od sebe a tělo nes jako prkno.', feel: 'V prsou a tricepsu, břicho pracuje taky.', not: 'Cítíš bedra? Propadla se pánev. Podsaď ji, nebo dej ruce na lavičku.' },
    pushdown: { body: { Ramena: 'dolů od uší, hrudník otevřený', Břicho: 'zpevni, lehce se předkloň', Lokty: 'přilepené k žebrům', Pohled: 'rovně před sebe', Dech: 'dolů výdech, nahoru nádech' },
      tip: 'Měj pod každým loktem sevřený ručník, nesmí spadnout.', feel: 'V zadní straně paže nad loktem.', not: 'Cítíš samotný loket? Uber gumu a nahoru povoluj jen kousek.' },
    kickback: { body: { Lopatky: 'lehce k sobě, ramena dolů od uší', Břicho: 'hrudník i břicho leží na opěrce', Lokty: 'vysoko u těla a bez pohybu', Pohled: 'šikmo k zemi, krk v prodloužení zad', Dech: 'při natažení výdech, zpátky nádech' },
      tip: 'Loket je pant u dveří, hýbe se jen předloktí.', feel: 'V tricepsu, nejvíc v natažení.', not: 'Když to bereš švihem nebo cítíš loket, činka je moc těžká.' },
    onearm: { body: { Lopatky: 'začni stažením lopatky, teprve pak táhni loket', Břicho: 'zpevni, trup se nevytáčí', Pánev: 'rovně jako stůl, oba boky stejně vysoko', Pohled: 'na zem asi metr před sebe', Dech: 'nahoru výdech, dolů nádech' },
      tip: 'Startuješ sekačku, ale pomalu, a loket strkáš do zadní kapsy.', feel: 'Na boku zad pod podpažím.', not: 'Cítíš hlavně biceps? Povol stisk ruky a táhni loktem. Cítíš bedra? Zpevni břicho.' },
    row: { body: { Lopatky: 'nahoře stiskni k sobě, dole je nech vyjet', Břicho: 'opřené, bedra odpočívají', Ramena: 'dolů od uší', Pohled: 'šikmo k zemi, nezakláněj hlavu', Dech: 'nahoru výdech, dolů nádech' },
      tip: 'Ruce jsou jen háčky, táhnou lokty.', feel: 'Mezi lopatkami a po stranách zad.', not: 'Cítíš krk? Krčíš ramena k uším. Stáhni je dolů a uber váhu.' },
    widerow: { body: { Lopatky: 'nahoře k sobě a na vteřinu podrž', Břicho: 'opřené, nezvedej hrudník', Ramena: 'dolů od uší', Pohled: 'šikmo k zemi', Dech: 'nahoru výdech, dolů nádech' },
      tip: 'Lokty rozevírej jako křídla a mezi lopatkami zmáčkni míček.', feel: 'Mezi lopatkami a vzadu na ramenou.', not: 'Cítíš krk nebo trapézy? Uber váhu a ramena drž níž.' },
    curl: { body: { Lopatky: 'lehce stažené, opřené o lavičku', Břicho: 'zpevni, záda se neodlepují', Lokty: 'u těla, míří pořád dolů', Pohled: 'rovně před sebe', Dech: 'nahoru výdech, dolů nádech' },
      tip: 'Nahoře zatlač malíček k rameni, jako bys naléval ze džbánu.', feel: 'V přední straně paže.', not: 'Cítíš přední ramena? Lokty ti ujíždějí dopředu.' },
    hammer: { body: { Lopatky: 'lehce stažené, ramena dolů', Břicho: 'zpevni, bez houpání', Zápěstí: 'rovné, palec míří nahoru', Pohled: 'rovně před sebe', Dech: 'nahoru výdech, dolů nádech' },
      tip: 'Zatloukáš hřebík ve zpomaleném filmu.', feel: 'Na vnější straně paže a v horní části předloktí.', not: 'Cítíš loket? Uvolni stisk, uber váhu a dolů jdi ještě pomaleji.' },
    inccurl: { body: { Lopatky: 'opřené, ramena nepadají dopředu', Břicho: 'zpevni, bedra se neprohýbají', Lokty: 'visí svisle dolů a nehýbou se', Pohled: 'šikmo nahoru, hlava opřená', Dech: 'nahoru výdech, dolů nádech' },
      tip: 'Dole nech biceps protáhnout jako gumu, pak teprve zvedej.', feel: 'V bicepsu, dole příjemný tah.', not: 'Táhne to vpředu v rameni? Zvedni opěrku o stupeň výš.' },
    squat: { body: { Lopatky: 'lehce k sobě, hrudník hrdě nahoru', Břicho: 'nadechni se do něj a zpevni', Pánev: 'posílej dozadu, nahoře srovnej a stiskni hýždě', Pohled: 'rovně před sebe', Dech: 'dolů nádech, nahoru výdech' },
      tip: 'Hledáš zadkem židli, která stojí kousek za tebou.', feel: 'V přední straně stehen a v hýždích.', not: 'Cítíš bedra? Zpevni břicho a nejdi tak nízko.' },
    lunge: { body: { Trup: 'vzpřímený, ramena nad boky', Břicho: 'zpevni, neprohýbej se', Pánev: 'rovně dopředu, lehce podsazená', Pohled: 'rovně na jeden bod', Dech: 'dolů nádech, nahoru výdech' },
      tip: 'Jedeš výtahem svisle dolů, ne eskalátorem dopředu.', feel: 'Ve stehně a hýždi přední nohy.', not: 'Cítíš přední koleno? Udělej delší krok a tlač přes patu.' },
    lateral: { body: { Lopatky: 'dolů, ramena daleko od uší', Břicho: 'zpevni, záda opřená', Lokty: 'lehce pokrčené, jdou nahoru první', Pohled: 'rovně před sebe', Dech: 'nahoru výdech, dolů nádech' },
      tip: 'Posouvej činky do dálky ke stěnám, ne nahoru.', feel: 'Na vnější straně ramen.', not: 'Cítíš krk a trapézy? Krčíš ramena. Uber váhu.' },
    reardelt: { body: { Lopatky: 'nech je v klidu, pracují ramena', Břicho: 'hrudník i břicho přilepené k opěrce', Lokty: 'lehce pokrčené', Pohled: 'šikmo k zemi, krk dlouhý', Dech: 'nahoru výdech, dolů nádech' },
      tip: 'Rozevíráš těžké závěsy do stran.', feel: 'Vzadu na ramenou.', not: 'Cítíš hlavně střed zad? Táhneš dozadu. Veď ruce víc do stran a ber lehčí činky.' },
    bridge: { body: { Břicho: 'zpevni, žebra stáhni dolů', Pánev: 'podsaď ještě před zvednutím', Nohy: 'paty blízko zadku, kolena od sebe', Pohled: 'do stropu, brada lehce k hrudníku', Dech: 'nahoru výdech, dolů nádech' },
      tip: 'Nahoře stiskni hýždě, jako bys v nich držel minci.', feel: 'V hýždích, trochu vzadu ve stehnech.', not: 'Cítíš bedra? Jdeš moc vysoko. Cítíš křeč ve stehnech? Dej paty blíž k sobě.' },
    deadbug: { body: { Břicho: 'zpevni a stáhni žebra dolů', Pánev: 'podsaď, bedra přitiskni k zemi', Ramena: 'uvolněná, hlava leží', Pohled: 'do stropu', Dech: 'při natažení dlouhý výdech' },
      tip: 'Pod bedry máš list papíru a nikdo ti ho nesmí vytáhnout.', feel: 'Hluboko v břiše.', not: 'Cítíš bedra? Natahuj nohu kratší kus nebo výš nad zemí.' },
    birddog: { body: { Lopatky: 'odtlač zem, hrudník se nepropadá', Břicho: 'přitáhni pupík lehce k páteři', Pánev: 'rovně, boky se nevytáčejí', Pohled: 'na zem mezi ruce', Dech: 'při natažení výdech' },
      tip: 'Na zádech neseš sklenici vody.', feel: 'V hýždi natažené nohy, v břiše a podél páteře.', not: 'Tlačí tě to v bedrech? Zvedáš nohu moc vysoko.' },
    plank: { body: { Lopatky: 'odtlač předloktí od země, ramena od uší', Břicho: 'zpevni, jako by tě měl někdo šťouchnout', Pánev: 'podsaď a stiskni hýždě', Pohled: 'na zem mezi předloktí', Dech: 'klidně dýchej, nezadržuj' },
      tip: 'Táhni lokty ke špičkám a špičky k loktům, ale nic se nepohne.', feel: 'V celém břiše a v hýždích.', not: 'Cítíš bedra? Pánev se propadla. Podsaď ji, nebo sérii ukonči.' },
    pullapart: { body: { Lopatky: 'na konci k sobě a dolů', Břicho: 'lehce zpevni, neprohýbej se', Ramena: 'daleko od uší', Pohled: 'rovně před sebe', Dech: 'při roztažení výdech' },
      tip: 'Trháš list papíru před hrudníkem, jen pomalu.', feel: 'Mezi lopatkami a vzadu na ramenou.', not: 'Cítíš krk? Dej ruce o kousek níž.' },
    warmbridge: { body: { Břicho: 'lehce zpevni', Pánev: 'podsaď, pak teprve zvedej', Nohy: 'paty blízko zadku', Pohled: 'do stropu', Dech: 'nahoru výdech, dolů nádech' },
      tip: 'Pokládej páteř na zem obratel po obratli.', feel: 'V hýždích.', not: 'Cítíš bedra? Zvedej boky o kousek níž.' }
  };
  for (const id in BRIEF) EX[id].brief = BRIEF[id];

  // Varianty sdílejí nastavení těla podle polohy, pomůcka a pocit jsou vlastní.
  const BODY = {
    floor: { Lopatky: 'stáhni k sobě a dolů, leží na zemi', Břicho: 'lehce zpevni, bedra netlač do oblouku', Nohy: 'chodidla zapři do země', Pohled: 'do stropu', Dech: 'při námaze výdech, zpátky nádech' },
    push: { Lopatky: 'dolů od uší', Břicho: 'zpevni, jako by tě měl někdo šťouchnout', Pánev: 'podsaď a stiskni hýždě', Pohled: 'na zem kousek před ruce', Dech: 'dolů nádech, nahoru výdech' },
    stand: { Lopatky: 'lehce stažené, ramena dolů od uší', Břicho: 'zpevni, stiskni i hýždě', Pánev: 'rovně, neprohýbej se', Pohled: 'rovně před sebe', Dech: 'nahoru výdech, dolů nádech' },
    quad: { Lopatky: 'odtlač zem opřenou rukou', Břicho: 'přitáhni pupík lehce k páteři', Pánev: 'boky rovně, nevytáčej se', Pohled: 'na zem mezi ruce', Dech: 'nahoru výdech, dolů nádech' },
    squat: { Lopatky: 'lehce k sobě, hrudník nahoru', Břicho: 'nadechni se do něj a zpevni', Pánev: 'dolů ji posílej dozadu, nahoře srovnej', Pohled: 'rovně před sebe', Dech: 'dolů nádech, nahoru výdech' },
    core: { Břicho: 'zpevni a stáhni žebra dolů', Pánev: 'podsaď, bedra přitiskni k zemi', Ramena: 'uvolněná', Pohled: 'do stropu', Dech: 'při námaze dlouhý výdech' },
    lean: { Lopatky: 'začni stažením lopatky, pak táhni', Břicho: 'zpevni, trup se nevytáčí', Pánev: 'rovně, oba boky stejně vysoko', Pohled: 'na zem asi metr před sebe', Dech: 'nahoru výdech, dolů nádech' }
  };
  const TIPS = {
    floorpress: ['floor', 'Odtlačuj sebe do země, ne činky od sebe.', 'V prsou a v tricepsu.', 'Cítíš přední ramena? Dej lokty blíž k tělu.'],
    squeeze: ['floor', 'Drtíš mezi činkami ořech po celou sérii.', 'Uprostřed prsou.', 'Necítíš prsa? Uber váhu a víc tlač činky k sobě.'],
    inclinepush: ['push', 'Odtlačuj lavičku od sebe a tělo nes jako prkno.', 'V prsou a tricepsu.', 'Cítíš bedra? Podsaď pánev a stiskni hýždě.'],
    kneepush: ['push', 'Představ si prkno od kolen až po hlavu.', 'V prsou a tricepsu.', 'Cítíš bedra? Posuň boky víc dopředu a zpevni břicho.'],
    declinepush: ['push', 'Hrudník jde mezi ruce, ne hlava k zemi.', 'V horní části prsou a v ramenou.', 'Cítíš bedra? Propadla se pánev, podsaď ji.'],
    closepush: ['push', 'Lokty jedou po kolejích podél žeber.', 'V zadní straně paže.', 'Cítíš loket nebo zápěstí? Dej ruce o kousek dál od sebe.'],
    floorfly: ['floor', 'Objímej silný strom.', 'Tah přes prsa, nahoře jejich stisk.', 'Cítíš biceps? Víc pokrč lokty a uber váhu.'],
    lowfly: ['stand', 'Nabíráš vodu do dlaní a neseš ji před obličej.', 'V horních prsou pod klíční kostí.', 'Cítíš jen ramena? Uber váhu a ruce víc sbližuj.'],
    supportrow: ['lean', 'Strkáš loket do zadní kapsy.', 'Na boku zad pod podpažím.', 'Cítíš bedra? Víc se opři o koleno a zpevni břicho.'],
    quadrow: ['quad', 'Na bedrech ti stojí hrnek, nesmí spadnout.', 'Na boku zad pod podpažím.', 'Cítíš biceps? Uvolni stisk a táhni loktem.'],
    standcurl: ['stand', 'Lokty máš přišroubované k žebrům.', 'V přední straně paže.', 'Cítíš bedra? Zakláníš se. Uber váhu.'],
    standhammer: ['stand', 'Zatloukáš hřebík ve zpomaleném filmu.', 'Na vnější straně paže a v předloktí.', 'Cítíš loket? Uvolni stisk a dolů jdi pomaleji.'],
    crosscurl: ['stand', 'Zapínáš si bezpečnostní pás, jen pomalu.', 'Na vnější straně paže.', 'Cítíš rameno? Loket ti ujíždí dopředu.'],
    conccurl: ['lean', 'Loket je pant přišroubovaný ke stehnu.', 'Ve vrcholu bicepsu.', 'Cítíš rameno? Víc se předkloň a nech paži viset.'],
    spider: ['lean', 'Předloktí je jeřáb, paže jen visí.', 'V bicepsu, nejvíc nahoře.', 'Cítíš ramena? Lokty ti ujíždějí dopředu.'],
    floorclose: ['floor', 'Mezi loktem a žebry držíš list papíru.', 'V zadní straně paže.', 'Cítíš loket? Nahoře ho nepropínej a uber váhu.'],
    quadkick: ['quad', 'Loket je pant u dveří.', 'V zadní straně paže, nejvíc v natažení.', 'Švihneš? Činka je moc těžká.'],
    press: ['stand', 'Protlačuješ strop o patro výš.', 'V předních a bočních ramenou.', 'Cítíš krk? Ramena drž dál od uší.'],
    standpress: ['stand', 'Rosteš do výšky a nohy zapouštíš do země.', 'V předních a bočních ramenou.', 'Cítíš bedra? Zpevni břicho, nebo cvič vsedě.'],
    standlat: ['stand', 'Posouvej činky ke stěnám, ne nahoru.', 'Na vnější straně ramen.', 'Cítíš trapézy? Krčíš ramena. Uber váhu.'],
    floort: ['quad', 'Palci táhni ke stropu a lopatkami zmáčkni míček.', 'Mezi lopatkami a vzadu na ramenou.', 'Cítíš bedra? Zvedáš hrudník. Nech ho ležet.'],
    quadrear: ['quad', 'Rozevíráš křídlo, loket vede.', 'Vzadu na rameni.', 'Cítíš střed zad? Veď ruku víc do strany.'],
    gobsquat: ['squat', 'Lokty míří dolů mezi kolena.', 'V přední straně stehen a v hýždích.', 'Cítíš bedra? Nejdi tak nízko a zvedni hrudník.'],
    sumo: ['squat', 'Jedeš mezi dvěma stěnami svisle dolů.', 'Na vnitřní straně stehen a v hýždích.', 'Cítíš kolena? Otoč špičky i kolena stejným směrem.'],
    wallsit: ['squat', 'Zeď se snažíš zády odtlačit.', 'V přední straně stehen.', 'Cítíš kolena? Posaď se o kousek výš.'],
    onebridge: ['core', 'Boky jsou vodováha, bublina zůstává uprostřed.', 'V hýždi stojné nohy.', 'Cítíš zadní stehno? Dej patu blíž k zadku.'],
    highplank: ['push', 'Zem odtlačuješ a ruce do ní šroubuješ.', 'V celém břiše.', 'Cítíš zápěstí? Přejdi na předloktí.'],
    bear: ['quad', 'Na zádech neseš sklenici vody.', 'V břiše a v přední straně stehen.', 'Cítíš bedra? Podsaď pánev a kolena drž níž.'],
    revcrunch: ['core', 'Sroluj pánev jako koberec.', 'Ve spodní části břicha.', 'Cítíš bedra? Zmenši pohyb a dolů jdi pomaleji.'],
    heeltap: ['core', 'Pata klepe na vejce, které se nesmí rozbít.', 'Hluboko v břiše.', 'Cítíš bedra? Spouštěj nohu jen do poloviny.'],
    bandpress: ['stand', 'Zavíráš těžká vrata před sebou.', 'V prsou a tricepsu.', 'Cítíš ramena? Dej ruce o kousek níž.'],
    pulldown: ['stand', 'Lokty strkáš do zadních kapes.', 'Na bocích zad pod podpažím.', 'Cítíš biceps? Povol stisk a táhni lokty.'],
    bandrow: ['stand', 'Mezi lopatkami zmáčkni míček.', 'Uprostřed zad.', 'Cítíš bedra? Houpeš trupem, seď vzpřímeně.'],
    straightarm: ['stand', 'Obloukem stahuješ roletu ke stehnům.', 'Na bocích zad pod podpažím.', 'Cítíš triceps? Lokty drž v jednom úhlu.'],
    facepull: ['stand', 'Ukazuješ svaly na pláži, jen s gumou.', 'Vzadu na ramenou a mezi lopatkami.', 'Cítíš krk? Ramena drž dál od uší.'],
    bandcurl: ['stand', 'Lokty máš přišroubované k žebrům.', 'V přední straně paže.', 'Cítíš bedra? Zakláníš se, přistup blíž ke dveřím.'],
    ropedown: ['stand', 'Mezi lokty a žebry držíš list papíru.', 'V zadní straně paže.', 'Cítíš loket? Vezmi lehčí gumu a nahoru povoluj jen kousek.'],
    revcurl: ['stand', 'Zvedáš dva plné hrnky a nesmíš je vylít.', 'Na horní straně předloktí.', 'Cítíš zápěstí? Drž ho rovně a uber váhu.'],
    wristcurl: ['lean', 'Předloktí je přilepené ke stehnu, kývá se jen dlaň.', 'Na vnitřní straně předloktí.', 'Cítíš zápěstí? Zkrať pohyb a uber váhu.'],
    farmer: ['stand', 'Chceš do rukojetí otisknout prsty.', 'V předloktí a stisku.', 'Táhne tě to dolů? Narovnej se a ramena dej dozadu.'],
    shrug: ['stand', 'Rameny odpovídáš „já nevím“, jen hodně pomalu.', 'Mezi krkem a rameny.', 'Cítíš krk? Hlavu drž rovně a uber váhu.'],
    calfraise: ['stand', 'Hlavou se chceš dotknout stropu.', 'V lýtkách, nahoře pevný stisk.', 'Cítíš Achillovku? Dolů jdi pomaleji a méně hluboko.'],
    onecalf: ['stand', 'Hlavou se chceš dotknout stropu.', 'V lýtku stojné nohy.', 'Ztrácíš rovnováhu? Dívej se na jeden bod.'],
    frontraise: ['stand', 'Podáváš někomu dvě sklenice přes stůl.', 'Vpředu na ramenou.', 'Cítíš bedra? Zakláníš se. Uber váhu.'],
    suitcase: ['stand', 'Neseš těžký kufr a nikdo to nesmí poznat.', 'Na boku břicha naproti činky.', 'Cítíš bedra? Zpevni břicho a uber váhu.'],
    bicycle: ['core', 'Šlapeš do kopce na těžký převod.', 'Ve spodním a šikmém břiše.', 'Cítíš bedra? Natahuj nohu výš nad zemí.'],
    armraise: ['stand', 'Maluješ po stěnách co největší kruh.', 'Lehké teplo v ramenou.', 'Píchá to nahoře? Zastav o kousek níž.'],
    airsquat: ['squat', 'Hledáš zadkem židli za sebou.', 'Ve stehnech a v hýždích.', 'Cítíš kolena? Víc posílej zadek dozadu.']
  };
  for (const id in TIPS) { const [b, tip, feel, not] = TIPS[id]; EX[id].brief = { body: BODY[b], tip, feel, not }; }

  // Zvýraznění na postavě jen těch částí svalů, které cvik opravdu táhnou (jinak celé skupiny z `muscles`).
  const PAINT = {
    bench: 'chest deltF triceps', incline: 'chest deltF triceps', neutral: 'chest deltF triceps', bandpress: 'chest deltF triceps', pushup: 'chest deltF triceps abs',
    row: 'lats back traps deltR biceps', onearm: 'lats back biceps', widerow: 'traps back deltR biceps', bandrow: 'lats back traps biceps', pulldown: 'lats back biceps', straightarm: 'lats',
    lateral: 'deltM', reardelt: 'deltR', facepull: 'traps back deltR', pullapart: 'traps back deltR', birddog: 'abs glutes erector'
  };
  for (const id in PAINT) EX[id].paint = PAINT[id].split(' ');

  // Které svaly cvik opravdu unaví; podle toho se počítá regenerace.
  const LOAD = {
    'chest triceps': 'bench neutral incline bandpress pushup floorpress squeeze inclinepush kneepush declinepush', chest: 'fly incfly floorfly lowfly', 'back biceps': 'row onearm widerow pulldown bandrow supportrow quadrow', back: 'straightarm',
    traps: 'shrug', biceps: 'curl hammer inccurl bandcurl standcurl standhammer crosscurl spider conccurl', triceps: 'pushdown ropedown kickback floorclose closepush quadkick', delts: 'lateral reardelt facepull standlat floort quadrear', front: 'press standpress frontraise', forearm: 'revcurl wristcurl farmer', calves: 'calfraise onecalf', legs: 'squat lunge bridge gobsquat sumo wallsit onebridge'
  };
  for (const m in LOAD) for (const id of LOAD[m].split(' ')) EX[id].load = m.split(' ');

  // Startovní zátěž: kg na jednu činku (váha asi na 10 opakování), nebo síla gumy 0–2.
  const START = {
    bench: { kg: 14 }, neutral: { kg: 14 }, incline: { kg: 12 }, fly: { kg: 6 }, incfly: { kg: 6 }, row: { kg: 12 }, onearm: { kg: 16 }, curl: { kg: 8 }, hammer: { kg: 8 }, inccurl: { kg: 6 }, widerow: { kg: 8 }, kickback: { kg: 4 },
    revcurl: { kg: 6 }, wristcurl: { kg: 6 }, farmer: { kg: 16 }, shrug: { kg: 14 }, calfraise: { kg: 12 }, frontraise: { kg: 4 }, suitcase: { kg: 12 },
    floorpress: { kg: 14 }, squeeze: { kg: 10 }, floorfly: { kg: 6 }, lowfly: { kg: 4 }, supportrow: { kg: 14 }, quadrow: { kg: 12 }, standcurl: { kg: 8 }, standhammer: { kg: 8 }, crosscurl: { kg: 8 }, spider: { kg: 6 }, conccurl: { kg: 6 },
    floorclose: { kg: 10 }, quadkick: { kg: 4 }, standlat: { kg: 4 }, press: { kg: 8 }, standpress: { kg: 8 }, quadrear: { kg: 2 }, gobsquat: { kg: 14 }, sumo: { kg: 16 },
    lateral: { kg: 4 }, reardelt: { kg: 4 }, squat: { kg: 14 }, lunge: { kg: 6 }, bridge: { kg: 16 },
    bandpress: { band: 1 }, pulldown: { band: 1 }, bandrow: { band: 1 }, straightarm: { band: 0 }, facepull: { band: 0 }, bandcurl: { band: 1 }, pushdown: { band: 0 }, ropedown: { band: 0 }
  };
  // Týdny: [série, od, do] pro hlavní (M), doplňkové (I) a nožní (L) cviky, kliky (P) a střed těla (C); f = násobek váhy.
  const WEEKS = [
    { name: 'Základ', note: 'Technika a klidné tempo', f: 1, X: [2, 12, 14], M: [3, 10, 12], I: [3, 12, 14], L: [2, 10, 12], P: [3, 8, 10], C: [2, 8, 10], s: 25 },
    { name: 'Objem', note: 'Víc sérií a opakování', f: 0.9, X: [3, 15, 17], M: [4, 12, 14], I: [3, 15, 17], L: [2, 12, 14], P: [3, 10, 12], C: [2, 10, 12], s: 30 },
    { name: 'Síla', note: 'Těžší činky, méně opakování', f: 1.15, X: [3, 10, 12], M: [4, 6, 8], I: [3, 10, 12], L: [2, 8, 10], P: [3, 12, 14], C: [2, 8, 10], s: 35 },
    { name: 'Odlehčení', note: 'Lehčí týden, svaly doženou růst', f: 0.8, X: [2, 12, 12], M: [2, 10, 10], I: [2, 12, 12], L: [2, 10, 10], P: [2, 8, 8], C: [2, 8, 8], s: 25, easy: 1 }
  ];
  // Rozložení podle počtu tréninků v týdnu. Málo dní = celé tělo a vícekloubové cviky, víc dní = dělený trénink a víc izolace.
  // Hlídá se: velké svaly aspoň 2× týdně (od 2 dnů), prsa a ruce kolem 10 a víc sérií týdně (nohy schválně méně), na jeden sval nejvýš asi 11 sérií za trénink
  // a po sobě jdoucí dny bez stejných hlavních svalů (celé tělo se cvičí ob den).
  const SPLIT = {
    1: { name: 'Celé tělo jednou týdně', why: 'Jen velké cviky, které zapojí víc svalů najednou. Udrží tě ve formě, pro viditelný růst přidej aspoň druhý den.', days: {
      A: ['Celé tělo', ['squat bench row press onearm floorclose curl', 'lunge incline onearm pushup row floorclose standhammer', 'gobsquat bench row incline onearm closepush curl', 'squat neutral row press onearm floorclose curl']] } },
    2: { name: 'Celé tělo dvakrát týdně', why: 'Každý sval dostane práci dvakrát. Základ jsou tlaky, přítahy a dřepy, na ruce zbývá jeden nebo dva cviky.', days: {
      A: ['Celé tělo, hlavně prsa', ['squat bench row incline floorclose curl', 'lunge bench onearm incline floorclose hammer', 'gobsquat incline row bench kickback curl', 'squat bench row pushup floorclose curl']],
      B: ['Celé tělo, hlavně záda a ramena', ['onearm neutral bridge press widerow hammer kickback', 'row neutral squat standpress inccurl kickback', 'onearm neutral bridge press widerow inccurl floorclose', 'onearm incline bridge press hammer kickback']] } },
    3: { name: 'Celé tělo třikrát týdně', why: 'Každý trénink má tlak, přítah a nohy a pokaždé jiný důraz. Zbytek času jde na ruce a ramena.', days: {
      A: ['Celé tělo, důraz na prsa', ['bench row squat incfly curl kickback', 'incline onearm lunge fly hammer pushdown', 'bench row gobsquat incfly curl kickback', 'neutral row squat fly curl kickback']],
      B: ['Celé tělo, důraz na záda', ['onearm incline bridge lateral hammer floorclose plank', 'row neutral bridge lateral inccurl floorclose deadbug', 'onearm incline bridge lateral hammer floorclose highplank', 'onearm bench bridge lateral hammer floorclose']],
      C: ['Celé tělo, důraz na ruce a ramena', ['neutral widerow press lunge inccurl pushdown calfraise', 'bench widerow standpress squat curl kickback calfraise', 'neutral widerow press lunge inccurl pushdown onecalf', 'incline widerow press lunge inccurl kickback']] } },
    4: { name: 'Dělený trénink, čtyři dny', why: 'Prsa, záda i ruce přijdou na řadu dvakrát týdně a na každou partii zbývá místo i na izolované cviky.', days: {
      A: ['Prsa, triceps a nohy', ['bench incfly pushup pushdown lunge calfraise', 'incline fly pushup kickback squat onecalf', 'bench neutral incfly pushdown squat calfraise', 'neutral fly pushup pushdown lunge calfraise']],
      B: ['Záda, biceps a předloktí', ['onearm widerow curl hammer shrug revcurl plank', 'row onearm inccurl hammer revcurl deadbug', 'onearm row curl hammer shrug wristcurl highplank', 'row widerow curl shrug revcurl birddog']],
      C: ['Nohy, ramena a břicho', ['squat lateral reardelt bridge calfraise suitcase birddog', 'lunge lateral reardelt bridge onecalf bicycle revcrunch', 'gobsquat reardelt lateral lunge calfraise suitcase plank', 'bridge squat reardelt lateral calfraise bicycle']],
      D: ['Horní tělo a ruce', ['incline row press fly inccurl kickback', 'neutral onearm standpress incfly hammer pushdown', 'incline row press fly inccurl kickback', 'bench onearm press inccurl kickback wristcurl']] } },
    5: { name: 'Dělený trénink, pět dní', why: 'Prsa s tricepsem a záda s bicepsem dvakrát týdně, nohy a ramena mezi nimi. Tréninky jsou kratší a mají víc izolovaných cviků.', days: {
      A: ['Prsa, triceps a nohy', ['bench incfly pushup kickback lunge', 'incline fly pushup kickback squat', 'bench incfly neutral kickback lunge', 'bench fly pushup kickback lunge']],
      B: ['Záda a biceps', ['row widerow inccurl hammer revcurl', 'onearm widerow curl hammer revcurl', 'row widerow inccurl crosscurl revcurl', 'row widerow inccurl hammer']],
      C: ['Nohy, ramena a břicho', ['squat bridge lateral reardelt calfraise suitcase', 'lunge bridge lateral reardelt onecalf bicycle', 'gobsquat lunge lateral reardelt calfraise suitcase', 'squat bridge lateral reardelt calfraise']],
      D: ['Horní prsa, ramena a triceps', ['incline press fly floorclose plank', 'neutral standpress incfly floorclose deadbug', 'incline press lowfly floorclose highplank', 'incline press fly floorclose']],
      E: ['Záda, biceps a trapézy', ['onearm row curl conccurl shrug wristcurl', 'row supportrow inccurl spider shrug wristcurl', 'onearm supportrow curl conccurl shrug farmer', 'onearm curl conccurl shrug wristcurl']] } },
    6: { name: 'Tlaky, tahy a nohy dvakrát', why: 'Nejvíc prostoru pro izolaci: jednou těžší velké cviky, podruhé lehčí cviky na jednu partii. Jeden den v týdnu je volno.', days: {
      A: ['Prsa a triceps, těžší', ['bench neutral incfly floorclose', 'incline bench fly kickback', 'bench incline fly kickback', 'bench incfly floorclose']],
      B: ['Záda a biceps, těžší', ['row onearm curl hammer', 'onearm supportrow inccurl hammer', 'row onearm curl crosscurl', 'row curl hammer']],
      C: ['Nohy, lýtka a břicho', ['squat bridge calfraise suitcase plank', 'lunge bridge onecalf bicycle deadbug', 'gobsquat lunge calfraise suitcase highplank', 'squat bridge calfraise bicycle']],
      D: ['Ramena, horní prsa a triceps', ['incline lowfly press lateral kickback pushdown', 'pushup incfly standpress lateral floorclose pushdown', 'pushup lowfly press standlat floorclose pushdown', 'incline fly press lateral kickback']],
      E: ['Záda, biceps a předloktí, izolace', ['widerow conccurl spider shrug revcurl', 'widerow curl conccurl shrug wristcurl', 'widerow inccurl spider shrug revcurl', 'widerow conccurl shrug revcurl']],
      F: ['Hýždě, zadní ramena a břicho', ['onebridge lunge reardelt calfraise revcrunch', 'squat onebridge reardelt calfraise heeltap', 'onebridge squat quadrear onecalf bicycle', 'onebridge lunge reardelt heeltap']] } }
  };
  SPLIT[7] = { name: 'Šest tréninků a jeden lehký den', why: 'Svaly rostou při odpočinku, proto je sedmý den jen lehký střed těla bez činek. Klidně ho vynech.', days: { ...SPLIT[6].days, G: ['Lehký den, střed těla', ['birddog deadbug plank', 'heeltap birddog highplank', 'deadbug bear birddog', 'birddog deadbug plank']] } };
  const TYPE = { M: 'bench neutral incline row onearm floorpress supportrow quadrow', L: 'squat lunge bridge gobsquat sumo wallsit onebridge', P: 'pushup inclinepush kneepush declinepush closepush', C: 'deadbug birddog plank highplank bear revcrunch heeltap suitcase bicycle', X: 'revcurl wristcurl farmer shrug calfraise onecalf press standpress frontraise' };
  // Skupiny zaměnitelných cviků: stejná partie, jiné provedení nebo vybavení.
  const FAMILY = {
    'Tlaky na prsa': 'bench incline neutral floorpress squeeze pushup inclinepush kneepush declinepush bandpress', 'Rozpažky na prsa': 'fly incfly floorfly lowfly',
    'Přítahy na záda': 'onearm row widerow supportrow quadrow bandrow pulldown straightarm', Biceps: 'curl inccurl hammer standcurl standhammer crosscurl conccurl spider bandcurl',
    Triceps: 'kickback quadkick floorclose closepush pushdown ropedown', 'Boční ramena': 'lateral standlat', 'Přední ramena': 'press standpress frontraise', Předloktí: 'revcurl wristcurl farmer', Trapézy: 'shrug farmer', Lýtka: 'calfraise onecalf', 'Šikmé břicho': 'suitcase bicycle', 'Zadní ramena': 'reardelt quadrear floort facepull',
    Nohy: 'squat gobsquat sumo lunge wallsit', Hýždě: 'bridge onebridge', 'Střed těla': 'deadbug birddog plank highplank bear revcrunch heeltap',
    'Rozcvička ramen': 'pullapart armraise', 'Rozcvička nohou': 'warmbridge airsquat'
  };
  for (const f in FAMILY) for (const id of FAMILY[f].split(' ')) { if (EX[id].fam) continue; EX[id].fam = f; EX[id].alts = FAMILY[f].split(' '); EX[id].needs = EX[id].bench ? 'lavička' : EX[id].anchor || EX[id].pullband ? 'guma' : EX[id].db ? 'jen činky' : 'bez náčiní'; }
  const SIDE = 'onecalf suitcase bicycle onearm lunge deadbug birddog supportrow quadrow quadkick quadrear crosscurl conccurl onebridge heeltap', SEC = 'farmer plank highplank bear wallsit';
  const typeOf = id => Object.keys(TYPE).find(k => TYPE[k].split(' ').includes(id)) || 'I';
  const REST = { X: 50, M: 100, I: 60, L: 75, P: 75, C: 45 };
  const warmUp = [
    { id: 'pullapart', sets: 1, lo: 15, hi: 15, rest: 15, band: 0, warm: 1 },
    { id: 'warmbridge', sets: 1, lo: 12, hi: 12, rest: 30, warm: 1 }
  ];
  // Sestaví položku tréninku pro daný týden (0–3); first = první hlavní cvik s rozcvičovací sérií.
  function make(id, week, first, n) {
    const w = WEEKS[week], k = typeOf(id), [sets, lo, hi] = w[k], it = { id, sets, lo, hi, rest: REST[k], f: w.f, ...START[id] };
    if (w.easy) it.easy = 1;
    if (n <= 2 && k === 'L') it.sets++; // málo tréninků: nohy potřebují víc sérií najednou
    if (first && it.kg) it.prep = 1;
    if (SIDE.split(' ').includes(id)) it.side = 1;
    if (SEC.split(' ').includes(id)) Object.assign(it, { sec: 1, lo: w.s, hi: w.s + 10 });
    return it;
  }
  // Náhrada za cvik na místě n ve dni d.
  window.swapItem = (d, n, id) => {
    const old = PLAN[d].items[n];
    if (old.warm) return { ...old, id, band: undefined, ...(id === 'pullapart' ? { band: 0 } : {}) };
    return make(id, PLAN[d].week - 1, n === warmUp.length, PLAN[d].n);
  };
  window.itemOf = (id, week = 0) => make(id, week);
  // Příbuzné cviky: co zvedneš u jednoho, napoví váhu u ostatních. NEAR = odkud vzít hrubší odhad, když ve skupině zatím nic není.
  window.KIN = {
    press: 'bench neutral incline floorpress squeeze floorclose', fly: 'fly incfly floorfly lowfly', row: 'row onearm widerow supportrow quadrow',
    curl: 'curl hammer inccurl standcurl standhammer crosscurl conccurl spider', kick: 'kickback quadkick', over: 'press standpress frontraise', side: 'lateral standlat', rear: 'reardelt quadrear',
    legs: 'squat gobsquat sumo lunge', hip: 'bridge', fore: 'revcurl wristcurl', hold: 'farmer shrug suitcase', calf: 'calfraise'
  };
  for (const g in KIN) { KIN[g] = KIN[g].split(' '); for (const id of KIN[g]) EX[id].kin = g; }
  window.NEAR = { fly: 'press', kick: 'press', over: 'press', side: 'over', rear: 'row', press: 'over', row: 'curl', curl: 'row', fore: 'curl', hip: 'legs', calf: 'legs', hold: 'row' };
  // Klíč dne: '1A' až '4D' pro čtyři tréninky týdně, jinak '3-1A' (počet tréninků, týden, den). Jdou po sobě tak, jak se cvičí.
  window.PLAN = {};
  for (const n in SPLIT) WEEKS.forEach((w, i) => {
    for (const d in SPLIT[n].days) {
      const [title, weeks] = SPLIT[n].days[d];
      PLAN[(+n === 4 ? '' : n + '-') + (i + 1) + d] = { n: +n, title, week: i + 1, letter: d, items: [...warmUp, ...weeks[i].split(' ').map((id, k) => make(id, i, k === 0, +n))] };
    }
  });
  window.SPLIT = SPLIT;
  window.WEEKS = WEEKS;
  window.BANDS = ['Lehká', 'Střední', 'Silná'];
})();
