/*
  データ読み込み関数
  画面のコードは、データが必要なときに必ずここの関数を使う。
  （JSONファイルを直接読まない）

  今は data/*.json（ダミーデータ）を読んでいる。
  後で Supabase に切り替えるときは、このファイルの中身だけを書き換えれば、
  画面のコードは変えなくて済む。
  そのため、すべての関数を async（結果を待ってから使う形）にしている。
  使い方：const events = await getEvents();
*/

// JSONファイルを読み込む（Vite が JSON をそのまま JavaScript のデータにしてくれる）
import facilitiesJson from '../../data/facilities.json';
import sponsorsJson from '../../data/sponsors.json';
import reportsJson from '../../data/reports.json';
import externalServicesJson from '../../data/external-services.json';

// 月ごとのファイルをまとめて読み込む。
// data/ に events_2027-01.json や notices_2027-01.json を追加するだけで、
// このファイルを書き換えなくても自動で表示に反映される。
//   events*.json  … events.json（11月分）, events_2026-12.json, ...
//   notices*.json … notices.json（11月分）, notices_2026-12.json, ...
// import.meta.glob は Vite の機能で、名前が合うファイルを全部読み込んでくれる。
const eventFiles = import.meta.glob('../../data/events*.json', { eager: true, import: 'default' });
const noticeFiles = import.meta.glob('../../data/notices*.json', { eager: true, import: 'default' });

// 全ファイルの中から、指定した項目（events など）の配列を1つにつなげる
function mergeList(files, key) {
  return Object.keys(files)
    .sort() // ファイル名順に並べて、結果が毎回同じ順番になるようにする
    .flatMap((path) => files[path][key] ?? []);
}

// notices*.json には「お知らせ」「臨時休所」「おたより」の3つが入っている
const allEvents = mergeList(eventFiles, 'events');
const allNotices = mergeList(noticeFiles, 'notices');
const allClosures = mergeList(noticeFiles, 'closures');
const allNewsletters = mergeList(noticeFiles, 'newsletters');

/** 施設の一覧 */
export async function getFacilities() {
  return facilitiesJson.facilities;
}

/** 施設を1つ取り出す（見つからなければ null） */
export async function getFacilityById(id) {
  return facilitiesJson.facilities.find((f) => f.id === id) ?? null;
}

/**
 * イベントの一覧
 * 公開中（published）と中止（cancelled）だけを返す。下書き（draft）は利用者に見せない。
 * （Supabase では同じことを RLS というしくみで制御する）
 */
export async function getEvents() {
  return allEvents.filter((e) => e.status !== 'draft');
}

/** イベントを1つ取り出す（見つからなければ null） */
export async function getEventById(id) {
  const events = await getEvents();
  return events.find((e) => e.id === id) ?? null;
}

/** お知らせの一覧 */
export async function getNotices() {
  return allNotices;
}

/** お知らせを1つ取り出す（見つからなければ null） */
export async function getNoticeById(id) {
  return allNotices.find((n) => n.id === id) ?? null;
}

/** 臨時休所の一覧 */
export async function getClosures() {
  return allClosures;
}

/** おたよりの一覧 */
export async function getNewsletters() {
  return allNewsletters;
}

/** おたよりを1つ取り出す（見つからなければ null） */
export async function getNewsletterById(id) {
  return allNewsletters.find((n) => n.id === id) ?? null;
}

/**
 * 協力者（協賛）の一覧
 * today（「2026-12-03」の形）が掲載期間（start_date〜end_date）に入っているものだけ返す。
 * 期間の外のものは、どこにも表示しない。placement を渡すと、その掲載場所（footer / pr_area / map）のものだけに絞る。
 */
export async function getSponsors(today, placement = null) {
  return sponsorsJson.sponsors.filter(
    (s) =>
      (!s.start_date || s.start_date <= today) &&
      (!s.end_date || today <= s.end_date) &&
      (!placement || s.placements.includes(placement)),
  );
}

/** 取材レポートの一覧（あそびの地図で使う） */
/** 外部サービス（保育ナビなど）。url が空のもの、http(s) 以外のものは出さない */
export async function getExternalServices() {
  return (externalServicesJson.services ?? []).filter((s) => /^https?:\/\//i.test(s.url ?? ''));
}

export async function getReports() {
  return reportsJson.reports;
}
