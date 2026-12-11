/**
 * Japanese copy. Same shape as the English and Korean copy in i18n.ts (type Copy); like Korean, every
 * function-valued entry is reimplemented with Japanese grammar and dates instead of reusing the English
 * helpers in wrapped.ts. Persona names come from the batch in English, so they're translated here by id.
 */
import type { Copy } from './i18n';
import {
  ACHIEVEMENT_ORDER, dayTxAction, fmt, fmtGas, GAS_TIERS, hourLabel, PATH_MAX, rankTopPct, SHARE, shareLink, sharePct, truncMid,
  visitSnapshot, xLength, X_MAX,
  type AchievementId, type CalendarCell, type Chronotype, type DayTx, type MilestoneId, type PersonaRule, type Progress, type RankMetric,
  type Rarity, type RealmReport, type Season, type WrappedData,
} from './wrapped';

const n = (s: Season) => s.id.replace(/^s/i, '');
/** "メインネット シーズン1" */
const sn = (s: Season) => `メインネット シーズン${n(s)}`;

// ---------- dates ----------

const MON = (iso: string) => Number(iso.slice(5, 7));
const DAY = (iso: string) => Number(iso.slice(8, 10));
/** "9月12日" */
const jaShort = (iso: string) => `${MON(iso)}月${DAY(iso)}日`;
/** "2026年9月12日" */
const jaDate = (iso: string) => `${iso.slice(0, 4)}年${jaShort(iso)}`;
/** "9月12日〜18日", "9月28日〜10月4日" */
function jaWeek(i: number, start: string): string {
  const s = new Date(Date.parse(start) + i * 7 * 864e5).toISOString().slice(0, 10);
  const e = new Date(Date.parse(s) + 6 * 864e5).toISOString().slice(0, 10);
  return MON(s) === MON(e) ? `${jaShort(s)}〜${DAY(e)}日` : `${jaShort(s)}〜${jaShort(e)}`;
}

// ---------- tables ----------

const JA_PERSONA: Record<string, [string, string]> = {
  builder: ['ビルダー', 'メインネットに自分のコードをデプロイしました。'],
  validator: ['バリデーター', 'チェーンを一緒に動かそうと名乗りを上げました。'],
  'day-one-explorer': ['初日の探検家', '地図ができる前から、もうここにいました。'],
  'realm-hopper': ['レルムホッパー', 'ひとつのレルムに長くとどまることはありませんでした。'],
  'defi-pilot': ['DeFiパイロット', 'スワップ、プール、ステーキング。GnoSwapが本拠地でした。'],
  collector: ['コレクター', 'gno.landのあちこちでミントし、買い集めました。'],
  'player-one': ['プレイヤーワン', 'オンチェーンゲームに一番多くの時間を注ぎました。'],
  'gnot-courier': ['GNOT配達人', 'ウォレットからウォレットへ、GNOTをせっせと運びました。'],
  'first-steps': ['はじめの一歩', '誰にでも最初はあります。'],
};
const jaTitle = (id: string, fallback: string) => JA_PERSONA[id]?.[0] ?? fallback;

const JA_METRIC: Record<RankMetric, string> = {
  deployed: 'デプロイしたレルム数', firstTx: '最初のトランザクションの早さ', realms: '呼び出したレルム数', defi: 'GnoSwap・wugnotの操作数',
  collect: 'NFTのミント・購入数', play: 'オンチェーンゲームの操作数', transfer: 'GNOT送金数',
};
const JA_CATEGORY: Record<string, string> = { defi: 'GnoSwapとwugnot', collect: 'NFTのミント・購入', play: 'オンチェーンゲーム' };
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** Realm Pioneer's path, middle-truncated like the realm rows (as in wrapped.ts). */
const pioneerPath = (p: string) => truncMid(p, PATH_MAX.realmRow) ?? p;

const JA_ACH: Record<AchievementId, { title: string; rule: string; text: (v?: number, realms?: string[]) => string }> = {
  early: { title: '先発隊', rule: 'メインネットに到着した最初の1,000アドレスに入りました。', text: (v) => `メインネットの最初の${fmt(v ?? 1000)}アドレスに入りました。` },
  pioneer: {
    title: 'レルム開拓者', rule: '50以上のアドレスが使うレルムを、最初に呼び出した10アドレスに入りました（デプロイした本人は除く）。',
    text: (v = 1, realms) => (realms?.length
      ? (v === 1 ? `このレルムを最初に呼び出した10アドレスのひとつです: ${pioneerPath(realms[0])}` : `人気レルム${fmt(v)}個で、最初に呼び出した10アドレスに入りました（${pioneerPath(realms[0])}など）。`)
      : `人気レルム${fmt(v)}個で、最初に呼び出した10アドレスに入りました。`),
  },
  citizen: { title: '市民の一票', rule: 'gno.land GovDAOまたはGnoSwapのガバナンス提案に投票、または提案しました。', text: (v = 1) => `今シーズンのガバナンス投票・提案 ${fmt(v)}回。` },
  streak: { title: '連続出席', rule: '3日以上連続で活動しました（UTC基準）。', text: (v) => `${fmt(v ?? 3)}日連続でgno.landで活動しました。` },
  'triple-threat': { title: '三冠王', rule: 'DeFi、NFT、オンチェーンゲームをすべて使いました。', text: () => 'DeFi、NFT、オンチェーンゲーム。3つともやりました。' },
  'gas-saver': { title: 'ガス節約王', rule: 'トランザクション5件以上で、1件あたりのガスが下位10%です。', text: () => '今シーズン、1トランザクションあたりのガスが最も少ない部類です。' },
  'validators-friend': { title: 'バリデーターの友', rule: '支払ったガスの合計が上位10%です。', text: () => 'ガスの合計で上位10%。バリデーターが感謝しています。' },
  century: { title: 'センチュリー', rule: '今シーズンのトランザクションが100件以上です。', text: (v) => `今シーズンのトランザクション${fmt(v ?? 100)}件。` },
  regular: { title: '常連', rule: '今シーズン30日以上活動しました（UTC基準）。', text: (v) => `今シーズン${fmt(v ?? 30)}日活動しました。` },
  flawless: { title: 'ノーミス', rule: '今シーズンのトランザクションが20件以上で、失敗は一度もありません。', text: (v) => `トランザクション${fmt(v ?? 20)}件、失敗0件。` },
  'token-gardener': { title: 'トークン庭師', rule: 'GnoSwapのポジションを開くかステーキングした、またはGNSを委任しました。', text: () => 'GnoSwapにトークンを植えて育てました。' },
};
const JA_TRY: Record<NonNullable<Progress['missing']>[number], string> = { defi: 'DeFi', collect: 'NFT', play: 'オンチェーンゲーム' };
const JA_CHRONO: Record<Chronotype, string> = { 'night-owl': '夜ふかし型', 'early-bird': '朝型', afternoon: '午後型', evening: '夕方型' };
const JA_MILESTONE: Record<MilestoneId, string> = {
  'first-swap': 'GnoSwapで初スワップ', 'first-collect': '初めてのNFTミント・購入', 'first-deploy': '初めてのレルムデプロイ', 'tx-100': '100件目のトランザクション',
};
const JA_RARITY: Record<Rarity, string> = { legendary: 'レジェンド', epic: 'エピック', rare: 'レア', common: 'コモン' };
const JA_COMPARE: Record<string, string> = {
  Transactions: 'トランザクション', 'More active than': '活動量パーセンタイル', 'Arrived on mainnet': 'メインネット到着', 'Active days': '活動日数',
  'Longest streak': '最長連続', 'Realms called': '呼び出したレルム', 'Swaps on GnoSwap': 'GnoSwapでのスワップ', 'Realms deployed': 'デプロイしたレルム',
  Achievements: '実績', 'Gas spent': '使ったガス',
};

function jaSharePost(d: WrappedData): string {
  // the same lines as the Korean post, in Japanese; X counts kana and kanji as 2, so check the length too
  const p = d.percentile || 0;
  const rank = p >= 50 ? `アドレスの上位${Math.max(1, 100 - p)}%` : p >= 25 ? `アドレスの${p}%より活発` : '';
  const day = d.firstTx?.mainnetDay;
  const lines = [
    d.persona?.title && `🏷️ ペルソナ: ${jaTitle(d.persona.id, d.persona.title)}`,
    `📈 トランザクション${fmt(d.txCount)}件${rank ? ` · ${rank}` : ''}`,
    day ? `🚀 ${day === 1 ? 'メインネット初日から' : `メインネット${day}日目に到着`}${d.arrival?.tier && d.arrival.tier <= 1000 ? ` · 最初の${fmt(d.arrival.tier)}アドレス` : ''}` : '',
    d.deployedRealms?.length ? `🛠️ レルムを${fmt(d.deployedRealms.length)}個デプロイ` : '',
    d.swaps?.count ? `🔄 GnoSwapでスワップ${fmt(d.swaps.count)}回` : '',
  ].filter(Boolean) as string[];
  const link = shareLink(d), tag = SHARE.HASHTAG;
  const head = `gno.landで過ごした私の${sn(d.season)}${d.final ? '（最終結果）' : ''} 🎁`;
  const build = (body: string[]) => [head, '', ...body, '', 'あなたの結果もチェック 👇', link, '', tag].join('\n');
  let post = build(lines);
  for (let k = lines.length - 1; k >= 2 && xLength(post) > X_MAX; k--) post = build(lines.slice(0, k)); // optional lines go first
  return post;
}

export const ja: Copy = {
  // chrome
  viewOnGnoscan: 'Gnoscanで見る', share: 'シェア', home: 'Realm Wrapped ホーム', language: '言語',
  siteNav: 'サイト', navPersonas: 'ペルソナ', navSeason: 'シーズン', themeToDark: 'ダークテーマ', themeToLight: 'ライトテーマ',
  notFoundTitle: 'このリンクには何もありません。', notFoundText: '入力が間違っているか、ページが移動した可能性があります。あなたの振り返りは、アドレスひとつで開けます。', notFoundHome: 'Realm Wrappedへ',
  dataAsOf: (d) => `${d}時点 · `, builtFrom: '公開オンチェーンデータから作成', finalResults: '最終結果',
  updatedLive: 'リアルタイム更新', source: 'ソース', noTrackers: 'Cookie・トラッカーなし', privacyLink: 'プライバシー', unwrapAnother: '別のアドレスを開く', full: '全体', short: '短く',
  openOnGnoscan: (w) => `Gnoscanで${w}を開く`,
  live: 'LIVE', final: 'FINAL', liveLabel: 'リアルタイムのシーズン統計', finalLabel: 'シーズン最終統計',
  addresses: (x) => `${fmt(x)}アドレス`, transactions: (x) => `トランザクション${fmt(x)}件`,
  block: (h) => `ブロック #${fmt(h)}`, blockOnGnoscan: (h) => `Gnoscanでブロック${fmt(h)}を見る`,
  countdown: (s, left) => (left === 0 ? `${sn(s)}の最終日` : `${sn(s)}終了まであと${fmt(left)}日`),
  date: jaDate, short_: jaShort, week: jaWeek, month: (m) => `${m + 1}月`, badge: (t) => `${t}バッジ`,

  // intro
  heroTop: (s) => `gno.land ${sn(s)}`, heroMain: '振り返り',
  heroSubNumbers: (a, t) => `これまでに${fmt(a)}アドレス、トランザクション${fmt(t)}件。今シーズンがどうだったか、その中であなたがどこにいるのかを見てみましょう。`,
  heroSub: 'gno.land メインネットの今シーズンがどうだったか、その中であなたがどこにいるのかを見てみましょう。',
  addrPlaceholder: 'g1… アドレスを貼り付け',
  bandAction: '自分のシーズンを見る',
  numTitle: '数字で見る、メインネット最初のシーズン',
  numAddresses: 'アドレスがメインネットにやってきました', numTransactions: '件のトランザクションが処理されました', numDeployed: '個のレルムがデプロイされました',
  numArrivalsNote: '日ごとの新規アドレス', numTxsNote: '日ごとのトランザクション', numCalledNote: (x) => `${fmt(x)}種類のレルムが呼び出されました`,
  topTitle: 'シーズン Top 5 レルム', topCalls: '呼び出し', topCallers: '呼び出したアドレス',
  topShare: (p) => `今シーズンの全トランザクションの${p}%`,
  topRowAddrs: (x) => `${x}アドレス`, codeCopy: 'パスをコピー', codeCopied: 'コピーしました', codeMostCalled: '// 最も多く呼び出されたレルム', codeOnGnoweb: 'gno.landでコードを読む',
  codeRank: (k, addrs) => `// シーズン${k}位 · ${addrs}アドレスが呼び出し`,
  crowdTitle: '集まった人たち',
  crowdMedian: (txs, days) => `だいたい${fmt(days)}日間でトランザクション${fmt(txs)}件`,
  crowdDays: (txs, days) => `${days}日間でトランザクション${txs}件、日ごと`,
  setTitle: (season) => `シーズン${season}のカードセット`,
  setText: 'ペルソナごとに1枚、シーズンの実際の数字から作った9枚のカードです。そのペルソナになったアドレスが少ないほど、レアなカードになります。振り返りを開いて、自分のカードを手に入れましょう。',
  setAddresses: 'アドレス', setMedianTxs: 'トランザクション中央値', setMedianDays: '活動日数の中央値', setMostEarned: '最も多く獲得された実績',
  setCardOpen: (title) => `${title}カード: 近くで見る`, setCardTitle: 'セットのカード',
  busiest: (d) => `件のトランザクション。${jaDate(d)}、シーズンで最も忙しかった日`,
  ybCountLine: (x) => x === 0
    ? ['シーズン1の卒業アルバムには、まだ誰も署名していません。最初の一行はあなたかもしれません。', '', '']
    : ['シーズン1の卒業アルバムには、', `${fmt(x)}人`, 'が署名しました。すべてチェーン上で確認済みです。'],
  ybOpenRealm: 'gnowebで卒業アルバムを見る',
  demoTitle: '卒業アルバムの署名を試す', demoSign: 'Adenaでデモに署名', demoSigned: 'デモの卒業アルバムに署名しました。',
  demoLede: 'Season 1の活動がなくても大丈夫です。誰でも署名できるデモシーズンに、どのAdenaアドレスでも署名して、同じレルムがあなたの一言をチェーンに記録するのを確かめられます。',
  howTitle: 'あなたのシーズン、そしてあなたの署名',
  howText: '実際のメインネットの記録から振り返りを開き、アドレスを出さずにシェアして、卒業アルバムに署名しましょう。チェーンがペルソナを確認してから、あなたの一行を受け付けます。',
  closeTitle: 'シーズンをつくるのは、そこに集まった人たちです。',
  closeText: '自分のシーズンを開いて、卒業アルバムに一行残しましょう。',
  winAlt: '振り返りの冒頭: レルムホッパーのペルソナとピクセルバッジ、順位',
  winCaption: '架空の活動から作ったサンプルの振り返りです。',
  connectAdena: 'Adenaを接続', walletAddress: 'ウォレットアドレス', unwrap: '開く',
  trySample: 'サンプルを見る:', sampleActive: 'アクティブなウォレット', sampleEmpty: '活動なし',
  meetPersonas: 'シーズンの9つのペルソナを見る →',
  errEmpty: 'まずg1… アドレスを貼り付けてください。', errInvalid: 'gno.landのアドレスではないようです。g1で始まる40文字のアドレスです。',
  errAdenaRead: 'Adenaからアドレスを読み取れませんでした。下に直接貼り付けてください。', errAdenaCancel: 'Adenaの接続がキャンセルされました。もう一度試すか、下にアドレスを貼り付けてください。',
  errAdenaLocked: 'Adenaがロックされています。ロックを解除してもう一度試すか、下にアドレスを貼り付けてください。',
  adenaUnsupportedTitle: 'Adenaはパソコンで使えます',
  adenaUnsupportedBody: 'Adenaはパソコン版のChrome、Edge、Brave、Firefox向けのブラウザ拡張機能です。そのブラウザでこのページを開いて接続してください。',
  adenaInstallTitle: 'Adenaがインストールされていません',
  adenaInstallBody: (store) => `${store}から入手して、このページを再読み込みすると接続できます。`,
  adenaStore: { chromium: 'Chrome ウェブストア', firefox: 'Firefox アドオン' },
  adenaNoAccountTitle: 'Adenaにまだウォレットがありません',
  adenaNoAccountBody: 'Adenaはインストールされていますが、まだウォレットがありません。',
  adenaNoAccountSteps: ['ブラウザのツールバーからAdenaを開く（パズルのアイコンの中にある場合があります）', '新しいウォレットを作成するか、既存のウォレットをインポート', '戻ってもう一度試す'],
  installAdena: 'Adenaをインストール', reloadPage: 'ページを再読み込み', pasteAddress: 'アドレスを直接貼り付ける', copyPageLink: 'このページのリンクをコピー',
  or: 'または', adenaSteps: '手順',

  // privacy page
  privacy: {
    title: 'Realm Wrappedがあなたについて知っていること',
    lede: 'ほとんどありません。公開されているgno.landのチェーンデータを読んで表示するだけです。アカウントも、Cookieも、トラッカーもありません。',
    sections: [
      ['Cookie・トラッカーなし', 'このサイトはCookieを設定せず、アクセス解析スクリプトや広告などの外部スクリプトも読み込みません。ブラウザが通信するのはこのサイトだけで、フォントやアイコンもこのサイトから配信しています。'],
      ['公開チェーンデータのみ', '振り返りは、公開されているgno.landのトランザクションインデクサーのデータから作ります。Gnoscanで誰でも見られるのと同じトランザクションです。貼り付けたアドレスは、その振り返りを探すためだけに使います。'],
      ['Adenaウォレット', 'Adenaの接続で求めるのはひとつだけ、あなたのアドレスです。署名や送金を求めることは一切なく、Adenaの接続済みサイトからいつでも接続を解除できます。'],
      ['シェアリンク', 'シェアリンクにはアドレスではなくランダムなIDが入り、その先の振り返りからはアドレスに直接つながる情報（トランザクションハッシュ、正確な到着順、日ごとの活動）を除いています。ただし数字そのものは公開データなので、その気になればチェーンと照合することはできます。複数ウォレットのページは別です。リンクにアドレスがそのまま入るので、意図した場合だけシェアしてください。'],
      ['ブラウザに残るもの', '言語の設定と「前回の訪問以降」の数字は、ブラウザのローカルストレージにだけ保存されます。端末の外に出ることはなく、サイトのデータを消去すると消えます。'],
      ['訪問の集計', 'サイトがどう使われているかを知るため、サーバーは訪問をその日の合計に加えます。ページ、どこから来たか（XやDiscordなど）、スマートフォンかパソコンか、ブラウザの言語、国（IPアドレスからDB-IPの無料データベースで調べます）、「カードを保存」などのボタンです。同じ日の2回目の訪問は、IPアドレスとブラウザから作るコードで判別します。このコードは毎日変わり、保存されません。残るのは合計だけで、IPアドレス、ウォレットアドレス、ブラウザの情報は残りません。'],
      ['サーバーログ', '多くのウェブサイトと同じく、サイトを運営するためにサーバーはリクエストを記録します。ページのリンク（調べたウォレットアドレスを含みます）とIPアドレスです。ログを共有したり、ほかの目的に使ったりはしません。ページはCDNのAmazon CloudFrontを経由して届きます。CloudFrontはリクエストをこのサーバーに渡し、サイト自身のファイル（スクリプトとスタイル）の複製を保管します。同じリクエストを見ますが、Cookieは設定しません。'],
      ['オープンソース', 'コードはすべてGitHubで公開されていて、実際のサイトもそのコードから作られているので、上の内容をご自身で確認できます。質問や気になる点は、Issueでお知らせください。'],
    ],
    viewSource: 'ソースを見る', openIssue: 'Issueを作成',
  },

  // several wallets
  walletsTitle: 'ウォレットをまとめて見る', walletsLabel: 'ウォレット',
  walletsLede: (x, s) => `${sn(s)}のウォレット${fmt(x)}個を合算しました。ペルソナ・順位・実績はウォレットごとに決まるので、ウォレット別に表示します。`,
  walletNoActivity: '今シーズンの活動なし', removeWallet: (short) => `${short}を外す`,
  addWallet: 'ウォレットを追加', add: '追加',
  addWalletHint: (max) => `最大${max}個まで。このページのリンクにはアドレスが含まれるので、意図した場合だけシェアしてください。`,
  moreWallets: 'ウォレットが複数ありますか？', moreWalletsHint: '別のアドレスを追加すると、ウォレットを合算して見られます。',

  // yearbook (YearbookCard)
  ybPill: 'ON CHAIN', ybTitle: (season) => `シーズン${season.replace(/^s/i, '')}の卒業アルバムに署名する`,
  ybLede: (persona) => `ペルソナ（${persona}）と実績を、あなたの一行と一緒にチェーンに残します。レルムがシーズンのデータと照合し、ほかのレルムからも読み取れます。`,
  ybMessage: 'あなたの一行（任意）', ybPlaceholder: '卒業アルバムに残す一行', ybSign: 'Adenaで署名', ybSigning: 'Adenaの承認を待っています…',
  ybPublic: '署名と一行は公開されます。あとから取り消せますが、チェーンの履歴には残ります。',
  ybTestnet: 'gno.landテストネット（Onyx）で署名します。手数料はテスト用GNOTで支払います。', ybFaucet: 'テスト用GNOTを入手',
  ybCost: '約0.4テスト用GNOTがかかります。手数料は0.01ほどで、残りは署名を取り消すと戻ってくる保存デポジットです。',
  ybSigned: (persona) => `${persona}としてチェーンに署名しました。`, ybView: 'チェーン上の自分のカードを見る', ybLounge: 'ラウンジの席に着く', ybLoungeBar: 'ラウンジのバーに寄る',
  ybErrAccount: (a) => `Adenaのアカウントが${a}になっています。Adenaでこの振り返りのアドレスに切り替えてから署名してください。`,
  ybErrCancel: '署名がキャンセルされました。', ybErrLocked: 'Adenaがロックされています。ロックを解除してもう一度お試しください。',
  ybErrNotOnChain: '今シーズンのデータはまだチェーンに載っていません。しばらくしてからもう一度お試しください。',
  ybErrFunds: '手数料に必要なテスト用GNOTが足りません。faucetで入手してから、もう一度お試しください。',
  ybErrFailed: '署名が完了しませんでした。もう一度お試しください。',
  ybErrChainDown: 'テストネットが応答していません。数分後にもう一度お試しください。',
  ybChainDown: 'gno.landテストネットが今応答していないため、署名を一時停止しています。このカードが自動で再確認します。',
  errWalletDup: 'そのウォレットはすでに追加されています。', errWalletsMax: (max) => `一度に追加できるのは最大${max}個までです。`,
  introSeveral: 'ウォレットが複数あるなら、アドレスをカンマで区切って貼り付けてください。',
  introPickCta: '自分のペルソナを見つける',
  statActiveDays: '活動日数', statStreak: '最長連続', statDays: (x) => `${fmt(x)}日`,
  combinedRealms: 'ウォレット全体で最も多く呼び出したレルム', combinedAchievements: 'ウォレット別の実績',
  achievementWallets: (x, of) => `${fmt(of)}個中${fmt(x)}個のウォレット`,

  // status screens
  loading: 'ブロックを数えています…', loadingShort: '読み込み中…',
  emptyTitle: 'あなたの物語は次のシーズンから。', emptyTx: (label) => `${label}のトランザクション`,
  emptyLive: 'このアドレスにはまだオンチェーンの活動がありません。gno.landで最初の一歩を踏み出せば、開けるものができます。',
  emptyFinal: (label) => `このアドレスはメインネット ${label}の間、オンチェーンの活動がありませんでした。シーズンは終了しています。`,
  emptyLiveNote: '新しい活動は1分以内に反映されます。', tryAnother: '別のアドレスを試す', ready: 'READY',
  seasonLabel: (s) => `シーズン${s.replace(/^s/i, '')}`,

  // persona copy
  personaTitle: jaTitle,
  personaLine: (id, fallback) => JA_PERSONA[id]?.[1] ?? fallback,
  personaWhy: (d) => {
    const p = d.persona, s = p?.share ? pct(p.share) : '';
    switch (p?.id) {
      case 'builder': return `メインネットにレルムを${fmt(d.deployedRealms.length)}個デプロイしました。`;
      case 'validator': return 'gno.landのバリデーターオペレーターとして登録しました。';
      case 'day-one-explorer': return `最初のトランザクションはメインネット${d.firstTx?.mainnetDay ?? '?'}日目でした。`;
      case 'realm-hopper': return `${fmt(d.realmCount ?? d.topRealms.length)}種類のレルムを呼び出しました。`;
      case 'defi-pilot': return `活動の${s}がGnoSwapとwugnotでした。`;
      case 'collector': return `活動の${s}がNFTのミント・購入でした。`;
      case 'player-one': return `活動の${s}がオンチェーンゲームでした。`;
      case 'gnot-courier': return `活動の${s}がGNOT送金でした（トランザクション${fmt(d.txCount)}件）。`;
      case 'first-steps': return `トランザクション${fmt(d.txCount)}件。最初の一歩を踏み出しました。`;
    }
    return '';
  },
  personaRankText: (d) => (d.personaRank && d.persona ? `${jaTitle(d.persona.id, d.persona.title)} ${fmt(d.personaRank.of)}人中${fmt(d.personaRank.rank)}位` : null),
  personaRule: (r: PersonaRule) => {
    switch (r.kind) {
      case 'deployed': return `メインネットにレルムを${r.min}個以上デプロイしました。`;
      case 'valoper': return 'gno.landのバリデーターオペレーターとして登録しました（r/gnops/valopers）。';
      case 'firstDay': return `メインネット開始から${r.max}日以内に最初のトランザクションを送りました。`;
      case 'realms': return `${r.min}種類以上のレルムを呼び出しました。`;
      case 'share': return `活動の${pct(r.min)}以上が${JA_CATEGORY[r.category]}でした。`;
      case 'transfers': return `ほとんどがGNOT送金で、トランザクションが${r.min}件以上です。`;
      case 'fallback': return 'それ以外のすべて: GNOT送金が1〜2回程度です。';
    }
  },
  rankedBy: (m) => `${JA_METRIC[m]}で順位付け`, rankedByFull: (m) => `${JA_METRIC[m]}で順位を決めます。`,
  topPct: (r) => `上位${rankTopPct(r)}%`,
  rankBig: (rank) => `${fmt(rank)}位`, rankOf: (of, id, title) => `${jaTitle(id, title)} ${fmt(of)}人中`,
  noRanking: (id) => (id === 'validator' ? '順位なし: 登録そのものがすべてです。' : '順位なし: みんな始めたばかりです。'),
  seasonPersona: (shared) => (shared ? 'シーズンペルソナ' : 'あなたのシーズンペルソナ'), howPersonasWork: 'ペルソナの決まり方 ↗',
  playStory: () => 'ストーリーで見る',

  // headline stats (page + image download)
  statTransactions: 'トランザクション', statArrived: 'メインネット到着', statDay: (x) => `${x}日目`,
  statDeployed: 'デプロイしたレルム', statSwaps: 'GnoSwapでのスワップ', statGas: '使ったガス',
  statRank: (p) => (p >= 90 ? { value: `上位${Math.max(1, 100 - p)}%`, label: '最も活発なアドレス' } : { value: `${p}%`, label: '活動量パーセンタイル' }),
  statGasPer: (x) => `1トランザクションあたり${x} GNOT`, seasonSwapsNote: (x) => `1日平均${x}回`,
  glance: 'シーズンをひと目で',

  // achievements, arrival, timeline
  achievementsTitle: '実績', allAchievements: 'すべての実績 ↗', newTag: 'NEW',
  collected: (x, of) => `${x} / ${of}`, notEarned: '未獲得', achievementsOf: (x) => `実績${ACHIEVEMENT_ORDER.length}個中${fmt(x)}個`,
  rarity: (r) => JA_RARITY[r],
  rarityShare: (share) => `アドレスの${sharePct(share)}`,
  personaShare: (share) => `アドレスの${sharePct(share)}がこのペルソナ`,
  rankTopNote: (p, id, title) => `${jaTitle(id, title)}の上位${p}%`,
  flipLabel: (title) => `${title}バッジ: 裏返して詳しく見る`, flipHint: 'バッジをタップすると裏返ります', flipBack: 'タップで元に戻ります',
  downloadCard: 'カードを保存',
  cardTitle: 'あなたのカード', cardOpen: 'あなたのカード: 近くで見る',
  sharedCardTitle: 'シーズンカード', sharedCardOpen: 'シーズンカード: 近くで見る',
  cardFlip: 'カードを裏返す', cardHint: 'カードをタップすると裏返ります。外側をタップすると戻ります。',
  linkPreview: 'XやDiscordでのリンクの見え方', shareGroup: 'シェア', saveGroup: '保存',
  againTitle: 'ほかのウォレットも？', againText: '別のアドレスのシーズンを最初から開くか、複数のアドレスを貼り付けて合算しましょう。',
  achievement: (id) => JA_ACH[id],
  milestone: (id) => JA_MILESTONE[id], firstTransaction: '最初のトランザクション', timelineLabel: 'シーズンのタイムライン',
  nextUpTitle: '次の実績', nextUpLede: 'シーズンが終わる前に、まだ手が届きます。',
  progressText: (p) => {
    switch (p.id) {
      case 'century': return `トランザクション ${fmt(p.have)}/${fmt(p.need)}件。あと${fmt(p.need - p.have)}件です。`;
      case 'streak': return p.have ? `今のところ${fmt(p.have)}日連続。${fmt(p.need)}日まで続けましょう。` : `${fmt(p.need)}日連続で活動してみましょう（UTC基準）。`;
      case 'triple-threat': return `${p.have}/${p.need}達成。残り: ${(p.missing ?? []).map((m) => JA_TRY[m]).join('、')}。`;
      case 'citizen': return 'GovDAOかGnoSwapのガバナンス提案に投票してみましょう。';
      case 'regular': return `活動日数 ${fmt(p.have)}/${fmt(p.need)}日。あと${fmt(p.need - p.have)}日です。`;
      case 'flawless': return `トランザクション ${fmt(p.have)}/${fmt(p.need)}件、失敗なし。この調子で。`;
      case 'token-gardener': return 'GnoSwapでポジションを開くかステーキングする、またはGNSを委任してみましょう。';
    }
  },
  arrivedOn: (date) => `${jaDate(date)}に到着`, day: 'DAY',
  arrivalSub: (day) => (day === 1 ? '最初からここにいました。' : 'メインネット開始から'),
  arrivalText: (d) => (d.arrival?.order ? `メインネットに${fmt(d.arrival.of)}アドレス中${fmt(d.arrival.order)}番目に到着しました` : d.arrival?.tier ? `メインネットに最初に来た${fmt(d.arrival.tier)}アドレスのひとつです` : null),
  viewFirstTx: '最初のトランザクションを見る',

  // activity
  sentThisSeason: '今シーズン送ったトランザクション', txPlural: () => '件', leastActive: '控えめ', mostActive: '最も活発',
  activityLead: (p) => (p < 25 ? 'まだウォームアップ中。' : ''), moreActiveThan: (p) => ['アドレスの', `${p}%`, 'より活発です'] as const,

  // calendar and day list
  calendarKicker: (shared) => (shared ? '週ごとに見るシーズン' : '日ごとに見るあなたのシーズン'), activeDays: () => '日間の活動',
  streak: (x) => `最長${fmt(x)}日連続`, perDay: '日ごとのトランザクション', perWeek: '週ごとの活動日数',
  hintDay: 'カーソルを合わせるか矢印キーで確認し、日付をクリックすると一覧が開きます', hintWeek: 'カーソルを合わせるか、矢印キーで確認できます',
  dayText: (c: CalendarCell) => (c.future ? `${jaShort(c.date)}はまだ来ていません` : c.count ? `${jaShort(c.date)} トランザクション${fmt(c.count)}件` : `${jaShort(c.date)} 活動なし`),
  weekText: (c: CalendarCell, start: string, i: number) => (c.future ? `${jaWeek(i, start)}の週はまだ来ていません` : `${jaWeek(i, start)}の週: 7日中${c.count}日活動`),
  less: '少ない', more: '多い', zeroDays: '0日', sevenDays: '7日',
  daysWithTx: (x) => `トランザクションのあった日 ${fmt(x)}日`, activeDaysInAll: (x) => `合計${fmt(x)}日活動`,
  colDay: '日付', colWeek: '週の開始日', colTransactions: 'トランザクション', colActiveDays: '活動日数', ofSeven: (x) => `7日中${x}日`,
  noActivityYet: 'まだ活動がありません。', chart: 'グラフ', table: '表', viewOf: (l) => `${l}: 表示方法`, asTable: (l) => `${l}の表`,
  dayTitle: (date, count) => [jaShort(date), `· トランザクション${fmt(count)}件`] as const,
  dayRegion: (date) => `${jaShort(date)}のトランザクション`, closeDay: '閉じる',
  dayLoadFailed: 'この日のデータを読み込めませんでした。', tryAgain: '再試行',
  dayTxAction: (t: DayTx) => (t.kind === 'send' ? { action: 'GNOT送金' } : t.kind === 'deploy' ? { action: 'デプロイ', path: t.path } : t.kind === 'run' ? { action: 'スクリプト実行' } : t.kind === 'other' ? { action: 'トランザクション' } : dayTxAction(t)),
  moreMessages: (x) => `ほか${x}件のメッセージ`, gnoscan: 'Gnoscan',
  txAt: (time) => `${time}のトランザクションをGnoscanで見る`, moreThatDay: (x) => `この日のほか${fmt(x)}件をGnoscanで見る`,
  moreThatDayFrom: (x, short) => `${short}のこの日のほか${fmt(x)}件をGnoscanで見る`, fromWallet: (short) => `${short}から`,
  timesUtc: '時刻はUTC基準です。', pages: 'ページ', range: (a, b, of) => `${fmt(of)}件中 ${fmt(a)}–${fmt(b)}`,
  prevPage: '前のページ', nextPage: '次のページ', page: (x) => `${x}ページ`,

  // time of day
  clockKicker: 'gno.landでのあなたの一日', chronotype: (id) => JA_CHRONO[id],
  chronotypeLine: (t) => `トランザクションの${Math.round(t.share * 100)}%が${hourLabel(t.from)}〜${hourLabel(t.from + 6)}の間でした。`,
  perHour: '時間帯別のトランザクション', colHour: '時刻',
  hourText: (h, x) => `${hourLabel(h)}–${String(h).padStart(2, '0')}:59 トランザクション${fmt(x)}件`,
  hourLabel, hintHour: 'カーソルを合わせるか、矢印キーで確認できます',
  busiestHour: (h) => ['最も忙しい時間: ', hourLabel(h)] as const,
  clockTz: (tz, rounded) => `あなたのタイムゾーン（${tz}）基準${rounded ? '、1時間単位に丸めています' : 'です'}。`,

  // realms, DeFi, fuel, builder, governance
  realmOrderText: (r) => (r.callers ? (r.order ? `呼び出した${fmt(r.callers)}アドレス中${fmt(r.order)}番目` : `呼び出したアドレス ${fmt(r.callers)}`) : null),
  realmOrderLine: (r) => (r.order && r.callers ? (r.order === 1 ? 'このレルムを最初に呼び出したアドレスです。' : `このレルムを呼び出した${fmt(r.callers)}アドレス中、${fmt(r.order)}番目でした。`) : null),
  callersNote: '最初の呼び出し順です。レルムのデプロイ者とボットは数えていません。',
  mostCalledRealm: '最も多く呼び出したレルム', callPlural: () => '回の呼び出し',
  callsCount: (x) => `${fmt(x)}回の呼び出し`,
  madeThisSeason: '今シーズンのGnoSwapでのスワップ', swapPlural: () => '回',
  weeklySwaps: '週ごとのスワップ', busiestWeek: '最も忙しかった週: ', swapsShort: (x) => `スワップ${x}回`,
  weeklySwapsLabel: (w, r, x) => `${w}週間の週ごとのスワップ。最も忙しかった週は${r}で、スワップ${x}回。`,
  favoritePair: 'よく使ったペア: ',
  topPairText: (d) => { const p = d.defi?.topPair; return p ? `${p.tokens[0]} ↔ ${p.tokens[1]} · スワップ${fmt(p.swaps)}回` : null; },
  defiLines: (d) => {
    const s = d.defi ?? {};
    return ([[s.positions, 'ポジション開設'], [s.liquidityMoves, '流動性の変更'], [s.feesCollected, '手数料の受け取り'], [s.staked, 'ポジションのステーキング'], [s.rewardsClaimed, '報酬の受け取り']] as [number | undefined, string][])
      .filter(([x]) => x).map(([x, label]) => ({ value: `${fmt(x!)}回`, label }));
  },
  moreOnGnoSwap: 'GnoSwapでもっと見る',
  portfolio: 'GnoSwapのポートフォリオを開く', portfolioHint: 'GnoSwapでこのウォレットを接続すると、ポジションを確認できます。',
  burned: '今シーズン使ったガス', gasSpent: 'GNOT', perTx: (x) => ['1トランザクションあたり約', `${x} GNOT`, '。'] as const,
  fuelLine: (gas) => (gas >= GAS_TIERS.HIGH_FROM ? 'バリデーターをしっかり養いました。' : gas >= GAS_TIERS.MID_FROM ? '着実に燃やしました。どのブロックにも意味がありました。' : 'ウォレットはほとんど気づいていません。'),
  successText: (d) => {
    if (!d.failedTxs) return d.txCount >= 5 ? 'トランザクションはすべて成功しました。' : '';
    return `トランザクションの${Math.floor((d.txCount / (d.txCount + d.failedTxs)) * 100)}%が成功しました（失敗${fmt(d.failedTxs)}件）。`;
  },
  deployed: 'デプロイしたレルム', realmPlural: () => '個',
  builderHeadline: (d) => { const calls = (d.builder ?? []).reduce((x, r) => x + r.calls, 0); return calls ? `ほかのアドレスがこれらのレルムを${fmt(calls)}回呼び出しました。` : null; },
  realmUseText: (r: RealmReport) => (r.calls ? `${fmt(r.callers)}アドレスが${fmt(r.calls)}回呼び出し` : 'まだほかのアドレスからの呼び出しはありません'),
  moreRealms: (x) => `ほか${fmt(x)}個`,
  govKicker: 'gno.land GovDAOとGnoSwapガバナンスへの参加',
  governanceLines: (d) => {
    const g = d.governance ?? {};
    return ([[g.votes, '投票'], [g.proposals, '提案'], [g.delegations, 'GNS委任']] as [number | undefined, string][])
      .filter(([x]) => x).map(([x, label]) => ({ value: `${fmt(x!)}回`, label }));
  },

  // share
  shareTitle: 'あなたのWrappedをシェア', shareToX: 'Xでシェア', copyDiscord: 'Discord用にコピー', copyLink: 'リンクをコピー',
  downloadImage: '画像を保存', shareHint: 'リンクと画像にアドレスが表示されることはありません。',
  copied: 'コピーしました。Discordに貼り付けてください', linkCopied: 'リンクをコピーしました', copyFailed: 'コピーできませんでした', saved: (f) => `${f}を保存しました`,
  saveFailed: '画像を保存できませんでした', sharePost: jaSharePost,
  getYourOwn: 'あなたのRealm Wrappedを作る', unwrapOwn: '自分のを開く',
  sharedLede: (s) => `誰かがgno.landの${sn(s)}をシェアしました。アドレスを貼り付けるかAdenaを接続して、あなたのシーズンも開いてみましょう。`,
  shareCardAlt: (title, x) => `シェアカード: ${title}、トランザクション${fmt(x)}件`,

  // since your last visit
  sinceVisit: (since) => `前回の訪問（${since}）以降`, sinceVisitRegion: '前回の訪問以降', dismiss: '閉じる',
  visitDiff: (prev, d) => {
    // the same changes as wrapped.ts visitDiff, in Japanese
    const cur = visitSnapshot(d);
    const more = (x: number, label: string) => (x > 0 ? `${label} +${fmt(x)}` : '');
    const gas = Number((cur.gasFeeGnot - prev.gasFeeGnot).toFixed(4));
    const won = ACHIEVEMENT_ORDER.filter((id) => cur.achievements.includes(id) && !prev.achievements.includes(id));
    const title = (t: string) => jaTitle(d.persona?.id ?? '', t);
    return [
      more(cur.txCount - prev.txCount, 'トランザクション'),
      ...won.map((id) => `新しい実績: ${JA_ACH[id].title}`),
      prev.persona && cur.persona && prev.persona !== cur.persona ? `新しいペルソナ: ${prev.persona} → ${title(cur.persona)}` : '',
      prev.persona === cur.persona && prev.rank && cur.rank && cur.rank < prev.rank ? `ペルソナ順位が${fmt(prev.rank - cur.rank)}位アップ: ${fmt(prev.rank)}位 → ${fmt(cur.rank)}位` : '',
      more(cur.swaps - prev.swaps, 'スワップ'),
      more(cur.realms - prev.realms, '新しく呼び出したレルム'),
      more(cur.deployed - prev.deployed, 'デプロイしたレルム'),
      more(cur.activeDays - prev.activeDays, '活動日数'),
      gas > 0 ? `ガス +${fmtGas(gas)} GNOT` : '',
    ].filter(Boolean);
  },
  visitDate: (iso) => jaShort(new Date(iso).toISOString().slice(0, 10)),

  // compare
  compareFriend: '友だちと比べる: 友だちのシェアリンクを貼り付けてください', compareMine: '自分のもありますか？ この振り返りと比べてみましょう',
  theirLink: '友だちのシェアリンク', yourLink: 'あなたのシェアリンク', compare: '比べる',
  compareErr: 'シェアリンクではないようです。末尾が /s/ と12文字のIDになっているリンクです。',
  compareTitle: '2つの振り返りを並べて',
  compareLede: (s) => `gno.landの${sn(s)}を、2つのシェアリンクで比べました。どちらのアドレスも表示されません。`,
  openRecap: '振り返りを開く', compareAnother: 'ほかと比べる', compareAnotherHint: '別のシェアリンクを貼り付けると、Aの隣に並びます。',
  compareCaption: '振り返りAと振り返りB。▲は各行でリードしている側です', stat: '項目', ahead: 'リード', noneYet: 'まだありません',
  compareLabel: (label) => JA_COMPARE[label] ?? label, comparison: '比較', persona: 'ペルソナ',
  recapWeeks: (side, weeks) => `振り返り${side}の週ごとの活動日数: ${weeks.join('、')}`,
  weekOf: (range, x) => `${range}の週: 7日中${x}日`,

  // persona detail (/personas/<id>)
  personaDetailsLabel: (title) => `${title}: 詳しく見る`, personaMore: '詳しく見る →',
  allPersonas: '← すべてのペルソナ', personaOf: (i, of) => `${String(i).padStart(2, '0')} / ${String(of).padStart(2, '0')}`,
  personaOrder: (i) => (i === 0 ? '最初に判定します。' : `${i + 1}番目に判定します。前の${i}つのどれにも当てはまらない場合だけです。`),
  statsTitle: (id, title) => `${jaTitle(id, title)}はこんなシーズンを過ごしました`,
  medianTxs: 'トランザクション（中央値）', medianDays: '活動日数（中央値）', busiestTime: '最も活動した時間帯（あなたのタイムゾーン）',
  realmsTheyUsed: 'よく呼び出したレルム', ofThem: (x) => `${fmt(x)}人`,
  achievementsTheyHold: 'よく持っている実績', heldBy: (p) => `${p}が保有`,
  pdHours: (tz) => `活動した時間帯（${tz}）`,
  top10Line: (x, m) => `上位10%は${JA_METRIC[m]}が${fmt(x)}以上です。`,
  fewerThan5: '5未満', smallGroups: '5アドレス未満の項目とボットは除いています。',
  prevPersona: '前のペルソナ', nextPersona: '次のペルソナ', personaStatsNone: 'まだ統計がありません。',

  // personas page
  personasTitle: 'アドレスごとにひとつ、9つのペルソナ',
  personasLede: 'ペルソナはスコアでも順位でもありません。今シーズンのオンチェーン活動から選ばれる、ひとつのラベルです。下のルールを順番に確認し、最初に当てはまったものがあなたのペルソナになります。',
  personasUnavailable: '現在ペルソナのデータを読み込めません。',
  ofAddresses: (p) => `アドレスの${p.toFixed(1)}%`,
  shareOfAddresses: (p, x) => `${p < 1 ? p.toFixed(1) : Math.round(p)}% · ${fmt(x)}アドレス`,
  achievementsLede: 'ペルソナとは別に集められます。獲得した実績はあなたの振り返りに表示されます。',
  achievementShare: (p, x) => `${p.toFixed(1)}% · ${fmt(x)}アドレス`,
  personasNote: (x, s, asOf) => `${sn(s)}に活動した${fmt(x)}アドレスをもとにした、${asOf}時点のデータです。「活動」はトランザクションの中のメッセージ一つひとつを数えます。wugnotはGnoSwapで使うためにGNOTをラップするものなので、DeFiとして数えます。ペルソナ内の順位は、あなた自身の振り返りと、あなたがシェアしたものにだけ表示されます。順位の公開リストはありません。`,
  findPersona: '自分のペルソナを見つける', wholeSeason: 'シーズン全体を見る →',

  // season page
  seasonTitle: (s) => `${sn(s)}、gno.land全体`,
  seasonLede: (final) => `${final ? '今シーズン' : '今シーズンこれまで'}のすべてのアドレス、レルム、ブロック。あなたの振り返りと同じ公開データから作った、gno.land全体の振り返りです。`,
  seasonUnavailable: '現在シーズンのデータを読み込めません。', inNumbers: '数字で見るシーズン',
  seasonStats: { addresses: 'アドレス', transactions: 'トランザクション', swaps: 'GnoSwapでのスワップ', deployed: 'デプロイされたレルム', gas: 'ガスに使ったGNOT' },
  busiestDay: '最も忙しかった日: ', newAddresses: '日ごとの新規アドレス',
  arrivalsLine: (total, final) => `${final ? '今シーズン' : 'これまで'}${fmt(total)}アドレス`,
  mostArrived: '、最も多く到着したのは', mostUsedRealms: (x) => `最も多く使われたレルム（呼び出したアドレス数順、呼び出されたレルムは全${fmt(x)}個）`,
  addressesWord: 'アドレス', seasonNote: (asOf) => `${asOf}時点のデータです。成功したトランザクションだけを数え、日付はUTC基準です。ほかのエクスプローラーと同じく、レルムのパスにはデプロイした人のアドレスが含まれることがあります。`,
  findRecap: '自分の振り返りを見る', personasAndAchievements: 'ペルソナと実績 →',
  peak: (t) => `ピーク: ${t}`, nothingYet: 'まだありません。', inAll: (x, unit) => `${unit} 合計${fmt(x)}`,
  unitTx: ['トランザクション', 'トランザクション'] as const, unitNewAddress: ['新規アドレス', '新規アドレス'] as const,
  dayValue: (x, unit, date) => `${jaShort(date)}の${unit[1]} ${fmt(x)}`,
  dayFuture: (date) => `${jaShort(date)}はまだ来ていません`,

  // story
  story: {
    label: 'シーズンストーリー', close: 'ストーリーを閉じる', paused: ' · 一時停止', hint: 'タップか→で次へ · 長押しで一時停止',
    introTitle: (shared, s) => `gno.landで過ごした${shared ? '' : 'あなたの'}${sn(s)}`, introLine: '開けてみましょう。',
    introLineFinal: 'シーズンは終わりました。振り返ってみましょう。', complete: (s) => `SEASON ${n(s)} · COMPLETE`,
    arrived: (_, date) => `${jaDate(date)}に到着`, dayOne: '最初からここにいました。', ofMainnet: 'メインネット開始から',
    sent: () => '今シーズン送ったトランザクション', moreActive: (p) => ['アドレスの', `${p}%`, 'より活発です。'] as const,
    showedUp: () => '活動した日', dayPlural: () => '日',
    streak: (x) => ['最長', `${fmt(x)}日`, '連続。'] as const,
    byTheClock: '時計で見ると、あなたは', clockSub: (h, tz) => `最も忙しい時間: ${hourLabel(h)}（${tz}）`,
    topRealm: () => '最も多く呼び出したレルム', callsMostly: (_, fn) => `回の呼び出し、主に${fn}`,
    onGnoSwap: () => 'GnoSwapでのスワップ', swapPlural: () => '回',
    deployed: () => 'デプロイしたレルム', builderLine: (d) => ja.builderHeadline(d),
    hadSay: () => 'ガバナンスに参加しました', unlocked: () => '獲得した実績', persona: (shared) => (shared ? 'シーズンペルソナ' : 'あなたのシーズンペルソナ'),
    outro: (shared, s, final) => (final ? `これが${shared ? '' : 'あなたの'}${sn(s)}でした。` : `ここまでが${shared ? '' : 'あなたの'}${sn(s)}です。`),
  },

  // image download
  imagePersona: 'あなたのシーズンペルソナ', imageTopRealm: '最も多く呼び出したレルム',
};
