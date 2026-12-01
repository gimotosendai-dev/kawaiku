/*
  イベントの絞り込み（「さがす」ページ #/events 用）
  条件は「filters」というオブジェクトで持ち、URL の「?age=8&facility=tetote」の形と行き来できる。
  画面の部品とは関係ない「計算だけ」の関数をここにまとめる。

  filters の中身：
    date     '' / 'today' / 'tomorrow' / 'week' / 'month' / '2026-12-03'（日付を指定）
    facility 施設IDの配列        category ジャンルの配列
    age      子どもの月齢（数値）。null なら指定なし
    tag      対象（target_tags）の配列
    free     true なら「予約不要のみ」
    q        キーワード
*/
import { addDays, sortEvents } from './date.js';

// 対象（target_tags）の選択肢
export const TARGET_TAGS = ['妊婦さん歓迎', 'パパと一緒', '保護者向け', '双子さん', '初めての方'];

/** 条件がなにもない状態 */
export function emptyFilters() {
  return { date: '', facility: [], category: [], age: null, tag: [], free: false, q: '' };
}

const DATE_WORDS = ['today', 'tomorrow', 'week', 'month'];

/** URL の「?…」部分（URLSearchParams）から条件を取り出す。おかしな値は無視する */
export function parseFilters(params) {
  const f = emptyFilters();
  const date = params.get('date') ?? '';
  if (DATE_WORDS.includes(date) || /^\d{4}-\d{2}-\d{2}$/.test(date)) f.date = date;

  const list = (key) => (params.get(key) ?? '').split(',').filter(Boolean);
  f.facility = list('facility');
  f.category = list('category');
  f.tag = list('tag').filter((t) => TARGET_TAGS.includes(t));

  const age = params.get('age');
  if (age !== null && /^\d{1,3}$/.test(age)) f.age = Number(age);

  f.free = params.get('free') === '1';
  f.q = (params.get('q') ?? '').trim();
  return f;
}

/** 条件を「age=8&facility=tetote」のような文字列にする（空の条件は入れない） */
export function filtersToQuery(f) {
  const p = new URLSearchParams();
  if (f.date) p.set('date', f.date);
  if (f.facility.length) p.set('facility', f.facility.join(','));
  if (f.category.length) p.set('category', f.category.join(','));
  if (f.age !== null) p.set('age', String(f.age));
  if (f.tag.length) p.set('tag', f.tag.join(','));
  if (f.free) p.set('free', '1');
  if (f.q) p.set('q', f.q);
  return p.toString();
}

/** 指定されている条件の数（「絞り込み（2件の条件）」の表示用） */
export function countFilters(f) {
  // age は 0（0歳0か月）も「指定あり」なので、null かどうかで調べる
  return [f.date, f.facility.length, f.category.length, f.age !== null, f.tag.length, f.free, f.q].filter(Boolean).length;
}

/** 日付の条件を「いつからいつまで」にする。条件なしなら今日から先すべて */
function dateRange(date, today) {
  const [y, m, d] = today.split('-').map(Number);
  switch (date) {
    case 'today':
      return [today, today];
    case 'tomorrow':
      return [addDays(today, 1), addDays(today, 1)];
    case 'week': {
      // 今日から、その週の日曜日まで（日曜日が今日なら今日だけ）
      const dow = new Date(y, m - 1, d).getDay(); // 0=日曜
      return [today, addDays(today, (7 - dow) % 7)];
    }
    case 'month': {
      const last = new Date(y, m, 0).getDate(); // その月の最終日
      return [today, `${String(y)}-${String(m).padStart(2, '0')}-${String(last).padStart(2, '0')}`];
    }
    case '':
      return [today, '9999-12-31'];
    default:
      return [date, date]; // 日付を指定
  }
}

/** 子どもの月齢で参加できるか（min/max が null なら制限なし） */
export function matchesAge(event, months) {
  if (event.min_age_months !== null && event.min_age_months !== undefined && months < event.min_age_months) return false;
  if (event.max_age_months !== null && event.max_age_months !== undefined && months > event.max_age_months) return false;
  return true;
}

/** 全角・半角や大文字・小文字の違いをそろえる（検索用） */
function normalize(text) {
  return String(text ?? '').normalize('NFKC').toLowerCase();
}

/** 条件に合うイベントを、日付・時間の順にして返す */
export function applyFilters(events, f, today) {
  const [from, to] = dateRange(f.date, today);
  const words = normalize(f.q).split(/\s+/).filter(Boolean);

  const result = events.filter((e) => {
    if (e.date < from || e.date > to) return false;
    if (f.facility.length && !f.facility.includes(e.facility_id)) return false;
    if (f.category.length && !f.category.includes(e.category)) return false;
    if (f.age !== null && !matchesAge(e, f.age)) return false;
    // 対象：選んだものの「どれか」に当てはまればよい
    if (f.tag.length && !f.tag.some((t) => (e.target_tags ?? []).includes(t))) return false;
    if (f.free && e.reservation_required) return false;
    if (words.length) {
      const text = normalize(`${e.title} ${e.description ?? ''}`);
      if (!words.every((w) => text.includes(w))) return false; // 言葉が全部入っているものだけ
    }
    return true;
  });
  return sortEvents(result);
}
