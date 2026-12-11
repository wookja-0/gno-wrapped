/**
 * Copy in Spanish (neutral Latin American / international, informal "tú"). Like the Korean copy in
 * i18n.ts, it reimplements every function-valued entry with its own grammar (plurals, agreement) and
 * date formats ("12 de sep", "12 de septiembre de 2026") instead of reusing the English helpers.
 */
import type { Copy } from './i18n';
import {
  ACHIEVEMENT_ORDER, fmt, fmtGas, GAS_TIERS, hourLabel, PATH_MAX, PERSONA_TITLES, rankTopPct, SHARE, shareLink, sharePct, truncMid,
  visitSnapshot, xLength, X_MAX,
  type AchievementId, type CalendarCell, type Chronotype, type DayTx, type MilestoneId, type PersonaRule, type Progress, type RankMetric,
  type RealmReport, type Season, type TopRealm, type WrappedData,
} from './wrapped';

const n = (s: Season) => s.id.replace(/^s/i, '');
/** "Temporada 1 de la mainnet" */
const seasonName = (s: Season) => `Temporada ${n(s)} de la mainnet`;
/** 1 transacción / 0, 2 transacciones */
const pl = (x: number, one: string, many: string) => (x === 1 ? one : many);
const pct = (x: number) => `${Math.round(x * 100)}%`;

// ---------- dates ----------

const ES_MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const ES_MON = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MON = (iso: string) => Number(iso.slice(5, 7));
const DAY = (iso: string) => Number(iso.slice(8, 10));
/** "12 de sep" */
const esShort = (iso: string) => `${DAY(iso)} de ${ES_MON[MON(iso) - 1]}`;
/** "12 de septiembre de 2026" */
const esDate = (iso: string) => `${DAY(iso)} de ${ES_MONTHS[MON(iso) - 1]} de ${iso.slice(0, 4)}`;
/** "24–30 de oct" or "31 de oct–6 de nov". Week i starts season.start + 7i days (UTC). */
function esWeek(i: number, start: string): string {
  const s = new Date(Date.parse(start) + i * 7 * 864e5).toISOString().slice(0, 10);
  const e = new Date(Date.parse(s) + 6 * 864e5).toISOString().slice(0, 10);
  return MON(s) === MON(e) ? `${DAY(s)}–${esShort(e)}` : `${esShort(s)}–${esShort(e)}`;
}

// ---------- personas ----------

/** [title, line, plural] by persona id. */
const ES_PERSONA: Record<string, [string, string, string?]> = {
  builder: ['Constructor', 'Subiste tu propio código a la mainnet.', 'Constructores'],
  validator: ['Validador', 'Te anotaste para ayudar a mantener la cadena.', 'Validadores'],
  'day-one-explorer': ['Explorador del Día Uno', 'Llegaste antes de que existiera el mapa.', 'Exploradores del Día Uno'],
  'realm-hopper': ['Viajero de realms', 'Nunca te quedaste mucho tiempo en un mismo realm.', 'Viajeros de realms'],
  'defi-pilot': ['Piloto DeFi', 'Swaps, pools y staking: GnoSwap fue tu base.', 'Pilotos DeFi'],
  collector: ['Coleccionista', 'Minteaste y compraste por todo gno.land.', 'Coleccionistas'],
  'player-one': ['Jugador Uno', 'Los juegos on-chain se llevaron la mayoría de tus movimientos.', 'Jugadores Uno'],
  'gnot-courier': ['Mensajero de GNOT', 'Mantuviste el GNOT en movimiento entre billeteras.', 'Mensajeros de GNOT'],
  'first-steps': ['Primeros Pasos', 'Todos empiezan por algún lado.'],
};
const esTitle = (id: string, fallback: string) => ES_PERSONA[id]?.[0] ?? fallback;
const esPlural = (id: string, fallback: string) => ES_PERSONA[id]?.[2] ?? esTitle(id, fallback);
/** The batch sends English titles; find the persona by its English title to name it in Spanish. */
const esFromEnglish = (title: string) => {
  const id = Object.keys(PERSONA_TITLES).find((k) => PERSONA_TITLES[k] === title);
  return id ? esTitle(id, title) : title;
};

/** Ranked by …: "según realms desplegados". */
const ES_METRIC: Record<RankMetric, string> = {
  deployed: 'realms desplegados', firstTx: 'qué tan temprano llegó la primera transacción', realms: 'realms distintos llamados',
  defi: 'movimientos en GnoSwap y wugnot', collect: 'mints y compras de NFT', play: 'movimientos en juegos on-chain', transfer: 'transferencias de GNOT',
};
/** "Al menos el 40% de tus movimientos …" */
const ES_CATEGORY: Record<string, string> = {
  defi: 'pasaron por GnoSwap y wugnot', collect: 'fueron mints y compras de NFT', play: 'fueron en juegos on-chain',
};

// ---------- achievements, milestones, clock ----------

const pioneerPath = (p: string) => truncMid(p, PATH_MAX.realmRow) ?? p;
const ES_ACH: Record<AchievementId, { title: string; rule: string; text: (v?: number, realms?: string[]) => string }> = {
  early: {
    title: 'Llegada temprana', rule: 'Estar entre las primeras 1,000 direcciones en llegar a la mainnet.',
    text: (v) => `Entre las primeras ${fmt(v ?? 1000)} direcciones de la mainnet.`,
  },
  pioneer: {
    title: 'Pionero de realms',
    rule: 'Estar entre las primeras 10 direcciones en llamar a un realm que usan 50 o más direcciones (sin contar a quien lo desplegó).',
    text: (v = 1, realms) => {
      if (!realms?.length) return `Entre las primeras 10 direcciones en llamar ${v === 1 ? 'a un realm popular' : `a ${fmt(v)} realms populares`}.`;
      return v === 1
        ? `Entre las primeras 10 direcciones en llamar a ${pioneerPath(realms[0])}.`
        : `Entre las primeras 10 direcciones en llamar a ${fmt(v)} realms populares, como ${pioneerPath(realms[0])}.`;
    },
  },
  citizen: {
    title: 'Voz y voto', rule: 'Votar o presentar una propuesta de gobernanza en GovDAO de gno.land o en GnoSwap.',
    text: (v = 1) => `${fmt(v)} ${pl(v, 'voto o propuesta', 'votos y propuestas')} de gobernanza esta temporada.`,
  },
  streak: { title: 'En racha', rule: 'Tener actividad 3 o más días seguidos (días UTC).', text: (v) => `${fmt(v ?? 3)} días seguidos en gno.land.` },
  'triple-threat': { title: 'Tres de tres', rule: 'Usar DeFi, NFTs y juegos on-chain.', text: () => 'DeFi, NFTs y juegos on-chain: hiciste los tres.' },
  'gas-saver': {
    title: 'Ahorro de gas', rule: 'Estar en el 10% con menos gas por transacción, con 5 o más transacciones.',
    text: () => 'Entre quienes menos gas gastaron por transacción esta temporada.',
  },
  'validators-friend': {
    title: 'Amigo de los validadores', rule: 'Estar en el 10% que más gas pagó en total.',
    text: () => 'Entre el 10% que más gas pagó. Los validadores te lo agradecen.',
  },
  century: { title: 'Club de los 100', rule: 'Hacer 100 o más transacciones esta temporada.', text: (v) => `${fmt(v ?? 100)} transacciones esta temporada.` },
  regular: { title: 'Habitual', rule: 'Tener actividad en 30 o más días esta temporada (días UTC).', text: (v) => `Actividad en ${fmt(v ?? 30)} días esta temporada.` },
  flawless: { title: 'Impecable', rule: 'Hacer 20 o más transacciones esta temporada sin que falle ninguna.', text: (v) => `${fmt(v ?? 20)} transacciones, ninguna fallida.` },
  'token-gardener': { title: 'Jardinero de tokens', rule: 'Abrir o hacer staking de una posición en GnoSwap, o delegar GNS.', text: () => 'Sembraste tus tokens en GnoSwap.' },
};
const ES_TRY: Record<NonNullable<Progress['missing']>[number], string> = { defi: 'DeFi', collect: 'NFTs', play: 'juegos on-chain' };
/** "DeFi", "DeFi y NFTs", "DeFi, NFTs y juegos on-chain". */
const andList = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
const ES_CHRONO: Record<Chronotype, string> = {
  'night-owl': 'Búho nocturno', 'early-bird': 'Madrugador', afternoon: 'Habitual de la tarde', evening: 'Habitual de la noche',
};
const ES_MILESTONE: Record<MilestoneId, string> = {
  'first-swap': 'Primer swap en GnoSwap', 'first-collect': 'Primer mint o compra de NFT', 'first-deploy': 'Primer realm desplegado', 'tx-100': 'Centésima transacción',
};

// ---------- shared helpers ----------

const txs = (x: number) => pl(x, 'transacción', 'transacciones');
const days = (x: number) => pl(x, 'día', 'días');
const left = (x: number) => `${pl(x, 'Te falta', 'Te faltan')} ${fmt(x)}.`;

function esRankText(d: WrappedData): string | null {
  const r = d.personaRank, p = d.persona;
  return r && p ? `#${fmt(r.rank)} de ${fmt(r.of)} ${esPlural(p.id, p.title)}` : null;
}

function esBuilderHeadline(d: WrappedData, shared = false): string | null {
  const calls = (d.builder ?? []).reduce((x, r) => x + r.calls, 0);
  return calls ? `${shared ? 'Sus' : 'Tus'} realms recibieron ${fmt(calls)} ${pl(calls, 'llamada', 'llamadas')} de otras direcciones.` : null;
}

/** The same lines as the English post (wrapped.ts sharePost), in Spanish; optional lines go first if it won't fit on X. */
function esSharePost(d: WrappedData): string {
  const p = d.percentile || 0;
  const rank = p >= 50 ? `top ${Math.max(1, 100 - p)}% de las direcciones` : p >= 25 ? `más actividad que el ${p}% de las direcciones` : '';
  const day = d.firstTx?.mainnetDay;
  const head = [
    d.persona?.title && `🏷️ Perfil: ${esTitle(d.persona.id, d.persona.title)}`,
    `📈 ${fmt(d.txCount)} ${txs(d.txCount)}${rank ? ` · ${rank}` : ''}`,
  ];
  const tier = d.arrival?.tier && d.arrival.tier <= 1000 ? `entre las primeras ${fmt(d.arrival.tier)} direcciones` : '';
  const arrived = day ? (day === 1 ? 'Aquí desde el día 1' : `Llegué el día ${day}`) : '';
  const optional = [
    arrived ? `🚀 ${arrived}${tier ? ` · ${tier}` : ' de la mainnet'}` : tier ? `🚀 ${tier[0].toUpperCase()}${tier.slice(1)} de la mainnet` : '',
    d.deployedRealms?.length ? `🛠️ Desplegué ${fmt(d.deployedRealms.length)} ${pl(d.deployedRealms.length, 'realm', 'realms')}` : '',
    d.swaps?.count ? `🔄 ${fmt(d.swaps.count)} ${pl(d.swaps.count, 'swap', 'swaps')} en GnoSwap` : '',
  ].filter(Boolean);
  const rankLine = d.personaRank && rankTopPct(d.personaRank) <= 50 ? `🏅 ${esRankText(d)} (top ${rankTopPct(d.personaRank)}%)` : '';
  const build = (opt: string[]) =>
    [`Mi ${seasonName(d.season)} en gno.land${d.final ? ': el resumen final' : ''} 🎁`, '', ...[...head, ...opt, rankLine].filter(Boolean), '', 'Descubre el tuyo 👇', shareLink(d), '', SHARE.HASHTAG].join('\n');
  let post = build(optional);
  for (let k = optional.length - 1; k >= 0 && xLength(post) > X_MAX; k--) post = build(optional.slice(0, k));
  return post;
}

// ---------- the copy ----------

export const es: Copy = {
  // chrome
  viewOnGnoscan: 'Ver en Gnoscan', share: 'Compartir', home: 'Inicio de Realm Wrapped', language: 'Idioma',
  siteNav: 'Sitio', navPersonas: 'Perfiles', navSeason: 'Temporada', themeToDark: 'Tema oscuro', themeToLight: 'Tema claro',
  notFoundTitle: 'No hay nada en este enlace.', notFoundText: 'Puede que esté mal escrito o que la página se haya movido. Tu resumen está a una dirección de distancia.', notFoundHome: 'Ir a Realm Wrapped',
  dataAsOf: (d) => `Datos al ${d} · `, builtFrom: 'Hecho con datos públicos on-chain', finalResults: 'Resultados finales',
  updatedLive: 'Actualizado en vivo', source: 'Código', noTrackers: 'Sin cookies ni rastreadores', privacyLink: 'Privacidad', unwrapAnother: 'Abrir otra dirección', full: 'COMPLETO', short: 'CORTO',
  openOnGnoscan: (what) => `Abrir ${what} en Gnoscan`,
  live: 'EN VIVO', final: 'FINAL', liveLabel: 'Estadísticas de la temporada en vivo', finalLabel: 'Estadísticas finales de la temporada',
  addresses: (x) => `${fmt(x)} ${pl(x, 'dirección', 'direcciones')}`, transactions: (x) => `${fmt(x)} ${txs(x)}`,
  block: (h) => `bloque #${fmt(h)}`, blockOnGnoscan: (h) => `Bloque ${fmt(h)} en Gnoscan`,
  countdown: (s, x) => (x === 0 ? `Último día de la ${seasonName(s)}` : `${pl(x, 'Queda', 'Quedan')} ${fmt(x)} ${days(x)} de la ${seasonName(s)}`),
  date: esDate, short_: esShort, week: esWeek, month: (m) => ES_MON[m][0].toUpperCase() + ES_MON[m].slice(1), badge: (title) => `Insignia ${title}`,

  // intro
  heroTop: (s) => `${seasonName(s)} de gno.land`, heroMain: 'Al descubierto',
  heroSubNumbers: (a, t) => `${fmt(a)} ${pl(a, 'dirección', 'direcciones')} y ${fmt(t)} ${txs(t)} hasta ahora. Así va la temporada, y este es tu lugar en ella.`,
  heroSub: 'Así va la temporada en la mainnet de gno.land, y este es tu lugar en ella.',
  addrPlaceholder: 'Pega una dirección g1…',
  bandAction: 'Encontrar mi temporada',
  numTitle: 'Una primera temporada en mainnet, en números',
  numAddresses: 'direcciones llegaron a la mainnet', numTransactions: 'transacciones procesadas', numDeployed: 'realms desplegados',
  numArrivalsNote: 'Direcciones nuevas, día a día', numTxsNote: 'Transacciones, día a día', numCalledNote: (x) => `y se llamaron ${fmt(x)} ${pl(x, 'realm distinto', 'realms distintos')}`,
  topTitle: 'Los 5 realms principales de la temporada', topCalls: 'Llamadas', topCallers: 'Direcciones que lo llamaron',
  topShare: (p) => `${p}% de todas las transacciones de la temporada`,
  topRowAddrs: (x) => `${x} direcciones`, codeCopy: 'Copiar ruta', codeCopied: 'Copiado', codeMostCalled: '// el más llamado', codeOnGnoweb: 'Leerlo en gno.land',
  codeRank: (k, addrs) => `// #${k} de la temporada · lo llamaron ${addrs} direcciones`,
  crowdTitle: 'Quiénes estuvieron',
  crowdMedian: (t, d) => `Lo típico: ${fmt(t)} ${txs(t)} en ${fmt(d)} ${days(d)}`,
  crowdDays: (t, d) => `${t} transacciones en ${d} días, día por día`,
  setTitle: (season) => `La colección de la Temporada ${season}`,
  setText: 'Nueve cartas, una por perfil, con los números reales de la temporada. Cuantas menos direcciones obtuvieron un perfil, más rara es su carta. Abre tu resumen para conseguir la tuya.',
  setAddresses: 'Direcciones', setMedianTxs: 'Transacciones (mediana)', setMedianDays: 'Días activos (mediana)', setMostEarned: 'El logro más obtenido',
  setCardOpen: (title) => `Carta ${title}: mírala de cerca`, setCardTitle: 'Una carta de la colección',
  busiest: (d) => `transacciones el ${esDate(d)}, el día más movido de la temporada`,
  ybCountLine: (x) => x === 0
    ? ['Nadie ha firmado todavía el anuario de la Temporada 1. La primera línea puede ser la tuya.', '', '']
    : ['El anuario de la Temporada 1 se ha firmado ', fmt(x), x === 1 ? ' vez, verificada on-chain.' : ' veces, cada una verificada on-chain.'],
  ybOpenRealm: 'Ver el anuario en gnoweb',
  demoTitle: 'Prueba a firmar el anuario', demoSign: 'Firmar la demo con Adena', demoSigned: 'Firmaste el anuario de demostración.',
  demoLede: '¿Sin actividad en la Temporada 1? El anuario tiene una temporada de demostración abierta: fírmala con cualquier dirección de Adena y mira cómo el mismo realm deja tu línea en la cadena.',
  howTitle: 'Tu temporada, y después tu firma',
  howText: 'Abre tu resumen con tu actividad real en la mainnet, compártelo sin tu dirección y firma el anuario. La cadena verifica tu perfil antes de aceptar tu línea.',
  closeTitle: 'Una temporada la hacen quienes estuvieron ahí.',
  closeText: 'Abre la tuya y deja tu línea en el anuario.',
  winAlt: 'La parte de arriba de un resumen: el perfil Viajero de realms, su insignia pixelada y su posición',
  winCaption: 'Un resumen de ejemplo, con actividad inventada.',
  connectAdena: 'Conectar Adena', walletAddress: 'Dirección de la billetera', unwrap: 'Abrir',
  trySample: 'Prueba un ejemplo:', sampleActive: 'Billetera activa', sampleEmpty: 'Sin actividad',
  meetPersonas: 'Conoce los 9 perfiles de la temporada →',
  errEmpty: 'Primero pega una dirección g1…', errInvalid: 'Eso no parece una dirección de gno.land. Empieza con g1 y tiene 40 caracteres.',
  errAdenaRead: 'No pudimos leer una dirección desde Adena. Pégala abajo.', errAdenaCancel: 'Se canceló la conexión con Adena. Inténtalo de nuevo o pega tu dirección abajo.',
  errAdenaLocked: 'Adena está bloqueada. Desbloquéala e inténtalo de nuevo, o pega tu dirección abajo.',
  adenaUnsupportedTitle: 'Adena funciona en computadora',
  adenaUnsupportedBody: 'Adena es una extensión de navegador para Chrome, Edge, Brave y Firefox en computadora. Abre esta página ahí para conectarte.',
  adenaInstallTitle: 'Adena no está instalada',
  adenaInstallBody: (store) => `Instálala desde ${store} y luego recarga esta página para conectarte.`,
  adenaStore: { chromium: 'la Chrome Web Store', firefox: 'los complementos de Firefox' },
  adenaNoAccountTitle: 'Adena todavía no tiene billetera',
  adenaNoAccountBody: 'Adena está instalada, pero todavía no tiene ninguna billetera.',
  adenaNoAccountSteps: ['Abre Adena desde la barra de herramientas del navegador (puede estar dentro del ícono de la pieza de rompecabezas)', 'Crea una billetera nueva o importa una', 'Vuelve e inténtalo de nuevo'],
  installAdena: 'Instalar Adena', reloadPage: 'Recargar esta página', pasteAddress: 'Mejor pegar una dirección', copyPageLink: 'Copiar el enlace de esta página',
  or: 'o', adenaSteps: 'Pasos',

  // privacy page
  privacy: {
    title: 'Lo que Realm Wrapped sabe de ti',
    lede: 'Muy poco. Lee datos públicos de la cadena de gno.land y te los muestra. No hay cuentas, cookies ni rastreadores.',
    sections: [
      ['Sin cookies ni rastreadores', 'El sitio no crea cookies ni carga scripts de analítica, anuncios u otros scripts de terceros. Tu navegador solo habla con este sitio; las fuentes y los íconos también se sirven desde aquí.'],
      ['Solo datos públicos de la cadena', 'Los resúmenes se arman con el indexador público de transacciones de gno.land: las mismas transacciones que cualquiera puede ver en Gnoscan. Una dirección que pegues solo se usa para buscar su resumen.'],
      ['Tu billetera Adena', 'Conectar Adena le pide a Adena una sola cosa: tu dirección. El sitio nunca le pide a Adena firmar ni enviar nada, y puedes desconectarlo cuando quieras desde los sitios conectados de Adena.'],
      ['Enlaces para compartir', 'Un enlace para compartir lleva un ID aleatorio, no tu dirección, y el resumen detrás de él deja fuera lo que apunta directamente a tu dirección: hashes de transacciones, tu orden exacto de llegada y la actividad día por día. Sus números siguen siendo datos públicos, así que alguien con empeño podría cruzarlos con la cadena. La página de varias billeteras es distinta: su enlace incluye las direcciones, así que compártelo solo si de verdad quieres.'],
      ['En tu navegador', 'Tu idioma y los números de "Desde tu última visita" se guardan en el almacenamiento local de tu navegador. Nunca salen de tu dispositivo, y se borran al eliminar los datos del sitio.'],
      ['Conteo de visitas', 'Para ver cómo se usa el sitio, el servidor suma cada visita a los totales de ese día: la página, el sitio que te trajo (como X o Discord), si es teléfono o computadora, el idioma del navegador, el país (obtenido de tu dirección IP con la base de datos gratuita de DB-IP) y botones como Descargar carta. Una segunda visita el mismo día se reconoce con un código hecho a partir de tu dirección IP y tu navegador, que cambia cada día y nunca se guarda. Solo se conservan los totales: ninguna dirección IP, dirección de billetera ni dato del navegador.'],
      ['Registros del servidor', 'Como la mayoría de los sitios web, el servidor registra las solicitudes para mantener el sitio funcionando: el enlace de la página, que incluye cualquier dirección de billetera que hayas buscado, y tu dirección IP. Los registros no se comparten ni se usan para nada más. Las páginas te llegan a través de Amazon CloudFront, una CDN que pasa las solicitudes a este servidor y guarda copias de los archivos propios del sitio (scripts y estilos); ve la misma solicitud y no usa cookies.'],
      ['Código abierto', 'Todo el código es público en GitHub, y el sitio en vivo se construye a partir de él, así que puedes comprobar todo lo anterior. Preguntas o inquietudes: abre un issue.'],
    ],
    viewSource: 'Ver el código', openIssue: 'Abrir un issue',
  },

  // several wallets
  walletsTitle: 'Tus billeteras, juntas', walletsLabel: 'Billeteras',
  walletsLede: (x, s) => `${fmt(x)} ${pl(x, 'billetera', 'billeteras')} en la ${seasonName(s)}, sumadas. Los perfiles, las posiciones y los logros se deciden por billetera, así que se muestran por separado.`,
  walletNoActivity: 'Sin actividad esta temporada', removeWallet: (short) => `Quitar ${short}`,
  addWallet: 'Agregar una billetera', add: 'Agregar',
  addWalletHint: (max) => `Hasta ${max} billeteras. El enlace de esta página incluye sus direcciones, así que compártelo solo si de verdad quieres.`,
  moreWallets: '¿Tienes más de una billetera?', moreWalletsHint: 'Agrega otra dirección para ver tus billeteras sumadas.',

  // yearbook (YearbookCard)
  ybPill: 'ON CHAIN', ybTitle: (season) => `Firma el anuario de la Temporada ${season.replace(/^s/i, '')}`,
  ybLede: (persona) => `Deja on-chain tu perfil, ${persona}, y tus logros, con una línea tuya. El realm los verifica con los datos de la temporada, y otros realms pueden leerlos.`,
  ybMessage: 'Tu línea (opcional)', ybPlaceholder: 'Deja una línea en el anuario', ybSign: 'Firmar con Adena', ybSigning: 'Esperando a Adena…',
  ybPublic: 'Tu firma y tu línea son públicas. Puedes retirarlas, aunque el historial de la cadena guarda rastro.',
  ybTestnet: 'Se firma en la testnet de gno.land (Onyx): la comisión se paga en GNOT de prueba.', ybFaucet: 'Conseguir GNOT de prueba',
  ybCost: 'Unos 0.4 GNOT de prueba: una comisión de unos 0.01 y un depósito de almacenamiento que recuperas si retiras tu firma.',
  ybSigned: (persona) => `Firmado on-chain como ${persona}.`, ybView: 'Ver tu tarjeta on-chain', ybLounge: 'Toma tu asiento en el salón', ybLoungeBar: 'Únete a la barra del salón',
  ybErrAccount: (a) => `Adena está en ${a}. Cambia en Adena a la dirección de este resumen para firmarlo.`,
  ybErrCancel: 'Se canceló la firma.', ybErrLocked: 'Adena está bloqueada. Desbloquéala e inténtalo de nuevo.',
  ybErrNotOnChain: 'Los datos de esta temporada todavía no están on-chain. Inténtalo más tarde.',
  ybErrFunds: 'No tienes suficientes GNOT de prueba para la comisión. Consigue algunos en el faucet e inténtalo de nuevo.',
  ybErrFailed: 'La firma no se completó. Inténtalo de nuevo.',
  ybErrChainDown: 'La testnet no responde. Inténtalo de nuevo en unos minutos.',
  ybChainDown: 'La testnet de gno.land no responde ahora mismo, así que la firma está en pausa. Esta tarjeta lo vuelve a comprobar sola.',
  errWalletDup: 'Esa billetera ya está aquí.', errWalletsMax: (max) => `Hasta ${max} billeteras a la vez.`,
  introSeveral: '¿Varias billeteras? Pega sus direcciones separadas por comas.',
  introPickCta: 'Descubre tu perfil',
  statActiveDays: 'Días activos', statStreak: 'Racha más larga', statDays: (x) => `${fmt(x)} ${days(x)}`,
  combinedRealms: 'Los realms más llamados entre tus billeteras', combinedAchievements: 'Logros, por billetera',
  achievementWallets: (x, of) => `${fmt(x)} de ${fmt(of)} billeteras`,

  // status screens
  loading: 'Contando tus bloques…', loadingShort: 'Cargando…',
  emptyTitle: 'Tu historia empieza la próxima temporada.', emptyTx: (label) => `Transacciones en la ${label}`,
  emptyLive: 'Esta dirección todavía no tiene movimientos on-chain. Haz el primero en gno.land y habrá algo que abrir.',
  emptyFinal: (label) => `Esta dirección no tuvo movimientos on-chain en la ${label} de la mainnet, que ya terminó.`,
  emptyLiveNote: 'La actividad nueva aparece en menos de un minuto.', tryAnother: 'Probar otra dirección', ready: 'LISTO',
  seasonLabel: (s) => `Temporada ${s.replace(/^s/i, '')}`,

  // persona copy
  personaTitle: esTitle,
  personaLine: (id, fallback) => ES_PERSONA[id]?.[1] ?? fallback,
  personaWhy: (d) => {
    const p = d.persona;
    if (!p) return '';
    const s = p.share ? pct(p.share) : '';
    switch (p.id) {
      case 'builder': return `Desplegaste ${fmt(d.deployedRealms.length)} ${pl(d.deployedRealms.length, 'realm', 'realms')} en la mainnet.`;
      case 'validator': return 'Te registraste como operador de validador en gno.land.';
      case 'day-one-explorer': return `Tu primera transacción llegó el día ${d.firstTx?.mainnetDay ?? '?'} de la mainnet.`;
      case 'realm-hopper': { const x = d.realmCount ?? d.topRealms.length; return `Llamaste a ${fmt(x)} ${pl(x, 'realm distinto', 'realms distintos')}.`; }
      case 'defi-pilot': return `El ${s} de tus movimientos pasó por GnoSwap y wugnot.`;
      case 'collector': return `El ${s} de tus movimientos fueron mints y compras de NFT.`;
      case 'player-one': return `El ${s} de tus movimientos fueron en juegos on-chain.`;
      case 'gnot-courier': return `El ${s} de tus movimientos fueron transferencias de GNOT, en ${fmt(d.txCount)} ${txs(d.txCount)}.`;
      case 'first-steps': return `${fmt(d.txCount)} ${txs(d.txCount)}: los primeros pasos.`;
    }
    return '';
  },
  personaRankText: esRankText,
  personaRule: (r: PersonaRule) => {
    switch (r.kind) {
      case 'deployed': return `Desplegaste al menos ${r.min} ${pl(r.min, 'realm', 'realms')} en la mainnet.`;
      case 'valoper': return 'Te registraste como operador de validador en gno.land (r/gnops/valopers).';
      case 'firstDay': return `Tu primera transacción llegó dentro de los primeros ${r.max} días de la mainnet.`;
      case 'realms': return `Llamaste a ${r.min} o más realms distintos.`;
      case 'share': return `Al menos el ${pct(r.min)} de tus movimientos ${ES_CATEGORY[r.category]}.`;
      case 'transfers': return `Sobre todo transferencias de GNOT, con ${r.min} o más transacciones.`;
      case 'fallback': return 'Todos los demás: una o dos transferencias.';
    }
  },
  rankedBy: (m) => `según ${ES_METRIC[m]}`, rankedByFull: (m) => `Clasificación según ${ES_METRIC[m]}.`,
  topPct: (r) => `top ${rankTopPct(r)}%`,
  rankBig: (rank) => `#${fmt(rank)}`, rankOf: (of, id, title) => `de ${fmt(of)} ${esPlural(id, title)}`,
  noRanking: (id) => (id === 'validator' ? 'Sin clasificación: registrarse ya lo es todo.' : 'Sin clasificación: aquí todos están empezando.'),
  seasonPersona: (shared) => (shared ? 'Perfil de la temporada' : 'Tu perfil de la temporada'), howPersonasWork: 'Cómo funcionan los perfiles ↗',
  playStory: (shared) => (shared ? 'Ver la historia' : 'Ver tu historia'),

  // headline stats (page + image download)
  statTransactions: 'Transacciones', statArrived: 'Llegada a la mainnet', statDay: (x) => `Día ${x}`,
  statDeployed: 'Realms desplegados', statSwaps: 'Swaps en GnoSwap', statGas: 'Gas gastado',
  statRank: (p) => (p >= 90 ? { value: `Top ${Math.max(1, 100 - p)}%`, label: 'Direcciones más activas' } : { value: `${p}%`, label: 'Más actividad que' }),
  statGasPer: (x) => `${x} GNOT por transacción`, seasonSwapsNote: (x) => `Unos ${x} al día`,
  glance: 'La temporada de un vistazo',

  // achievements, arrival, timeline
  achievementsTitle: 'Logros', allAchievements: 'Todos los logros ↗', newTag: 'NUEVO',
  collected: (x, of) => `${x} / ${of}`, notEarned: 'todavía no conseguido', achievementsOf: (x) => `${fmt(x)} de ${ACHIEVEMENT_ORDER.length} logros`,
  rarity: (r) => ({ legendary: 'Legendaria', epic: 'Épica', rare: 'Rara', common: 'Común' })[r],
  rarityShare: (share) => `${sharePct(share)} de las direcciones`,
  personaShare: (share) => `${sharePct(share)} de las direcciones obtuvo este perfil`,
  rankTopNote: (p, id, title) => `Top ${p}% entre ${esPlural(id, title)}`,
  flipLabel: (title) => `Insignia ${title}: dale la vuelta para ver los detalles`, flipHint: 'Toca la insignia para darle la vuelta', flipBack: 'Toca para volver',
  downloadCard: 'Descargar carta',
  cardTitle: 'Tu carta', cardOpen: 'Tu carta: mírala de cerca',
  sharedCardTitle: 'Carta de la temporada', sharedCardOpen: 'Carta de la temporada: mírala de cerca',
  cardFlip: 'Dar la vuelta a la carta', cardHint: 'Toca la carta para darle la vuelta. Toca fuera de ella para guardarla.',
  linkPreview: 'Así se ve tu enlace en X y Discord', shareGroup: 'Compartir', saveGroup: 'Guardar',
  againTitle: '¿Otra billetera?', againText: 'Abre desde el principio la temporada de otra dirección, o pega varias para sumarlas.',
  achievement: (id) => ES_ACH[id],
  milestone: (id) => ES_MILESTONE[id], firstTransaction: 'Primera transacción', timelineLabel: 'Cronología de la temporada',
  nextUpTitle: 'Lo próximo', nextUpLede: 'Todavía a tu alcance antes de que termine la temporada.',
  progressText: (p) => {
    switch (p.id) {
      case 'century': return `${fmt(p.have)} de ${fmt(p.need)} transacciones. ${left(p.need - p.have)}`;
      case 'streak': return p.have ? `${fmt(p.have)} de ${fmt(p.need)} días seguidos hasta ahora. Sigue la racha.` : `Ten actividad ${fmt(p.need)} días seguidos (días UTC).`;
      case 'triple-threat': return `${p.have} de ${p.need} listos. Te falta probar: ${andList((p.missing ?? []).map((m) => ES_TRY[m]))}.`;
      case 'citizen': return 'Vota en una propuesta de gobernanza de GovDAO o de GnoSwap.';
      case 'regular': return `${fmt(p.have)} de ${fmt(p.need)} días activos. ${left(p.need - p.have)}`;
      case 'flawless': return `${fmt(p.have)} de ${fmt(p.need)} transacciones, ninguna fallida. Sigue así.`;
      case 'token-gardener': return 'Abre o haz staking de una posición en GnoSwap, o delega GNS.';
    }
  },
  arrivedOn: (date, shared) => `${shared ? 'Llegó' : 'Llegaste'} el ${esDate(date)}`,
  day: 'DÍA',
  arrivalSub: (day) => (day === 1 ? 'Estuviste desde el principio.' : 'de la mainnet'),
  arrivalText: (d) => {
    const a = d.arrival;
    if (!a) return null;
    if (a.order) return `#${fmt(a.order)} de ${fmt(a.of)} en llegar a la mainnet`;
    return a.tier ? `Entre las primeras ${fmt(a.tier)} direcciones de la mainnet` : null;
  },
  viewFirstTx: 'Ver tu primera transacción',

  // activity
  sentThisSeason: 'Esta temporada enviaste', txPlural: txs,
  leastActive: 'Menos actividad', mostActive: 'Más actividad', activityLead: (p) => (p < 25 ? 'Apenas entrando en calor. ' : ''),
  moreActiveThan: (p) => ['Más actividad que el ', `${p}%`, ' de las direcciones'] as const,

  // calendar and day list
  calendarKicker: (shared) => (shared ? 'La temporada, semana a semana' : 'Tu temporada, día a día'),
  activeDays: (x) => pl(x, 'día activo', 'días activos'),
  streak: (x) => `Racha más larga: ${fmt(x)} ${pl(x, 'día seguido', 'días seguidos')}`,
  perDay: 'Transacciones por día', perWeek: 'Días activos por semana',
  hintDay: 'Pasa el cursor o usa las flechas; haz clic en un día para ver su lista', hintWeek: 'Pasa el cursor sobre una semana o usa las flechas',
  dayText: (c: CalendarCell) => (c.future ? `El ${esShort(c.date)} todavía no llega` : c.count ? `${fmt(c.count)} ${txs(c.count)} el ${esShort(c.date)}` : `Sin actividad el ${esShort(c.date)}`),
  weekText: (c: CalendarCell, start: string, i: number) => (c.future ? `La semana del ${esWeek(i, start)} todavía no llega` : `${c.count} de 7 días con actividad, semana del ${esWeek(i, start)}`),
  less: 'Menos', more: 'Más', zeroDays: '0 días', sevenDays: '7 días',
  daysWithTx: (x) => `${fmt(x)} ${days(x)} con transacciones`,
  activeDaysInAll: (x) => `${fmt(x)} ${pl(x, 'día activo', 'días activos')} en total`,
  colDay: 'Día', colWeek: 'Semana del', colTransactions: 'Transacciones', colActiveDays: 'Días activos', ofSeven: (x) => `${x} de 7`,
  noActivityYet: 'Todavía no hay actividad.', chart: 'Gráfico', table: 'Tabla', viewOf: (label) => `${label}: vista`, asTable: (label) => `${label} como tabla`,
  dayTitle: (date, count) => [esShort(date), `· ${fmt(count)} ${txs(count)}`] as const,
  dayRegion: (date) => `Transacciones del ${esShort(date)}`, closeDay: 'Cerrar el día',
  dayLoadFailed: 'No se pudo cargar este día.', tryAgain: 'Intentar de nuevo',
  dayTxAction: (t: DayTx) => {
    switch (t.kind) {
      case 'call': return { action: t.func || 'Llamada', path: t.path };
      case 'send': return { action: 'Envió GNOT' };
      case 'deploy': return { action: 'Desplegó', path: t.path };
      case 'run': return { action: 'Ejecutó un script' };
    }
    return { action: 'Transacción' };
  },
  moreMessages: (x) => `+${x} ${pl(x, 'mensaje más', 'mensajes más')}`, gnoscan: 'Gnoscan',
  txAt: (time) => `Transacción de las ${time} en Gnoscan`, moreThatDay: (x) => `+${fmt(x)} más ese día en Gnoscan`,
  moreThatDayFrom: (x, short) => `+${fmt(x)} más de ${short} ese día en Gnoscan`, fromWallet: (short) => `Desde ${short}`,
  timesUtc: 'Las horas están en UTC.', pages: 'Páginas', range: (a, b, of) => `${fmt(a)}–${fmt(b)} de ${fmt(of)}`,
  prevPage: 'Página anterior', nextPage: 'Página siguiente', page: (x) => `Página ${x}`,

  // time of day
  clockKicker: 'Tu día en gno.land', chronotype: (id) => ES_CHRONO[id],
  chronotypeLine: (t) => `El ${Math.round(t.share * 100)}% de tus transacciones cayó entre las ${hourLabel(t.from)} y las ${hourLabel(t.from + 6)}.`,
  perHour: 'Transacciones por hora del día', colHour: 'Hora',
  hourText: (h, x) => `${fmt(x)} ${txs(x)} a las ${hourLabel(h)}–${String(h).padStart(2, '0')}:59`,
  hourLabel, hintHour: 'Pasa el cursor o usa las flechas',
  busiestHour: (h) => ['Hora más movida: ', hourLabel(h)] as const,
  clockTz: (tz, rounded) => `Horas en tu zona horaria (${tz})${rounded ? ', redondeadas a la hora más cercana' : ''}.`,

  // realms, DeFi, fuel, builder, governance
  realmOrderText: (r: TopRealm) => (r.callers
    ? r.order ? `#${fmt(r.order)} de ${fmt(r.callers)} ${pl(r.callers, 'dirección', 'direcciones')}` : `${fmt(r.callers)} ${pl(r.callers, 'dirección', 'direcciones')}`
    : null),
  realmOrderLine: (r: TopRealm) => (r.order && r.callers
    ? r.order === 1 ? 'Fuiste la primera dirección en llamarlo.' : `Fuiste la dirección #${fmt(r.order)} de ${fmt(r.callers)} en llamarlo.`
    : null),
  callersNote: 'Direcciones en orden de su primera llamada; no se cuentan quien desplegó el realm ni los bots.',
  mostCalledRealm: 'Tu realm más llamado', callPlural: (x) => pl(x, 'llamada', 'llamadas'),
  callsCount: (x) => `${fmt(x)} ${pl(x, 'llamada', 'llamadas')}`,
  madeThisSeason: 'Esta temporada hiciste', swapPlural: (x) => pl(x, 'swap en GnoSwap', 'swaps en GnoSwap'),
  weeklySwaps: 'Swaps por semana', busiestWeek: 'Semana más movida: ', swapsShort: (x) => `${x} ${pl(x, 'swap', 'swaps')}`,
  weeklySwapsLabel: (weeks, range, x) => `Swaps semanales a lo largo de ${weeks} ${pl(weeks, 'semana', 'semanas')}. La semana más movida fue ${range}, con ${x} ${pl(x, 'swap', 'swaps')}.`,
  favoritePair: 'Par favorito: ',
  topPairText: (d) => { const p = d.defi?.topPair; return p ? `${p.tokens[0]} ↔ ${p.tokens[1]} · ${fmt(p.swaps)} ${pl(p.swaps, 'swap', 'swaps')}` : null; },
  defiLines: (d) => {
    const s = d.defi ?? {};
    const rows: [number | undefined, string, string][] = [
      [s.positions, 'posición abierta', 'posiciones abiertas'],
      [s.liquidityMoves, 'cambio de liquidez', 'cambios de liquidez'],
      [s.feesCollected, 'cobro de comisiones', 'cobros de comisiones'],
      [s.staked, 'posición en staking', 'posiciones en staking'],
      [s.rewardsClaimed, 'recompensa reclamada', 'recompensas reclamadas'],
    ];
    return rows.filter(([x]) => x).map(([x, one, many]) => ({ value: fmt(x!), label: pl(x!, one, many) }));
  },
  moreOnGnoSwap: 'Más en GnoSwap',
  portfolio: 'Abrir tu portafolio en GnoSwap', portfolioHint: 'Conecta esta billetera en GnoSwap para ver sus posiciones.',
  burned: 'Quemaste', gasSpent: 'GNOT en gas', perTx: (x) => ['Eso es ', `${x} GNOT`, ' por transacción. '] as const,
  fuelLine: (gas) => (gas >= GAS_TIERS.HIGH_FROM ? 'Mantuviste a los validadores bien alimentados.' : gas >= GAS_TIERS.MID_FROM ? 'Un consumo constante. Cada bloque contó.' : 'Tu billetera casi ni lo notó.'),
  successText: (d) => {
    if (!d.failedTxs) return d.txCount >= 5 ? 'Todas tus transacciones se completaron.' : '';
    const rate = Math.floor((d.txCount / (d.txCount + d.failedTxs)) * 100);
    return `El ${rate}% de tus transacciones se completó (${fmt(d.failedTxs)} ${pl(d.failedTxs, 'fallida', 'fallidas')}).`;
  },
  deployed: 'Desplegaste', realmPlural: (x) => pl(x, 'realm', 'realms'), builderHeadline: (d) => esBuilderHeadline(d),
  realmUseText: (r: RealmReport) => (r.calls
    ? `${fmt(r.calls)} ${pl(r.calls, 'llamada', 'llamadas')} de ${fmt(r.callers)} ${pl(r.callers, 'dirección', 'direcciones')}`
    : 'Nadie más lo ha llamado todavía'),
  moreRealms: (x) => `+${fmt(x)} más`,
  govKicker: 'En la gobernanza de GovDAO de gno.land y de GnoSwap hiciste',
  governanceLines: (d) => {
    const g = d.governance ?? {};
    const rows: [number | undefined, string, string][] = [
      [g.votes, 'voto', 'votos'], [g.proposals, 'propuesta', 'propuestas'], [g.delegations, 'delegación de GNS', 'delegaciones de GNS'],
    ];
    return rows.filter(([x]) => x).map(([x, one, many]) => ({ value: fmt(x!), label: pl(x!, one, many) }));
  },

  // share
  shareTitle: 'Comparte tu Wrapped', shareToX: 'Compartir en X', copyDiscord: 'Copiar para Discord', copyLink: 'Copiar enlace',
  downloadImage: 'Descargar imagen', shareHint: 'El enlace y las imágenes nunca muestran tu dirección.',
  copied: 'Copiado: pégalo en Discord', linkCopied: 'Enlace copiado', copyFailed: 'No se pudo copiar', saved: (f) => `Se guardó ${f}`,
  saveFailed: 'No se pudo guardar la imagen', sharePost: esSharePost,
  getYourOwn: 'Consigue tu propio Realm Wrapped', unwrapOwn: 'Abre el tuyo',
  sharedLede: (s) => `Alguien compartió contigo su ${seasonName(s)} de gno.land. Pega tu dirección o conecta Adena para abrir la tuya.`,
  shareCardAlt: (title, x) => `Carta para compartir: ${title}, ${fmt(x)} ${txs(x)}`,

  // since your last visit
  sinceVisit: (since) => `Desde tu última visita, el ${since}`, sinceVisitRegion: 'Desde tu última visita', dismiss: 'Cerrar',
  visitDiff: (prev, d) => {
    // the same changes as wrapped.ts visitDiff, in Spanish
    const cur = visitSnapshot(d);
    const more = (x: number, one: string, many: string) => (x > 0 ? `+${fmt(x)} ${pl(x, one, many)}` : '');
    const gas = Number((cur.gasFeeGnot - prev.gasFeeGnot).toFixed(4));
    const won = ACHIEVEMENT_ORDER.filter((id) => cur.achievements.includes(id) && !prev.achievements.includes(id));
    return [
      more(cur.txCount - prev.txCount, 'transacción', 'transacciones'),
      ...won.map((id) => `Nuevo logro: ${ES_ACH[id].title}`),
      prev.persona && cur.persona && prev.persona !== cur.persona ? `Nuevo perfil: ${esFromEnglish(prev.persona)} → ${esFromEnglish(cur.persona)}` : '',
      prev.persona === cur.persona && prev.rank && cur.rank && cur.rank < prev.rank
        ? `Subiste ${fmt(prev.rank - cur.rank)} ${pl(prev.rank - cur.rank, 'puesto', 'puestos')} en tu perfil: #${fmt(prev.rank)} → #${fmt(cur.rank)}` : '',
      more(cur.swaps - prev.swaps, 'swap', 'swaps'),
      more(cur.realms - prev.realms, 'realm nuevo llamado', 'realms nuevos llamados'),
      more(cur.deployed - prev.deployed, 'realm desplegado', 'realms desplegados'),
      more(cur.activeDays - prev.activeDays, 'día activo', 'días activos'),
      gas > 0 ? `+${fmtGas(gas)} GNOT en gas` : '',
    ].filter(Boolean);
  },
  visitDate: (iso) => esShort(new Date(iso).toISOString().slice(0, 10)),

  // compare
  compareFriend: 'Compárate con alguien: pega su enlace para compartir', compareMine: '¿Ya tienes el tuyo? Compáralo con este',
  theirLink: 'Su enlace para compartir', yourLink: 'Tu enlace para compartir', compare: 'Comparar',
  compareErr: 'Eso no parece un enlace para compartir. Termina en /s/ y un ID de 12 caracteres.',
  compareTitle: 'Dos resúmenes, lado a lado',
  compareLede: (s) => `${seasonName(s)} de gno.land, comparada a partir de dos enlaces para compartir. No se muestra ninguna de las dos direcciones.`,
  openRecap: 'Abrir resumen', compareAnother: 'Comparar otro', compareAnotherHint: 'Pega otro enlace para compartir y ponlo junto a A.',
  compareCaption: 'Resumen A y resumen B; ▲ marca cuál va adelante en cada fila', stat: 'Dato', ahead: 'adelante', noneYet: 'Todavía nada',
  compareLabel: (label) => ({
    Transactions: 'Transacciones', 'More active than': 'Más actividad que', 'Arrived on mainnet': 'Llegada a la mainnet', 'Active days': 'Días activos',
    'Longest streak': 'Racha más larga', 'Realms called': 'Realms llamados', 'Swaps on GnoSwap': 'Swaps en GnoSwap', 'Realms deployed': 'Realms desplegados',
    Achievements: 'Logros', 'Gas spent': 'Gas gastado',
  } as Record<string, string>)[label] ?? label,
  comparison: 'Comparación', persona: 'Perfil',
  recapWeeks: (side, weeks) => `Resumen ${side}: ${weeks.join(', ')} días activos por semana`,
  weekOf: (range, x) => `Semana del ${range}: ${x} de 7 días`,

  // persona detail (/personas/<id>)
  personaDetailsLabel: (title) => `${title}: detalles`, personaMore: 'Detalles →',
  allPersonas: '← Todos los perfiles', personaOf: (i, total) => `${String(i).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
  personaOrder: (i) => (i === 0 ? 'Se revisa primero.' : `Se revisa en el puesto ${i + 1}, solo si no encaja ${i === 1 ? 'el anterior' : `ninguno de los ${i} anteriores`}.`),
  statsTitle: (id, title) => `Cómo vivieron la temporada los ${esPlural(id, title)}`,
  medianTxs: 'Transacciones (mediana)', medianDays: 'Días activos (mediana)', busiestTime: 'Hora más activa del día (tu zona horaria)',
  realmsTheyUsed: 'Los realms que más llamaron', ofThem: (x) => `${fmt(x)} de ellos`,
  achievementsTheyHold: 'Logros que tienen', heldBy: (p) => `${p} de ellos`,
  pdHours: (tz) => `Cuándo estuvieron on-chain (${tz})`,
  top10Line: (x, m) => `El 10% superior tiene ${fmt(x)} o más ${ES_METRIC[m]}.`,
  fewerThan5: 'menos de 5', smallGroups: 'Se omite todo lo que se cuente sobre menos de 5 direcciones; los bots también se omiten.',
  prevPersona: 'Perfil anterior', nextPersona: 'Perfil siguiente', personaStatsNone: 'Todavía no hay estadísticas.',

  // personas page
  personasTitle: 'Nueve perfiles, uno por dirección',
  personasLede: 'Tu perfil no es una puntuación ni una posición. Es una etiqueta elegida según tu actividad on-chain de esta temporada: las reglas de abajo se revisan en orden, y la primera que encaja es la tuya.',
  personasUnavailable: 'Los datos de los perfiles no están disponibles en este momento.',
  ofAddresses: (p) => `${p.toFixed(1)}% de las direcciones`,
  shareOfAddresses: (p, x) => `${p < 1 ? p.toFixed(1) : Math.round(p)}% · ${fmt(x)} ${pl(x, 'dirección', 'direcciones')}`,
  achievementsLede: 'Además de tu perfil, puedes coleccionar cualquiera de estos. Aparecen en tu resumen cuando los tienes.',
  achievementShare: (p, x) => `${p.toFixed(1)}% · ${fmt(x)} ${pl(x, 'dirección', 'direcciones')}`,
  personasNote: (x, s, asOf) => `Basado en ${fmt(x)} direcciones con actividad en la ${seasonName(s)}, con datos al ${asOf}. Los "movimientos" son los mensajes dentro de tus transacciones; wugnot cuenta como DeFi porque envuelve GNOT para GnoSwap. Tu posición dentro de tu perfil aparece en tu propio resumen y en lo que decidas compartir; no hay una lista pública de posiciones.`,
  findPersona: 'Descubre tu perfil', wholeSeason: 'Toda la temporada →',

  // season page
  seasonTitle: (s) => `${seasonName(s)}, todo gno.land`,
  seasonLede: (final) => `Cada dirección, cada realm y cada bloque de la temporada${final ? '' : ' hasta ahora'}: el resumen de la propia cadena, hecho con los mismos datos públicos que el tuyo.`,
  seasonUnavailable: 'Los datos de la temporada no están disponibles en este momento.', inNumbers: 'La temporada en números',
  seasonStats: { addresses: 'Direcciones', transactions: 'Transacciones', swaps: 'Swaps en GnoSwap', deployed: 'Realms desplegados', gas: 'GNOT gastado en gas' },
  busiestDay: 'Día más movido: ', newAddresses: 'Direcciones nuevas por día',
  arrivalsLine: (total, final) => `${fmt(total)} ${pl(total, 'dirección', 'direcciones')} ${final ? 'esta temporada' : 'hasta ahora'}`,
  mostArrived: '; el día con más llegadas fue el ', mostUsedRealms: (x) => `Realms más usados, por direcciones que los llamaron (${fmt(x)} ${pl(x, 'realm llamado', 'realms llamados')} en total)`,
  addressesWord: 'direcciones', seasonNote: (asOf) => `Datos al ${asOf}. Se cuentan las transacciones exitosas; los días son UTC. La ruta de un realm puede contener la dirección de quien lo desplegó, como en cualquier explorador.`,
  findRecap: 'Encuentra tu resumen', personasAndAchievements: 'Perfiles y logros →',
  peak: (text) => `Pico: ${text}`, nothingYet: 'Todavía nada.', inAll: (x, unit) => `${fmt(x)} ${unit} en total`,
  unitTx: ['transacción', 'transacciones'] as const, unitNewAddress: ['dirección nueva', 'direcciones nuevas'] as const,
  dayValue: (x, unit, date) => `${fmt(x)} ${pl(x, unit[0], unit[1])} el ${esShort(date)}`,
  dayFuture: (date) => `El ${esShort(date)} todavía no llega`,

  // story
  story: {
    label: 'Historia de la temporada', close: 'Cerrar la historia', paused: ' · EN PAUSA', hint: 'Toca o → para avanzar · mantén presionado para pausar',
    introTitle: (shared, s) => `${shared ? 'Una' : 'Tu'} ${seasonName(s)} en gno.land`, introLine: 'Vamos a abrirla.',
    introLineFinal: 'La temporada terminó. Así fue.', complete: (s) => `TEMPORADA ${n(s)} · COMPLETA`,
    arrived: (shared, date) => `${shared ? 'Llegó' : 'Llegaste'} el ${esDate(date)}`,
    dayOne: 'Aquí desde el principio.', ofMainnet: 'de la mainnet',
    sent: (shared) => `Esta temporada ${shared ? 'envió' : 'enviaste'}`,
    moreActive: (p) => ['Más actividad que el ', `${p}%`, ' de las direcciones.'] as const,
    showedUp: (shared) => (shared ? 'Tuvo actividad' : 'Tuviste actividad'), dayPlural: days,
    streak: (x) => ['Racha más larga: ', `${fmt(x)} ${pl(x, 'día seguido', 'días seguidos')}`, '.'] as const,
    byTheClock: 'Según el reloj, eres', clockSub: (h, tz) => `Hora más movida: ${hourLabel(h)} (${tz})`,
    topRealm: (shared) => `${shared ? 'Su' : 'Tu'} realm más llamado`,
    callsMostly: (x, fn) => `${pl(x, 'llamada', 'llamadas')}, sobre todo a ${fn}`,
    onGnoSwap: (shared) => `En GnoSwap ${shared ? 'hizo' : 'hiciste'}`, swapPlural: (x) => pl(x, 'swap', 'swaps'),
    deployed: (shared) => (shared ? 'Desplegó' : 'Desplegaste'),
    builderLine: (d) => esBuilderHeadline(d, d.shared),
    hadSay: (shared) => (shared ? 'Hizo oír su voz' : 'Hiciste oír tu voz'), unlocked: (shared) => (shared ? 'Desbloqueó' : 'Desbloqueaste'),
    persona: (shared) => `${shared ? 'Su' : 'Tu'} perfil de la temporada`,
    outro: (shared, s, final) => `Así ${final ? 'fue' : 'va'} ${shared ? 'su' : 'tu'} ${seasonName(s)}.`,
  },

  // image download
  imagePersona: 'Tu perfil de la temporada', imageTopRealm: 'Realm principal',
};
