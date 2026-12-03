/*
  さがす・イベント一覧（#/events）
  絞り込みの条件はURLに残す（例：#/events?age=8&facility=tetote）。
    - 条件を変えるたびに、URLを書き換える（履歴にも残るので、戻るボタンで前の条件に戻れる）
    - URLの条件は、共有してもそのまま使える
    - 最後に使った条件は、この端末に覚えておく（localStorage）。条件なしで開いたとき、それを使う
  条件を変えたときは、画面全体を描き直さず、結果の部分だけを入れ替える
  （キーワードを打っている途中で、入力欄の文字が消えないようにするため）。
*/
import { getEvents, getFacilities, getClosures } from '../data/index.js';
import { renderEventCard } from '../components/eventCard.js';
import { renderSection } from '../components/section.js';
import { CATEGORIES } from '../utils/category.js';
import { getToday, formatDate } from '../utils/date.js';
import { esc } from '../utils/format.js';
import {
  TARGET_TAGS,
  emptyFilters,
  parseFilters,
  filtersToQuery,
  countFilters,
  applyFilters,
} from '../utils/eventFilter.js';

const STORAGE_KEY = 'kawaiku:eventFilters';

// いま「さがす」ページにいるか。ページの外から来たときだけ、記憶していた条件を使う
// （ページの中で戻るボタンを押したときに、記憶していた条件で上書きされてしまわないように）
let onEventsPage = false;
window.addEventListener('hashchange', () => {
  if (!location.hash.startsWith('#/events')) onEventsPage = false;
});

// 画面を描いたときに読み込んだデータ（条件を変えたときの結果の作り直しで使う）
let data = null;

// ===== 端末への記憶（localStorage は使えない設定のこともあるので、try/catch で囲む） =====
function loadSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function save(query) {
  try {
    if (query) localStorage.setItem(STORAGE_KEY, query);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 記憶できなくても、絞り込みそのものは使えるので、何もしない
  }
}

/** 今のURLを保ったまま、「#/events?条件」の部分だけを作る（?date= のデモ用の指定は残す） */
function eventsUrl(query) {
  return `${location.pathname}${location.search}#/events${query ? `?${query}` : ''}`;
}

// ===== 絞り込みの部品 =====

/** 選択肢の1つ（丸いボタンの見た目のラジオ／チェック） */
function choice(type, name, value, label, checked) {
  return `
    <label class="choice">
      <input type="${type}" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''} />
      <span>${esc(label)}</span>
    </label>`;
}

function group(title, body) {
  return `<fieldset class="filter-group"><legend>${esc(title)}</legend>${body}</fieldset>`;
}

const DATE_CHOICES = [
  ['', 'すべて'],
  ['today', '今日'],
  ['tomorrow', '明日'],
  ['week', '今週'],
  ['month', '今月'],
  ['pick', '日付を指定'],
];

function renderForm(f, facilities, today) {
  const isPick = /^\d{4}-\d{2}-\d{2}$/.test(f.date);
  const dateMode = isPick ? 'pick' : f.date;
  const years = Math.floor((f.age ?? 0) / 12);
  const months = (f.age ?? 0) % 12;

  const dateHtml = `
    <div class="choices">${DATE_CHOICES.map(([v, l]) => choice('radio', 'date', v, l, v === dateMode)).join('')}</div>
    <input class="field" type="date" name="datePick" value="${isPick ? esc(f.date) : esc(today)}" ${isPick ? '' : 'hidden'} aria-label="日付を指定" />`;

  const facilityHtml = `<div class="choices">${facilities
    .map((x) => choice('checkbox', 'facility', x.id, x.name, f.facility.includes(x.id)))
    .join('')}</div>`;

  const categoryHtml = `<div class="choices">${Object.entries(CATEGORIES)
    .map(([key, c]) => choice('checkbox', 'category', key, c.label, f.category.includes(key)))
    .join('')}</div>`;

  const yearOptions = ['<option value="">指定なし</option>']
    .concat([0, 1, 2, 3, 4, 5, 6].map((y) => `<option value="${y}" ${f.age !== null && y === years ? 'selected' : ''}>${y}歳</option>`))
    .join('');
  const monthOptions = Array.from({ length: 12 }, (_, m) => `<option value="${m}" ${m === months ? 'selected' : ''}>${m}か月</option>`).join('');
  const ageHtml = `
    <div class="age-row">
      <select class="field" name="ageYear" aria-label="歳">${yearOptions}</select>
      <select class="field" name="ageMonth" aria-label="か月" ${f.age === null ? 'disabled' : ''}>${monthOptions}</select>
    </div>
    <p class="note">この月齢で参加できるイベントだけを表示します。</p>`;

  const tagHtml = `<div class="choices">${TARGET_TAGS.map((t) => choice('checkbox', 'tag', t, t, f.tag.includes(t))).join('')}</div>`;

  const freeHtml = `<div class="choices">${choice('checkbox', 'free', '1', '予約不要のみ', f.free)}</div>`;

  const keywordHtml = `<input class="field" type="search" name="q" value="${esc(f.q)}" placeholder="イベント名・説明から探す" autocomplete="off" />`;

  return `
    <form class="filters" id="filters" autocomplete="off">
      ${group('日付', dateHtml)}
      ${group('支援センター（複数選べます）', facilityHtml)}
      ${group('ジャンル', categoryHtml)}
      ${group('子どもの月齢', ageHtml)}
      ${group('対象', tagHtml)}
      ${group('予約', freeHtml)}
      ${group('キーワード', keywordHtml)}
      <button type="button" class="btn btn--outline" data-action="reset">条件をリセット</button>
    </form>`;
}

// ===== 結果の表示 =====

function renderResults(f) {
  const { events, facilityMap, closures, today } = data;
  const list = applyFilters(events, f, today);

  if (list.length === 0) {
    return `
      <p class="events-count">0件</p>
      <div class="empty">
        <p>条件に合うイベントがありません。条件をゆるめてみてください。</p>
        <button type="button" class="btn btn--primary" data-action="reset">条件をリセット</button>
      </div>`;
  }

  // 日付ごとにまとめる（list は日付順に並んでいる）
  const days = [];
  for (const e of list) {
    const last = days[days.length - 1];
    if (last && last.date === e.date) last.items.push(e);
    else days.push({ date: e.date, items: [e] });
  }

  const sections = days
    .map(({ date, items }) => {
      // その日の臨時休所（施設で絞っているときは、その施設の分だけ）
      const closed = closures
        .filter((c) => c.date === date && (f.facility.length === 0 || f.facility.includes(c.facility_id)))
        .map((c) => `<span class="day-closure">${esc(facilityMap[c.facility_id]?.name ?? '')}は休所</span>`)
        .join('');
      return `
        <section class="events-day">
          <h2 class="events-day__title">${esc(formatDate(date))}${closed}</h2>
          <div class="card-grid">${items.map((e) => renderEventCard(e, facilityMap[e.facility_id])).join('')}</div>
        </section>`;
    })
    .join('');

  return `<p class="events-count">${list.length}件</p>${sections}`;
}

/** 「絞り込み」の見出しの横に、使っている条件の数を出す */
function conditionLabel(f) {
  const n = countFilters(f);
  return n > 0 ? `${n}件の条件` : '';
}

// ===== 画面 =====

export async function renderEvents(_params, query = new URLSearchParams()) {
  const [events, facilities, closures] = await Promise.all([getEvents(), getFacilities(), getClosures()]);
  const today = getToday();
  data = { events, facilities, closures, today, facilityMap: Object.fromEntries(facilities.map((x) => [x.id, x])) };

  // URLに条件がなく、ページの外から来たときは、この端末に覚えている最後の条件を使う
  const cameFromOutside = !onEventsPage;
  onEventsPage = true;
  let f = parseFilters(query);
  if (filtersToQuery(f) === '' && cameFromOutside) {
    const saved = loadSaved();
    if (saved) f = parseFilters(new URLSearchParams(saved));
  }
  data.initial = f;

  return `
    <p class="back-link"><a href="#/">← トップへ戻る</a></p>
    <h1>イベントをさがす</h1>
    ${renderSection({
      id: 'sec-filters',
      color: 'search',
      icon: 'menu_search.svg',
      title: '絞り込み',
      sub: conditionLabel(f),
      body: renderForm(f, facilities, today),
    })}
    <div id="events-results" class="board" aria-live="polite">${renderResults(f)}</div>
  `;
}

/** フォームの今の状態から、条件を読み取る */
function readForm(form) {
  const f = emptyFilters();
  const fd = new FormData(form);
  const mode = fd.get('date') ?? '';
  f.date = mode === 'pick' ? fd.get('datePick') || data.today : mode;
  f.facility = fd.getAll('facility');
  f.category = fd.getAll('category');
  f.tag = fd.getAll('tag');
  f.free = fd.get('free') === '1';
  f.q = String(fd.get('q') ?? '').trim();
  const year = fd.get('ageYear');
  f.age = year === '' || year === null ? null : Number(year) * 12 + Number(fd.get('ageMonth') ?? 0);
  return f;
}

/** 条件の値を、フォームの部品に反映する（リセットのときに使う） */
function writeForm(form, f) {
  form.querySelectorAll('input[name="date"]').forEach((r) => {
    const isPick = /^\d{4}-\d{2}-\d{2}$/.test(f.date);
    r.checked = r.value === (isPick ? 'pick' : f.date);
  });
  for (const name of ['facility', 'category', 'tag']) {
    form.querySelectorAll(`input[name="${name}"]`).forEach((c) => (c.checked = f[name].includes(c.value)));
  }
  form.elements.free.checked = f.free;
  form.elements.q.value = f.q;
  form.elements.ageYear.value = f.age === null ? '' : String(Math.floor(f.age / 12));
  form.elements.ageMonth.value = String((f.age ?? 0) % 12);
  syncVisibility(form);
}

/** 「日付を指定」のときだけ日付の入力欄を出す。月齢の「か月」は歳を選んだときだけ選べる */
function syncVisibility(form) {
  form.elements.datePick.hidden = form.elements.date.value !== 'pick';
  form.elements.ageMonth.disabled = form.elements.ageYear.value === '';
}

export function setupEvents() {
  const form = document.getElementById('filters');
  const results = document.getElementById('events-results');
  if (!form || !results) return;

  // スマホでは絞り込みを閉じた状態から始める（結果がすぐ見えるように）。パソコンは開いたまま
  if (!window.matchMedia('(min-width: 1024px)').matches) {
    document.querySelector('#sec-filters details')?.removeAttribute('open');
  }

  // 条件を反映する：URLを書き換え、端末に記憶し、結果を入れ替える
  // replace が true のときは、履歴を増やさずに書き換える（キーワードを1文字打つたびに履歴が増えないように）
  function apply(f, { replace = false } = {}) {
    const query = filtersToQuery(f);
    const url = eventsUrl(query);
    const current = `${location.pathname}${location.search}${location.hash}`;
    if (url !== current) {
      // pushState / replaceState は「戻るボタン」の履歴を操作する。hashchange は起きないので、画面は描き直されない
      history[replace ? 'replaceState' : 'pushState'](null, '', url);
    }
    save(query);
    results.innerHTML = renderResults(f);
    const sub = document.querySelector('#sec-filters .box__sub');
    if (sub) sub.textContent = conditionLabel(f);
  }

  // URLに条件がなくて、記憶していた条件を使ったときは、URLにも反映しておく（共有できるように）
  if (!location.hash.includes('?') && filtersToQuery(data.initial)) apply(data.initial, { replace: true });

  form.addEventListener('submit', (e) => e.preventDefault()); // Enterキーでページが動かないように
  form.addEventListener('change', () => {
    syncVisibility(form);
    apply(readForm(form));
  });

  // キーワードは、打ち終わって少し待ってから反映する
  let timer;
  form.elements.q.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => apply(readForm(form), { replace: true }), 300);
  });

  // 「条件をリセット」（絞り込みの中と、結果が0件のときの2か所にある）
  document.getElementById('app').addEventListener('click', (e) => {
    if (!e.target.closest('[data-action="reset"]')) return;
    writeForm(form, emptyFilters());
    apply(emptyFilters());
  });
}
