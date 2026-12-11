/**
 * Copy in Simplified Chinese (zh-Hans), in the same shapes as the English and Korean copy in i18n.ts.
 * Like the Korean block it has its own grammar and date formats (9月12日, 2026年9月12日) instead of
 * reusing the English display rules from wrapped.ts. Persona names come from the batch in English, so
 * they're translated here by persona id.
 */
import type { Copy } from './i18n';
import {
  ACHIEVEMENT_ORDER, fmt, fmtGas, GAS_TIERS, hourLabel, PATH_MAX, rankTopPct, SHARE, shareLink, sharePct, truncMid, visitSnapshot, xLength, X_MAX,
  type AchievementId, type CalendarCell, type Chronotype, type DayTx, type MilestoneId, type PersonaRule, type Progress, type RankMetric,
  type RealmReport, type Season, type WrappedData,
} from './wrapped';

const n = (s: Season) => s.id.replace(/^s/i, '');

const MON = (iso: string) => Number(iso.slice(5, 7));
const DAY = (iso: string) => Number(iso.slice(8, 10));
const zhShort = (iso: string) => `${MON(iso)}月${DAY(iso)}日`;
const zhDate = (iso: string) => `${iso.slice(0, 4)}年${zhShort(iso)}`;
function zhWeek(i: number, start: string): string {
  const s = new Date(Date.parse(start) + i * 7 * 864e5).toISOString().slice(0, 10);
  const e = new Date(Date.parse(s) + 6 * 864e5).toISOString().slice(0, 10);
  return MON(s) === MON(e) ? `${zhShort(s)}–${DAY(e)}日` : `${zhShort(s)}–${zhShort(e)}`;
}

const ZH_PERSONA: Record<string, [string, string]> = {
  builder: ['建设者', '亲手把代码部署到了主网。'],
  validator: ['验证者', '主动报名，一起维护这条链。'],
  'day-one-explorer': ['首日探险家', '地图还没画好，你就已经到了。'],
  'realm-hopper': ['Realm 漫游者', '从不在一个 Realm 里久留。'],
  'defi-pilot': ['DeFi 领航员', '兑换、做池、质押，GnoSwap 就是大本营。'],
  collector: ['收藏家', '在 gno.land 各处铸造和购入。'],
  'player-one': ['头号玩家', '把最多的时间花在了链上游戏里。'],
  'gnot-courier': ['GNOT 快递员', '在钱包之间勤快地搬运 GNOT。'],
  'first-steps': ['新手上路', '谁都有第一次。'],
};
const zhTitle = (id: string, fallback: string) => ZH_PERSONA[id]?.[0] ?? fallback;
const ZH_METRIC: Record<RankMetric, string> = {
  deployed: '部署的 Realm 数', firstTx: '首笔交易时间', realms: '调用的 Realm 数', defi: 'GnoSwap·wugnot 操作数',
  collect: 'NFT 铸造·购买数', play: '链上游戏操作数', transfer: 'GNOT 转账数',
};
const ZH_CATEGORY: Record<string, string> = { defi: 'GnoSwap 和 wugnot', collect: 'NFT 铸造和购买', play: '链上游戏' };
const pct = (x: number) => `${Math.round(x * 100)}%`;
const pioneerPath = (p: string) => truncMid(p, PATH_MAX.realmRow) ?? p;

const ZH_ACH: Record<AchievementId, { title: string; rule: string; text: (v?: number, realms?: string[]) => string }> = {
  early: { title: '先遣队', rule: '主网最早到达的 1,000 个地址之一。', text: (v) => `主网最早到达的 ${fmt(v ?? 1000)} 个地址之一。` },
  pioneer: {
    title: 'Realm 开拓者', rule: '在有 50 个以上地址使用的 Realm 中，是最早调用它的 10 个地址之一（部署者不计）。',
    text: (v = 1, realms) => (realms?.length
      ? (v === 1 ? `最早调用 ${pioneerPath(realms[0])} 的 10 个地址之一。` : `在 ${fmt(v)} 个热门 Realm 中都是最早调用的 10 个地址之一，包括 ${pioneerPath(realms[0])}。`)
      : (v === 1 ? '最早调用某个热门 Realm 的 10 个地址之一。' : `在 ${fmt(v)} 个热门 Realm 中都是最早调用的 10 个地址之一。`)),
  },
  citizen: { title: '链上公民', rule: '对 gno.land GovDAO 或 GnoSwap 治理提案投过票或发起过提案。', text: (v = 1) => `本赛季参与治理投票·提案 ${fmt(v)} 次。` },
  streak: { title: '连续打卡', rule: '连续 3 天以上有活动（按 UTC 日计）。', text: (v) => `连续 ${fmt(v ?? 3)} 天在 gno.land 上活动。` },
  'triple-threat': { title: '三项全能', rule: 'DeFi、NFT、链上游戏都用过。', text: () => 'DeFi、NFT、链上游戏，三样全都玩过。' },
  'gas-saver': { title: '省 Gas 达人', rule: '交易 5 笔以上，且单笔 Gas 处于最低的 10%。', text: () => '本赛季单笔 Gas 最低的一批人之一。' },
  'validators-friend': { title: '验证者之友', rule: '支付的 Gas 总额位列前 10%。', text: () => 'Gas 总额前 10%，验证者感谢你。' },
  century: { title: '百笔俱乐部', rule: '本赛季交易 100 笔以上。', text: (v) => `本赛季交易 ${fmt(v ?? 100)} 笔。` },
  regular: { title: '常客', rule: '本赛季活跃 30 天以上（按 UTC 日计）。', text: (v) => `本赛季活跃 ${fmt(v ?? 30)} 天。` },
  flawless: { title: '零失误', rule: '本赛季交易 20 笔以上，且一笔都没有失败。', text: (v) => `交易 ${fmt(v ?? 20)} 笔，失败 0 笔。` },
  'token-gardener': { title: '代币园丁', rule: '在 GnoSwap 开过或质押过仓位，或委托过 GNS。', text: () => '你在 GnoSwap 上种下了代币。' },
};
const ZH_TRY: Record<NonNullable<Progress['missing']>[number], string> = { defi: 'DeFi', collect: 'NFT', play: '链上游戏' };
const ZH_CHRONO: Record<Chronotype, string> = { 'night-owl': '夜猫子', 'early-bird': '早起鸟', afternoon: '午后常客', evening: '晚间常客' };
const ZH_MILESTONE: Record<MilestoneId, string> = { 'first-swap': 'GnoSwap 首次兑换', 'first-collect': '首次铸造或购买 NFT', 'first-deploy': '首次部署 Realm', 'tx-100': '第 100 笔交易' };

function zhSharePost(d: WrappedData): string {
  // the same lines as the Korean post; X counts CJK characters as 2, so check the length too
  const p = d.percentile || 0;
  const rank = p >= 50 ? `地址中前 ${Math.max(1, 100 - p)}%` : p >= 25 ? `比 ${p}% 的地址更活跃` : '';
  const day = d.firstTx?.mainnetDay;
  const lines = [
    d.persona?.title && `🏷️ 角色：${zhTitle(d.persona.id, d.persona.title)}`,
    `📈 交易 ${fmt(d.txCount)} 笔${rank ? ` · ${rank}` : ''}`,
    day ? `🚀 ${day === 1 ? '主网首日就已加入' : `主网第 ${day} 天加入`}${d.arrival?.tier && d.arrival.tier <= 1000 ? ` · 最早的 ${fmt(d.arrival.tier)} 个地址之一` : ''}` : '',
    d.deployedRealms?.length ? `🛠️ 部署了 ${fmt(d.deployedRealms.length)} 个 Realm` : '',
    d.swaps?.count ? `🔄 GnoSwap 兑换 ${fmt(d.swaps.count)} 次` : '',
  ].filter(Boolean) as string[];
  const link = shareLink(d), tag = SHARE.HASHTAG;
  const head = `我在 gno.land 的主网第 ${n(d.season)} 赛季${d.final ? '最终回顾' : ''} 🎁`;
  const build = (body: string[]) => [head, '', ...body, '', '来拆开你的 👇', link, '', tag].join('\n');
  let post = build(lines);
  for (let k = lines.length - 1; k >= 2 && xLength(post) > X_MAX; k--) post = build(lines.slice(0, k)); // optional lines go first
  return post;
}

export const zh: Copy = {
  // chrome
  viewOnGnoscan: '在 Gnoscan 查看', share: '分享', home: 'Realm Wrapped 首页', language: '语言',
  siteNav: '网站', navPersonas: '角色', navSeason: '赛季', themeToDark: '深色主题', themeToLight: '浅色主题',
  notFoundTitle: '这个链接里什么都没有。', notFoundText: '可能是输错了，或者页面已经移走。你的回顾只差一个地址。', notFoundHome: '前往 Realm Wrapped',
  dataAsOf: (d) => `数据截至 ${d} · `, builtFrom: '基于公开链上数据生成', finalResults: '最终结果',
  updatedLive: '实时更新', source: '源代码', noTrackers: '无 Cookie、无追踪', privacyLink: '隐私', unwrapAnother: '查看其他地址', full: '完整', short: '精简',
  openOnGnoscan: (w) => `在 Gnoscan 打开 ${w}`,
  live: 'LIVE', final: 'FINAL', liveLabel: '实时赛季数据', finalLabel: '赛季最终数据',
  addresses: (x) => `${fmt(x)} 个地址`, transactions: (x) => `${fmt(x)} 笔交易`,
  block: (h) => `区块 #${fmt(h)}`, blockOnGnoscan: (h) => `在 Gnoscan 查看区块 ${fmt(h)}`,
  countdown: (s, left) => (left === 0 ? `主网第 ${n(s)} 赛季最后一天` : `距主网第 ${n(s)} 赛季结束还有 ${fmt(left)} 天`),
  date: zhDate, short_: zhShort, week: zhWeek, month: (m) => `${m + 1}月`, badge: (t) => `${t} 徽章`,

  // intro
  heroTop: (s) => `gno.land 主网第 ${n(s)} 赛季`, heroMain: '回顾',
  heroSubNumbers: (a, t) => `到目前为止共 ${fmt(a)} 个地址、${fmt(t)} 笔交易。看看这个赛季过得怎么样，你又处在什么位置。`,
  heroSub: '看看 gno.land 主网这个赛季过得怎么样，你又处在什么位置。',
  addrPlaceholder: '粘贴 g1… 地址',
  bandAction: '查看我的赛季',
  numTitle: '用数字回看主网的第一个赛季',
  numAddresses: '个地址来到了主网', numTransactions: '笔交易完成上链', numDeployed: '个 Realm 被部署',
  numArrivalsNote: '每日新增地址', numTxsNote: '每日交易数', numCalledNote: (x) => `共有 ${fmt(x)} 个不同的 Realm 被调用`,
  topTitle: '本赛季 Top 5 Realm', topCalls: '调用', topCallers: '调用过的地址',
  topShare: (p) => `占本赛季全部交易的 ${p}%`,
  topRowAddrs: (x) => `${x} 个地址`, codeCopy: '复制路径', codeCopied: '已复制', codeMostCalled: '// 调用最多', codeOnGnoweb: '在 gno.land 上阅读代码',
  codeRank: (k, addrs) => `// 赛季第 ${k} 名 · ${addrs} 个地址调用过`,
  crowdTitle: '谁来了',
  crowdMedian: (txs, days) => `通常是 ${fmt(days)} 天内 ${fmt(txs)} 笔交易`,
  crowdDays: (txs, days) => `${days} 天内共 ${txs} 笔交易，逐日分布`,
  setTitle: (season) => `第 ${season} 赛季卡组`,
  setText: '九张卡，每个角色一张，全部来自本赛季的真实数据。获得某个角色的地址越少，那张卡就越稀有。打开你的回顾，领取属于你的那张。',
  setAddresses: '地址数', setMedianTxs: '交易数中位数', setMedianDays: '活跃天数中位数', setMostEarned: '最常获得',
  setCardOpen: (title) => `${title} 卡：凑近看看`, setCardTitle: '卡组中的一张',
  busiest: (d) => `笔交易，发生在 ${zhDate(d)}，本赛季最忙的一天`,
  ybCountLine: (x) => x === 0
    ? ['第 1 赛季纪念册还没有人签名。第一行可以是你的。', '', '']
    : ['第 1 赛季纪念册已有 ', `${fmt(x)} 人`, '签名，每一个都经过链上验证。'],
  ybOpenRealm: '在 gnoweb 查看纪念册',
  demoTitle: '试试在纪念册上签名', demoSign: '用 Adena 签署演示', demoSigned: '已在演示纪念册上签名。',
  demoLede: '没有第 1 赛季的活动也没关系。纪念册有一个人人可签的演示赛季：用任意 Adena 地址签名，看同一个 Realm 把你的一句话记上链。',
  howTitle: '先看你的赛季，再留下你的签名',
  howText: '用真实的主网活动打开你的回顾，不暴露地址地分享出去，再在纪念册上签名。链会先核验你的角色，再收下你的那一行。',
  closeTitle: '赛季是由来过的人一起写成的。',
  closeText: '打开你的赛季，在纪念册里留下一行。',
  winAlt: '回顾页顶部：Realm 漫游者角色、像素徽章和排名',
  winCaption: '示例回顾，数据为虚构活动。',
  connectAdena: '连接 Adena', walletAddress: '钱包地址', unwrap: '拆开看看',
  trySample: '试试示例：', sampleActive: '活跃钱包', sampleEmpty: '无活动',
  meetPersonas: '查看 9 种赛季角色 →',
  errEmpty: '请先粘贴一个 g1… 地址。', errInvalid: '这看起来不像 gno.land 地址。它以 g1 开头，共 40 个字符。',
  errAdenaRead: '无法从 Adena 读取地址，请在下方直接粘贴。', errAdenaCancel: 'Adena 连接已取消。请重试，或在下方粘贴地址。',
  errAdenaLocked: 'Adena 已锁定。请解锁后重试，或在下方粘贴地址。',
  adenaUnsupportedTitle: 'Adena 需要在电脑上使用',
  adenaUnsupportedBody: 'Adena 是电脑上 Chrome、Edge、Brave 和 Firefox 的浏览器扩展。请在那里打开本页面进行连接。',
  adenaInstallTitle: '尚未安装 Adena',
  adenaInstallBody: (store) => `请从 ${store} 安装，然后刷新本页面进行连接。`,
  adenaStore: { chromium: 'Chrome 应用商店', firefox: 'Firefox 附加组件' },
  adenaNoAccountTitle: 'Adena 里还没有钱包',
  adenaNoAccountBody: 'Adena 已安装，但里面还没有钱包。',
  adenaNoAccountSteps: ['从浏览器工具栏打开 Adena（可能在拼图图标里）', '创建新钱包，或导入已有钱包', '回到这里再试一次'],
  installAdena: '安装 Adena', reloadPage: '刷新本页面', pasteAddress: '改为粘贴地址', copyPageLink: '复制本页链接',
  or: '或', adenaSteps: '步骤',

  // privacy page
  privacy: {
    title: 'Realm Wrapped 知道你的什么',
    lede: '很少。它只读取公开的 gno.land 链上数据并展示给你。没有账号，没有 Cookie，也没有追踪器。',
    sections: [
      ['无 Cookie，无追踪器', '本站不设置任何 Cookie，也不加载分析脚本、广告或其他第三方脚本。你的浏览器只与本站通信，字体和图标也由本站提供。'],
      ['只用公开链上数据', '回顾基于公开的 gno.land 交易索引器生成，也就是任何人都能在 Gnoscan 上看到的那些交易。你粘贴的地址只用于查询它的回顾。'],
      ['你的 Adena 钱包', '“连接 Adena”只向 Adena 请求一样东西：你的地址。本站从不请求 Adena 签名或发送任何内容，你随时可以在 Adena 的已连接网站中断开连接。'],
      ['分享链接', '分享链接里是一个随机 ID，而不是你的地址；链接背后的回顾也去掉了能直接指向你地址的信息：交易哈希、你确切的到达顺序、逐日活动。但其中的数字仍是公开数据，有心人可能拿去和链上数据比对。多钱包页面不同：它的链接里直接列出了地址，请确认后再分享。'],
      ['保存在你的浏览器里', '你的语言设置和“自上次访问以来”的数字保存在浏览器的本地存储中。它们不会离开你的设备，清除本站数据即可删除。'],
      ['访问统计', '为了解网站的使用情况，服务器会把每次访问计入当天的总数：访问的页面、来源网站（如 X 或 Discord）、手机还是电脑、浏览器语言、国家/地区（根据你的 IP 地址在 DB-IP 免费数据库中查询），以及“下载卡片”等按钮。同一天的再次访问通过一段由 IP 地址和浏览器生成的代码识别，这段代码每天更换且从不保存。只保留总数：不保留 IP 地址、钱包地址或浏览器信息。'],
      ['服务器日志', '和大多数网站一样，服务器会为维持运行记录请求：页面链接（其中包含你查询的钱包地址）和你的 IP 地址。日志不会被分享，也不会用于其他用途。页面经由 CDN Amazon CloudFront 送达：它把请求转给本服务器，并保存网站自身文件（脚本和样式）的副本。它能看到同样的请求，但不设置 Cookie。'],
      ['开源', '所有代码都公开在 GitHub 上，线上网站也由这些代码构建，所以以上内容你都可以自行核实。有疑问或顾虑，欢迎提交 issue。'],
    ],
    viewSource: '查看源代码', openIssue: '提交 issue',
  },

  // several wallets
  walletsTitle: '你的钱包，合在一起看', walletsLabel: '钱包',
  walletsLede: (x, s) => `已合计主网第 ${n(s)} 赛季的 ${fmt(x)} 个钱包。角色、排名和成就按钱包分别判定，所以仍按钱包分开显示。`,
  walletNoActivity: '本赛季无活动', removeWallet: (short) => `移除 ${short}`,
  addWallet: '添加钱包', add: '添加',
  addWalletHint: (max) => `最多 ${max} 个钱包。本页链接会列出这些地址，请确认后再分享。`,
  moreWallets: '不止一个钱包？', moreWalletsHint: '再添加一个地址，就能看到钱包合计。',

  // yearbook (YearbookCard)
  ybPill: 'ON CHAIN', ybTitle: (season) => `签署第 ${season.replace(/^s/i, '')} 赛季纪念册`,
  ybLede: (persona) => `把你的角色“${persona}”和成就，连同你自己的一句话写上链。Realm 会对照赛季数据核验，其他 Realm 也能读取这些记录。`,
  ybMessage: '你的一句话（可选）', ybPlaceholder: '给纪念册留一句话', ybSign: '用 Adena 签名', ybSigning: '等待 Adena 确认…',
  ybPublic: '你的签名和留言是公开的。之后可以撤回，但链上历史会留有记录。',
  ybTestnet: '签名在 gno.land 测试网（Onyx）上进行：手续费用测试 GNOT 支付。', ybFaucet: '领取测试 GNOT',
  ybCost: '约 0.4 测试 GNOT：手续费约 0.01，其余是存储押金，撤回签名后会退还给你。',
  ybSigned: (persona) => `已以“${persona}”的身份在链上签名。`, ybView: '查看链上的我的卡片', ybLounge: '到休息室入座', ybLoungeBar: '去休息室吧台坐坐',
  ybErrAccount: (a) => `Adena 当前是 ${a}。请在 Adena 中切换到这份回顾的地址后再签名。`,
  ybErrCancel: '签名已取消。', ybErrLocked: 'Adena 已锁定。请解锁后重试。',
  ybErrNotOnChain: '本赛季的数据还没有上链，请稍后再试。',
  ybErrFunds: '测试 GNOT 不足以支付手续费。请先从水龙头领取，再重试。',
  ybErrFailed: '签名没有成功，请重试。',
  ybErrChainDown: '测试网没有响应，请几分钟后重试。',
  ybChainDown: 'gno.land 测试网暂时没有响应，签名已暂停。此卡片会自动重新检查。',
  errWalletDup: '这个钱包已经添加过了。', errWalletsMax: (max) => `一次最多 ${max} 个钱包。`,
  introSeveral: '有多个钱包？用逗号分隔粘贴它们的地址。',
  introPickCta: '找到你的角色',
  statActiveDays: '活跃天数', statStreak: '最长连续', statDays: (x) => `${fmt(x)} 天`,
  combinedRealms: '所有钱包中调用最多的 Realm', combinedAchievements: '各钱包的成就',
  achievementWallets: (x, of) => `${fmt(of)} 个钱包中的 ${fmt(x)} 个`,

  // status screens
  loading: '正在清点你的区块…', loadingShort: '加载中…',
  emptyTitle: '你的故事从下个赛季开始。', emptyTx: (label) => `${label}交易`,
  emptyLive: '这个地址还没有任何链上操作。在 gno.land 上完成第一笔，就有东西可以拆开了。',
  emptyFinal: (label) => `这个地址在主网${label}没有任何链上操作，该赛季已经结束。`,
  emptyLiveNote: '新的活动会在一分钟内显示。', tryAnother: '换个地址试试', ready: 'READY',
  seasonLabel: (s) => `第 ${s.replace(/^s/i, '')} 赛季`,

  // persona copy
  personaTitle: zhTitle,
  personaLine: (id, fallback) => ZH_PERSONA[id]?.[1] ?? fallback,
  personaWhy: (d) => {
    const p = d.persona, s = p?.share ? pct(p.share) : '';
    switch (p?.id) {
      case 'builder': return `你在主网部署了 ${fmt(d.deployedRealms.length)} 个 Realm。`;
      case 'validator': return '你在 gno.land 注册成为验证者运营方。';
      case 'day-one-explorer': return `你的首笔交易发生在主网第 ${d.firstTx?.mainnetDay ?? '?'} 天。`;
      case 'realm-hopper': return `你调用了 ${fmt(d.realmCount ?? d.topRealms.length)} 个不同的 Realm。`;
      case 'defi-pilot': return `你的操作中有 ${s} 来自 GnoSwap 和 wugnot。`;
      case 'collector': return `你的操作中有 ${s} 是 NFT 铸造和购买。`;
      case 'player-one': return `你的操作中有 ${s} 发生在链上游戏里。`;
      case 'gnot-courier': return `你的操作中有 ${s} 是 GNOT 转账，共 ${fmt(d.txCount)} 笔交易。`;
      case 'first-steps': return `${fmt(d.txCount)} 笔交易：迈出了第一步。`;
    }
    return '';
  },
  personaRankText: (d) => (d.personaRank && d.persona ? `${fmt(d.personaRank.of)} 位${zhTitle(d.persona.id, d.persona.title)}中第 ${fmt(d.personaRank.rank)} 名` : null),
  personaRule: (r: PersonaRule) => {
    switch (r.kind) {
      case 'deployed': return `在主网部署了至少 ${r.min} 个 Realm。`;
      case 'valoper': return '在 gno.land 注册为验证者运营方（r/gnops/valopers）。';
      case 'firstDay': return `在主网上线后的前 ${r.max} 天内发出首笔交易。`;
      case 'realms': return `调用了 ${r.min} 个或更多不同的 Realm。`;
      case 'share': return `至少 ${pct(r.min)} 的操作是${ZH_CATEGORY[r.category]}。`;
      case 'transfers': return `以 GNOT 转账为主，交易 ${r.min} 笔以上。`;
      case 'fallback': return '其他所有人：一两笔转账而已。';
    }
  },
  rankedBy: (m) => `按${ZH_METRIC[m]}排名`, rankedByFull: (m) => `按${ZH_METRIC[m]}排名。`,
  topPct: (r) => `前 ${rankTopPct(r)}%`,
  rankBig: (rank) => `第 ${fmt(rank)} 名`, rankOf: (of, id, title) => `共 ${fmt(of)} 位${zhTitle(id, title)}`,
  noRanking: (id) => (id === 'validator' ? '不排名：注册本身就是全部。' : '不排名：这里的大家都刚起步。'),
  seasonPersona: (shared) => (shared ? '赛季角色' : '你的赛季角色'), howPersonasWork: '角色是怎么定的 ↗',
  playStory: (shared) => (shared ? '播放故事' : '播放你的故事'),

  // headline stats (page + image download)
  statTransactions: '交易', statArrived: '到达主网', statDay: (x) => `第 ${x} 天`,
  statDeployed: '部署的 Realm', statSwaps: 'GnoSwap 兑换', statGas: 'Gas 花费',
  statRank: (p) => (p >= 90 ? { value: `前 ${Math.max(1, 100 - p)}%`, label: '最活跃的地址' } : { value: `${p}%`, label: '活跃度百分位' }),
  statGasPer: (x) => `每笔 ${x} GNOT`, seasonSwapsNote: (x) => `日均约 ${x} 次`,
  glance: '赛季速览',

  // achievements, arrival, timeline
  achievementsTitle: '成就', allAchievements: '全部成就 ↗', newTag: '新获得',
  collected: (x, of) => `${x} / ${of}`, notEarned: '尚未获得', achievementsOf: (x) => `${ACHIEVEMENT_ORDER.length} 个成就中已获得 ${fmt(x)} 个`,
  rarity: (r) => ({ legendary: '传说', epic: '史诗', rare: '稀有', common: '普通' })[r],
  rarityShare: (share) => `${sharePct(share)} 的地址拥有`,
  personaShare: (share) => `${sharePct(share)} 的地址获得此角色`,
  rankTopNote: (p, id, title) => `${zhTitle(id, title)}中的前 ${p}%`,
  flipLabel: (title) => `${title} 徽章：翻面查看详情`, flipHint: '点击徽章翻面', flipBack: '点击翻回',
  downloadCard: '下载卡片',
  cardTitle: '你的卡片', cardOpen: '你的卡片：凑近看看',
  sharedCardTitle: '赛季卡片', sharedCardOpen: '赛季卡片：凑近看看',
  cardFlip: '翻转卡片', cardHint: '点击卡片翻面，点击外面放回。',
  linkPreview: '你的链接在 X 和 Discord 上的样子', shareGroup: '分享', saveGroup: '保存',
  againTitle: '还有别的钱包？', againText: '从头打开另一个地址的赛季，或粘贴多个地址合计查看。',
  achievement: (id) => ZH_ACH[id],
  milestone: (id) => ZH_MILESTONE[id], firstTransaction: '首笔交易', timelineLabel: '赛季时间线',
  nextUpTitle: '下一个目标', nextUpLede: '赛季结束前还来得及拿到。',
  progressText: (p) => {
    switch (p.id) {
      case 'century': return `交易 ${fmt(p.have)}/${fmt(p.need)} 笔，还差 ${fmt(p.need - p.have)} 笔。`;
      case 'streak': return p.have ? `目前已连续 ${fmt(p.have)} 天，坚持到 ${fmt(p.need)} 天。` : `连续 ${fmt(p.need)} 天保持活跃（按 UTC 日计）。`;
      case 'triple-threat': return `已完成 ${p.have}/${p.need}，还差：${(p.missing ?? []).map((m) => ZH_TRY[m]).join('、')}。`;
      case 'citizen': return '为 GovDAO 或 GnoSwap 的治理提案投一票。';
      case 'regular': return `活跃 ${fmt(p.have)}/${fmt(p.need)} 天，还差 ${fmt(p.need - p.have)} 天。`;
      case 'flawless': return `交易 ${fmt(p.have)}/${fmt(p.need)} 笔，零失败，保持下去。`;
      case 'token-gardener': return '在 GnoSwap 开仓或质押仓位，或委托 GNS。';
    }
  },
  arrivedOn: (date) => `${zhDate(date)}加入主网`,
  day: 'DAY',
  arrivalSub: (day) => (day === 1 ? '从第一天起就在这里。' : `主网上线第 ${fmt(day)} 天`),
  arrivalText: (d) => (d.arrival?.order ? `第 ${fmt(d.arrival.order)} 个到达主网的地址（共 ${fmt(d.arrival.of)} 个）` : d.arrival?.tier ? `主网最早到达的 ${fmt(d.arrival.tier)} 个地址之一` : null),
  viewFirstTx: '查看你的首笔交易',

  // activity
  sentThisSeason: '本赛季你发送了', txPlural: () => '笔交易',
  leastActive: '最不活跃', mostActive: '最活跃', activityLead: (p) => (p < 25 ? '刚刚热身。' : ''),
  moreActiveThan: (p) => ['比 ', `${p}%`, ' 的地址更活跃'] as const,

  // calendar and day list
  calendarKicker: (shared) => (shared ? '按周看这个赛季' : '按天看你的赛季'),
  activeDays: () => '个活跃日',
  streak: (x) => `最长连续活跃 ${fmt(x)} 天`,
  perDay: '每日交易', perWeek: '每周活跃天数',
  hintDay: '悬停或用方向键查看；点击某天可查看交易列表', hintWeek: '悬停在某一周上，或用方向键查看',
  dayText: (c: CalendarCell) => (c.future ? `${zhShort(c.date)}还没到` : c.count ? `${zhShort(c.date)} 交易 ${fmt(c.count)} 笔` : `${zhShort(c.date)} 无活动`),
  weekText: (c: CalendarCell, start: string, i: number) => (c.future ? `${zhWeek(i, start)} 这一周还没到` : `${zhWeek(i, start)} 这一周：7 天中活跃 ${c.count} 天`),
  less: '少', more: '多', zeroDays: '0 天', sevenDays: '7 天',
  daysWithTx: (x) => `有交易的日子：${fmt(x)} 天`,
  activeDaysInAll: (x) => `共活跃 ${fmt(x)} 天`,
  colDay: '日期', colWeek: '周起始日', colTransactions: '交易', colActiveDays: '活跃天数', ofSeven: (x) => `7 天中 ${x} 天`,
  noActivityYet: '还没有活动。', chart: '图表', table: '表格', viewOf: (l) => `${l}：视图`, asTable: (l) => `${l}（表格）`,
  dayTitle: (date, count) => [zhShort(date), `· ${fmt(count)} 笔交易`] as const,
  dayRegion: (date) => `${zhShort(date)}的交易`, closeDay: '关闭',
  dayLoadFailed: '无法加载这一天。', tryAgain: '重试',
  dayTxAction: (t: DayTx) => {
    switch (t.kind) {
      case 'call': return { action: t.func || '调用', path: t.path };
      case 'send': return { action: '转出 GNOT' };
      case 'deploy': return { action: '部署', path: t.path };
      case 'run': return { action: '运行脚本' };
    }
    return { action: '交易' };
  },
  moreMessages: (x) => `另有 ${x} 条消息`, gnoscan: 'Gnoscan',
  txAt: (time) => `在 Gnoscan 查看 ${time} 的交易`, moreThatDay: (x) => `当天还有 ${fmt(x)} 笔，在 Gnoscan 查看`,
  moreThatDayFrom: (x, short) => `${short} 当天还有 ${fmt(x)} 笔，在 Gnoscan 查看`, fromWallet: (short) => `来自 ${short}`,
  timesUtc: '时间均为 UTC。', pages: '分页', range: (a, b, of) => `第 ${fmt(a)}–${fmt(b)} 条，共 ${fmt(of)} 条`,
  prevPage: '上一页', nextPage: '下一页', page: (x) => `第 ${x} 页`,

  // time of day
  clockKicker: '你在 gno.land 的一天', chronotype: (id) => ZH_CHRONO[id],
  chronotypeLine: (t) => `你 ${Math.round(t.share * 100)}% 的交易发生在 ${hourLabel(t.from)}–${hourLabel(t.from + 6)} 之间。`,
  perHour: '各时段交易数', colHour: '时段',
  hourText: (h, x) => `${hourLabel(h)}–${String(h).padStart(2, '0')}:59 交易 ${fmt(x)} 笔`, hourLabel,
  hintHour: '悬停或用方向键查看',
  busiestHour: (h) => ['最忙的时段：', hourLabel(h)] as const,
  clockTz: (tz, rounded) => `按你的时区（${tz}）显示${rounded ? '，已取整到小时' : ''}。`,

  // realms, DeFi, fuel, builder, governance
  realmOrderText: (r) => (r.callers ? (r.order ? `${fmt(r.callers)} 位调用者中的第 ${fmt(r.order)} 位` : `${fmt(r.callers)} 位调用者`) : null),
  realmOrderLine: (r) => (r.order && r.callers ? (r.order === 1 ? '你是第一个调用它的地址。' : `你是调用它的 ${fmt(r.callers)} 个地址中的第 ${fmt(r.order)} 个。`) : null),
  callersNote: '按首次调用的先后排序；不计 Realm 部署者和机器人。',
  mostCalledRealm: '你调用最多的 Realm', callPlural: () => '次调用',
  callsCount: (x) => `${fmt(x)} 次调用`,
  madeThisSeason: '本赛季你在 GnoSwap 完成了', swapPlural: () => '次兑换',
  weeklySwaps: '每周兑换', busiestWeek: '最忙的一周：', swapsShort: (x) => `${x} 次兑换`,
  weeklySwapsLabel: (w, r, x) => `${w} 周的每周兑换次数。最忙的一周是 ${r}，共 ${x} 次兑换。`,
  favoritePair: '最常用的交易对：',
  topPairText: (d) => { const p = d.defi?.topPair; return p ? `${p.tokens[0]} ↔ ${p.tokens[1]} · 兑换 ${fmt(p.swaps)} 次` : null; },
  defiLines: (d) => {
    const s = d.defi ?? {};
    return ([[s.positions, '开仓'], [s.liquidityMoves, '流动性调整'], [s.feesCollected, '领取手续费'], [s.staked, '质押仓位'], [s.rewardsClaimed, '领取奖励']] as [number | undefined, string][])
      .filter(([x]) => x).map(([x, label]) => ({ value: `${fmt(x!)} 次`, label }));
  },
  moreOnGnoSwap: '更多 GnoSwap 活动',
  portfolio: '打开你的 GnoSwap 资产页', portfolioHint: '在 GnoSwap 连接这个钱包即可查看它的仓位。',
  burned: '本赛季你花费的 Gas', gasSpent: 'GNOT', perTx: (x) => ['平均每笔约 ', `${x} GNOT`, '。'] as const,
  fuelLine: (gas) => (gas >= GAS_TIERS.HIGH_FROM ? '验证者被你喂得饱饱的。' : gas >= GAS_TIERS.MID_FROM ? '稳定燃烧，每个区块都算数。' : '你的钱包几乎没感觉。'),
  successText: (d) => {
    if (!d.failedTxs) return d.txCount >= 5 ? '你的交易全部成功。' : '';
    return `你 ${Math.floor((d.txCount / (d.txCount + d.failedTxs)) * 100)}% 的交易成功了（失败 ${fmt(d.failedTxs)} 笔）。`;
  },
  deployed: '你部署了', realmPlural: () => '个 Realm',
  builderHeadline: (d) => { const calls = (d.builder ?? []).reduce((x, r) => x + r.calls, 0); return calls ? `你的 Realm 被其他地址调用了 ${fmt(calls)} 次。` : null; },
  realmUseText: (r: RealmReport) => (r.calls ? `${fmt(r.callers)} 个地址调用了 ${fmt(r.calls)} 次` : '还没有其他地址调用过'),
  moreRealms: (x) => `还有 ${fmt(x)} 个`,
  govKicker: '你在 gno.land GovDAO 和 GnoSwap 治理中的参与',
  governanceLines: (d) => {
    const g = d.governance ?? {};
    return ([[g.votes, '投票'], [g.proposals, '提案'], [g.delegations, 'GNS 委托']] as [number | undefined, string][])
      .filter(([x]) => x).map(([x, label]) => ({ value: `${fmt(x!)} 次`, label }));
  },

  // share
  shareTitle: '分享你的 Wrapped', shareToX: '分享到 X', copyDiscord: '复制到 Discord', copyLink: '复制链接',
  downloadImage: '下载图片', shareHint: '链接和图片都不会显示你的地址。',
  copied: '已复制，去 Discord 粘贴吧', linkCopied: '链接已复制', copyFailed: '复制失败', saved: (f) => `已保存 ${f}`,
  saveFailed: '图片保存失败', sharePost: zhSharePost,
  getYourOwn: '生成你自己的 Realm Wrapped', unwrapOwn: '拆开你的',
  sharedLede: (s) => `有人和你分享了 TA 在 gno.land 主网第 ${n(s)} 赛季的回顾。粘贴你的地址或连接 Adena，拆开你自己的。`,
  shareCardAlt: (title, x) => `分享卡片：${title}，${fmt(x)} 笔交易`,

  // since your last visit
  sinceVisit: (since) => `自上次访问（${since}）以来`, sinceVisitRegion: '自上次访问以来', dismiss: '关闭',
  visitDiff: (prev, d) => {
    // the same changes as wrapped.ts visitDiff, in Chinese
    const cur = visitSnapshot(d);
    const more = (x: number, label: string) => (x > 0 ? `${label} +${fmt(x)}` : '');
    const gas = Number((cur.gasFeeGnot - prev.gasFeeGnot).toFixed(4));
    const won = ACHIEVEMENT_ORDER.filter((id) => cur.achievements.includes(id) && !prev.achievements.includes(id));
    const title = (t: string) => zhTitle(d.persona?.id ?? '', t);
    return [
      more(cur.txCount - prev.txCount, '交易'),
      ...won.map((id) => `新成就：${ZH_ACH[id].title}`),
      prev.persona && cur.persona && prev.persona !== cur.persona ? `新角色：${prev.persona} → ${title(cur.persona)}` : '',
      prev.persona === cur.persona && prev.rank && cur.rank && cur.rank < prev.rank ? `角色排名上升 ${fmt(prev.rank - cur.rank)} 位：第 ${fmt(prev.rank)} 名 → 第 ${fmt(cur.rank)} 名` : '',
      more(cur.swaps - prev.swaps, '兑换'),
      more(cur.realms - prev.realms, '新调用的 Realm'),
      more(cur.deployed - prev.deployed, '部署的 Realm'),
      more(cur.activeDays - prev.activeDays, '活跃天数'),
      gas > 0 ? `Gas +${fmtGas(gas)} GNOT` : '',
    ].filter(Boolean);
  },
  visitDate: (iso) => zhShort(new Date(iso).toISOString().slice(0, 10)),

  // compare
  compareFriend: '和朋友比一比：粘贴 TA 的分享链接', compareMine: '已经有自己的了？和这份比一比',
  theirLink: 'TA 的分享链接', yourLink: '你的分享链接', compare: '对比',
  compareErr: '这看起来不像分享链接。分享链接以 /s/ 加 12 位 ID 结尾。',
  compareTitle: '两份回顾，并排对比',
  compareLede: (s) => `gno.land 主网第 ${n(s)} 赛季，通过两个分享链接对比。两个地址都不会显示。`,
  openRecap: '打开回顾', compareAnother: '对比另一份', compareAnotherHint: '粘贴另一个分享链接，放到 A 旁边。',
  compareCaption: '回顾 A 和回顾 B；▲ 标出每一行中领先的一方', stat: '项目', ahead: '领先', noneYet: '暂无',
  compareLabel: (label) => ({
    Transactions: '交易', 'More active than': '活跃度超过', 'Arrived on mainnet': '到达主网', 'Active days': '活跃天数',
    'Longest streak': '最长连续', 'Realms called': '调用的 Realm', 'Swaps on GnoSwap': 'GnoSwap 兑换', 'Realms deployed': '部署的 Realm',
    Achievements: '成就', 'Gas spent': 'Gas 花费',
  } as Record<string, string>)[label] ?? label,
  comparison: '对比', persona: '角色',
  recapWeeks: (side, weeks) => `回顾 ${side} 每周活跃天数：${weeks.join('、')}`,
  weekOf: (range, x) => `${range} 这一周：7 天中 ${x} 天`,

  // persona detail (/personas/<id>)
  personaDetailsLabel: (title) => `${title}：详情`, personaMore: '详情 →',
  allPersonas: '← 全部角色', personaOf: (i, total) => `${String(i).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
  personaOrder: (i) => (i === 0 ? '最先检查。' : `第 ${i + 1} 个检查，仅在前面 ${i} 个都不符合时适用。`),
  statsTitle: (id, title) => `${zhTitle(id, title)}的赛季是这样度过的`,
  medianTxs: '交易数（中位数）', medianDays: '活跃天数（中位数）', busiestTime: '最活跃的时段（按你的时区）',
  realmsTheyUsed: '他们调用最多的 Realm', ofThem: (x) => `${fmt(x)} 人`,
  achievementsTheyHold: '他们拥有的成就', heldBy: (p) => `${p} 拥有`,
  pdHours: (tz) => `他们在链上的时段（${tz}）`,
  top10Line: (x, m) => `前 10% 的人${ZH_METRIC[m]}达到 ${fmt(x)} 或以上。`,
  fewerThan5: '不足 5 个', smallGroups: '少于 5 个地址的统计项不予显示；机器人也不计入。',
  prevPersona: '上一个角色', nextPersona: '下一个角色', personaStatsNone: '暂无统计数据。',

  // personas page
  personasTitle: '九种角色，每个地址一个',
  personasLede: '角色不是分数，也不是排名。它是根据你本赛季的链上活动挑出的一个标签：下面的规则按顺序检查，第一条符合的就是你的。',
  personasUnavailable: '暂时无法获取角色数据。',
  ofAddresses: (p) => `${p.toFixed(1)}% 的地址`,
  shareOfAddresses: (p, x) => `${p < 1 ? p.toFixed(1) : Math.round(p)}% · ${fmt(x)} 个地址`,
  achievementsLede: '除了角色，这些成就也可以收集。获得后会显示在你的回顾里。',
  achievementShare: (p, x) => `${p.toFixed(1)}% · ${fmt(x)} 个地址`,
  personasNote: (x, s, asOf) => `基于主网第 ${n(s)} 赛季有活动的 ${fmt(x)} 个地址，数据截至 ${asOf}。“操作”指交易中的每一条消息；wugnot 是为 GnoSwap 包装 GNOT 用的，所以算作 DeFi。你在角色中的排名只显示在你自己的回顾和你选择分享的内容里；没有公开的排名列表。`,
  findPersona: '找到你的角色', wholeSeason: '查看整个赛季 →',

  // season page
  seasonTitle: (s) => `主网第 ${n(s)} 赛季，整个 gno.land`,
  seasonLede: (final) => `本赛季${final ? '' : '截至目前'}的每个地址、每个 Realm、每个区块：整条链自己的回顾，和你的回顾用的是同一份公开数据。`,
  seasonUnavailable: '暂时无法获取赛季数据。', inNumbers: '用数字看赛季',
  seasonStats: { addresses: '地址', transactions: '交易', swaps: 'GnoSwap 兑换', deployed: '部署的 Realm', gas: 'Gas 花费（GNOT）' },
  busiestDay: '最忙的一天：', newAddresses: '每日新增地址',
  arrivalsLine: (total, final) => `${final ? '本赛季' : '截至目前'}共 ${fmt(total)} 个地址`,
  mostArrived: '；到达最多的一天是 ', mostUsedRealms: (x) => `最常用的 Realm，按调用地址数排序（共调用了 ${fmt(x)} 个 Realm）`,
  addressesWord: '个地址', seasonNote: (asOf) => `数据截至 ${asOf}。只统计成功的交易，日期按 UTC 计算。和任何区块浏览器一样，Realm 路径中可能包含部署者的地址。`,
  findRecap: '查看你的回顾', personasAndAchievements: '角色与成就 →',
  peak: (t) => `峰值：${t}`, nothingYet: '暂无。', inAll: (x, unit) => `共 ${fmt(x)} ${unit}`,
  unitTx: ['笔交易', '笔交易'] as const, unitNewAddress: ['个新地址', '个新地址'] as const,
  dayValue: (x, unit, date) => `${zhShort(date)} ${fmt(x)} ${unit[1]}`,
  dayFuture: (date) => `${zhShort(date)}还没到`,

  // story
  story: {
    label: '赛季故事', close: '关闭故事', paused: ' · 已暂停', hint: '点击或按 → 下一页 · 长按暂停',
    introTitle: (shared, s) => `${shared ? '' : '你的'}gno.land 主网第 ${n(s)} 赛季`, introLine: '一起拆开看看。',
    introLineFinal: '赛季已经结束。来看看过得怎么样。', complete: (s) => `SEASON ${n(s)} · COMPLETE`,
    arrived: (shared, date) => `${shared ? 'TA' : '你'}于${zhDate(date)}加入主网`,
    dayOne: '从第一天起就在这里。', ofMainnet: '主网上线以来',
    sent: (shared) => `本赛季${shared ? 'TA' : '你'}发送了`,
    moreActive: (p) => ['比 ', `${p}%`, ' 的地址更活跃。'] as const,
    showedUp: (shared) => `${shared ? 'TA' : '你'}活跃了`, dayPlural: () => '天',
    streak: (x) => ['最长连续 ', `${fmt(x)} 天`, '。'] as const,
    byTheClock: '从时间上看，你是', clockSub: (h, tz) => `最忙的时段：${hourLabel(h)}（${tz}）`,
    topRealm: (shared) => `${shared ? 'TA' : '你'}调用最多的 Realm`,
    callsMostly: (_, fn) => `次调用，主要是 ${fn}`,
    onGnoSwap: (shared) => `${shared ? 'TA' : '你'}在 GnoSwap 完成了`, swapPlural: () => '次兑换',
    deployed: (shared) => `${shared ? 'TA' : '你'}部署了`,
    builderLine: (d) => { const h = zh.builderHeadline(d); return h && d.shared ? h.replace('你的', 'TA 的') : h; },
    hadSay: (shared) => `${shared ? 'TA' : '你'}参与了治理`, unlocked: (shared) => `${shared ? 'TA' : '你'}解锁了`,
    persona: (shared) => `${shared ? 'TA' : '你'}的赛季角色`,
    outro: (shared, s, final) => `这就是${shared ? 'TA' : '你'}的主网第 ${n(s)} 赛季${final ? '' : '（截至目前）'}。`,
  },

  // image download
  imagePersona: '你的赛季角色', imageTopRealm: '调用最多的 Realm',
};
