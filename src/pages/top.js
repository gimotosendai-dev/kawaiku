/*
  トップ画面（#/）  docs/02_画面一覧.md の「1 トップ」
  ①ロゴ ②臨時休所の帯 ③今日のイベント ④近日のイベント（どちらも板なしで、濃い背景の上にカードを並べる）
  ⑤お知らせ ⑥おたより ⑦支援センター一覧 ⑧フッター
*/
import {
  getEvents,
  getFacilities,
  getNotices,
  getClosures,
  getNewsletters,
  getSponsors,
} from '../data/index.js';
import {
  getToday,
  isDemoDate,
  addDays,
  formatDate,
  formatMonth,
  formatMonthDay,
  sortEvents,
} from '../utils/date.js';
import { esc, telHref } from '../utils/format.js';
import { renderEventCard, renderSlideCard } from '../components/eventCard.js';
import { renderSection } from '../components/section.js';
import { renderFooter } from '../components/footer.js';
import { renderPostCard } from '../components/sponsorCard.js';
import { setDetails, sponsorDetail, setupDetailCards } from '../components/detailModal.js';

// ===== 表示の決まり（数字を変えれば表示が変わる） =====
// 「近日」とする日数（明日から何日先まで）
const UPCOMING_DAYS = 7;
// 今日・近日のイベントを、トップに最初に何件出すか（残りは「すべて見る」から、さがす画面で見る）
const TOP_CARD_LIMIT = 6;
// 臨時休所の帯を、何日先の分まで出すか（今日を含む）
const CLOSURE_DAYS = 7;

export async function renderTop() {
  const today = getToday();

  // データをまとめて読み込む（Promise.all は「全部そろうまで待つ」）
  const [events, facilities, notices, closures, newsletters, prSponsors] = await Promise.all([
    getEvents(),
    getFacilities(),
    getNotices(),
    getClosures(),
    getNewsletters(),
    getSponsors(today, 'pr_area'), // 掲載期間内で、PR枠に出す協力者
  ]);
  setDetails(prSponsors.map(sponsorDetail)); // カードを押したときの詳細（モーダル）で使う
  const footer = await renderFooter();

  // 施設IDから施設を探しやすくする対応表（{ sukusuku: {...}, ... }）
  const facilityMap = Object.fromEntries(facilities.map((f) => [f.id, f]));

  // 背景は固定の1色。セクションは、それぞれ白い板（.board / .box）に乗せて縦に並べる
  return `
    ${renderHeader(today)}
    ${renderClosureBand(closures, facilityMap, today)}
    ${renderTodayEvents(events, facilityMap, today)}
    ${renderRecommended(prSponsors)}
    ${renderUpcomingEvents(events, facilityMap, today)}
    ${renderNotices(notices, facilityMap, today)}
    ${renderNewsletters(newsletters, facilityMap, today)}
    ${renderFacilityList(facilities)}
    ${footer}
  `;
}

/**
 * 画面を描いたあとに動かす処理（ボタンを押したときの動きなど）
 * main.js から、画面の HTML を入れた直後に呼ばれる。
 */
export function setupTop() {
  document.querySelectorAll('[data-slider]').forEach(setupSlider);
  setupDetailCards(); // 「おすすめ」のカードを押したら、協力者の詳細を開く

  // 「近日のイベントを見る →」のようなリンク：同じ画面の中の該当セクションまでスクロールする
  document.querySelectorAll('[data-scroll-to]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.getElementById(link.dataset.scrollTo);
      target?.querySelector('details')?.setAttribute('open', ''); // 閉じていたら開く
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

/** 横スライドの「前へ」「次へ」ボタンの動き（パソコンで見えるボタン） */
function setupSlider(slider) {
  const track = slider.querySelector('.slider__track');
  const prev = slider.querySelector('[data-slider-prev]');
  const next = slider.querySelector('[data-slider-next]');
  if (!track || !prev || !next) return;

  // 1回押したら、カード1枚ぶん（カードの幅＋すき間）動かす。「動きを減らす」設定の人には、スッと動かす
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const step = () => {
    const card = track.firstElementChild;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return (card?.getBoundingClientRect().width ?? track.clientWidth) + gap;
  };
  const move = (dir) => track.scrollBy({ left: dir * step(), behavior: reduce.matches ? 'auto' : 'smooth' });
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));

  // 端まで来たらボタンを押せなくする。全部が一度に見えているときは、ボタンを隠す
  const update = () => {
    const max = track.scrollWidth - track.clientWidth;
    slider.classList.toggle('is-static', max <= 1);
    prev.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= max - 1;
  };
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

// ① 見出しの文字（ロゴは、全画面幅で上部バーにある）
function renderHeader(today) {
  // ?date= で日付を変えているときは、それがわかるように表示する
  const demo = isDemoDate()
    ? `<p class="demo-date">確認用：${esc(formatDate(today))}を「今日」として表示中</p>`
    : '';
  return `
    <header class="site-header">
      ${demo}
    </header>
  `;
}

// ② 臨時休所の帯（今日から数日先までの分）
function renderClosureBand(closures, facilityMap, today) {
  const until = addDays(today, CLOSURE_DAYS - 1);
  const items = closures
    .filter((c) => c.date >= today && c.date <= until)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  if (items.length === 0) return '';

  const lines = items
    .map((c) => {
      const name = facilityMap[c.facility_id]?.name ?? '';
      // 理由があれば「施設名：理由」、なければ「施設名はお休みです」
      const text = c.reason ? `${name}：${c.reason}` : `${name}はお休みです`;
      return `<li><strong>${esc(formatDate(c.date))}</strong> ${esc(text)}</li>`;
    })
    .join('');

  return `
    <section class="closure-band" aria-label="臨時休所のお知らせ">
      <p class="closure-band__title">臨時休所</p>
      <ul>${lines}</ul>
    </section>
  `;
}

/** カードを並べる（スマホ2列・パソコン3列。並び方は CSS の .card-grid） */
function renderCardGrid(events, facilityMap, id = '') {
  const cards = events
    .slice(0, TOP_CARD_LIMIT)
    .map((e) => renderEventCard(e, facilityMap[e.facility_id]))
    .join('');
  return `<div class="card-grid"${id ? ` id="${id}"` : ''}>${cards}</div>`;
}

/**
 * 今日のイベント：カードを横一列に並べ、指で横にスライドして見る（自動では動かない）。
 * パソコンでは、左右に「前へ」「次へ」のボタンを出す（動かす処理は setupTop の setupSlider）
 */
function renderSlider(events, facilityMap) {
  const cards = events.map((e) => renderSlideCard(e, facilityMap[e.facility_id])).join('');
  return renderSliderHtml(cards, '今日のイベント');
}

/** 横スライドの枠（今日のイベントと、おすすめで共通）。cards はカードのHTML */
function renderSliderHtml(cards, label) {
  return `
    <div class="slider" data-slider>
      <button type="button" class="slider__btn slider__btn--prev" data-slider-prev aria-label="前へ"></button>
      <div class="slider__track" tabindex="0" role="region" aria-label="${label}（横にスライドできます）">${cards}</div>
      <button type="button" class="slider__btn slider__btn--next" data-slider-next aria-label="次へ"></button>
    </div>`;
}

/** カードの下に置く「すべて見る」ボタン（さがす画面へ移動する） */
function renderSeeAll(href) {
  return `<a class="more-button more-button--outside" href="${href}">すべて見る</a>`;
}

// ③ 今日のイベント
function renderTodayEvents(events, facilityMap, today) {
  const list = sortEvents(events.filter((e) => e.date === today));
  const body =
    list.length === 0
      ? `<p class="empty">今日はイベントがありません。
          <a href="#/" data-scroll-to="sec-upcoming">近日のイベントを見る →</a></p>`
      : renderSlider(list, facilityMap);
  const section = renderSection({
    id: 'sec-today',
    color: 'today',
    icon: 'menu_event.svg',
    title: '今日のイベント',
    sub: formatDate(today),
    collapsible: false, // 今日のイベントだけは閉じられない
    framed: false, // 枠なし（背景の上に直接置く）
    body,
  });
  return section + (list.length === 0 ? '' : renderSeeAll('#/events?date=today'));
}

// ③' おすすめ（PR枠）：今日のイベントの下。協力者の記事を、同じ形の横スライドで並べる。
// 広告は1画面に1か所まで。トップの広告枠はここだけ
function renderRecommended(sponsors) {
  const cards = sponsors.flatMap((s) => (s.posts ?? []).map((p) => renderPostCard(p, s))).join('');
  if (!cards) return ''; // 記事がなければ、見出しごと出さない
  return renderSection({
    id: 'sec-recommended',
    color: 'recommend',
    icon: 'menu_introduce.svg',
    title: 'おすすめ',
    collapsible: false,
    framed: false,
    body: renderSliderHtml(cards, 'おすすめ'),
  });
}

// ④ 近日のイベント（2列のカード）
function renderUpcomingEvents(events, facilityMap, today) {
  const from = addDays(today, 1);
  const until = addDays(today, UPCOMING_DAYS);
  const all = sortEvents(events.filter((e) => e.date >= from && e.date <= until));

  const body =
    all.length === 0
      ? '<p class="empty">近日のイベントはありません。</p>'
      : renderCardGrid(all, facilityMap, 'upcoming-grid');

  const section = renderSection({
    id: 'sec-upcoming',
    color: 'search',
    icon: 'menu_search.svg',
    title: '近日のイベント',
    framed: false,
    body,
  });
  return section + (all.length === 0 ? '' : renderSeeAll('#/events'));
}

// ⑤ お知らせ（掲載期間中のもの。新しい順）
function renderNotices(notices, facilityMap, today) {
  const list = notices
    .filter((n) => n.published_on <= today && (!n.expires_on || n.expires_on >= today))
    .sort((a, b) => (a.published_on < b.published_on ? 1 : -1));
  if (list.length === 0) return '';

  // 1行＝施設名のタグ｜タイトル（太字）と掲載日｜オレンジの丸い矢印。行全体がお知らせ詳細へのリンク
  const items = list
    .map((n) => {
      const facility = facilityMap[n.facility_id];
      return `
        <li>
          <a class="row-link" href="#/notice/${encodeURIComponent(n.id)}">
            <span class="facility-tag">${esc(facility?.name ?? '')}</span>
            <span class="row-link__main">
              <span class="row-link__title">${esc(n.title)}</span>
              <span class="row-link__date">${esc(formatMonthDay(n.published_on))}</span>
            </span>
            <span class="arrow-circle" aria-hidden="true"></span>
          </a>
        </li>`;
    })
    .join('');

  return renderSection({
    id: 'sec-notices',
    color: 'notice',
    icon: 'menu_osirase.svg',
    title: 'お知らせ',
    body: `<ul class="plain-list">${items}</ul>`,
  });
}

// ⑥ おたより（支援センター一覧と同じリスト形式。1行に1施設）
// 左に施設名、右に号のボタンを新しい順に並べる。最新号は紺の塗りつぶし、過去の号は紺の線のみ。
// 3か月以上前の号は、下の「過去のおたより」に折りたたむ
const PAST_MONTHS = 3;

function renderNewsletters(newsletters, facilityMap, today) {
  const thisMonth = today.slice(0, 7); // 「2026-11-25」→「2026-11」
  const monthIndex = (m) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)); // 月を通し番号にして差を数える
  const nowIndex = monthIndex(thisMonth);

  // 施設ごとに、今月までの号を新しい順にまとめる（来月以降の号はまだ出さない）
  const recent = {}; // 3か月未満
  const past = {}; // 3か月以上前
  for (const n of [...newsletters].sort((x, y) => (x.month < y.month ? 1 : -1))) {
    if (n.month > thisMonth) continue;
    const bucket = nowIndex - monthIndex(n.month) >= PAST_MONTHS ? past : recent;
    (bucket[n.facility_id] ??= []).push(n);
  }

  // 1行ぶん：施設名＋号のボタン。firstFilled が true なら、先頭（最新号）を塗りつぶす
  const renderRows = (groups, firstFilled) =>
    Object.keys(facilityMap)
      .filter((id) => groups[id])
      .map((id) => {
        const buttons = groups[id]
          .map(
            (n, i) => `
            <a class="issue-button ${firstFilled && i === 0 ? 'is-latest' : ''}" href="#/newsletter/${encodeURIComponent(n.id)}">${esc(formatMonth(n.month))}号</a>`,
          )
          .join('');
        return `
          <li class="letter-row">
            <span class="letter-row__name">${esc(facilityMap[id].name)}</span>
            <span class="letter-row__issues">${buttons}</span>
          </li>`;
      })
      .join('');

  const recentRows = renderRows(recent, true);
  const pastRows = renderRows(past, false);
  if (!recentRows && !pastRows) return '';

  const pastHtml = pastRows
    ? `<details class="past-letters">
         <summary class="past-letters__head">過去のおたより<span class="box__toggle" aria-hidden="true"></span></summary>
         <ul class="plain-list">${pastRows}</ul>
       </details>`
    : '';

  return renderSection({
    id: 'sec-newsletters',
    color: 'letter',
    icon: 'menu_otayori.svg',
    title: 'おたより',
    body: `<ul class="plain-list">${recentRows}</ul>${pastHtml}`,
  });
}

// 電話機のマーク（色は CSS の color に従う）
const PHONE_ICON =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2z"/></svg>';

// ⑦ 支援センター一覧（施設名＋開所時間＋電話ボタン）
function renderFacilityList(facilities) {
  // 行全体が支援センター詳細へのリンク（main の ::after で行いっぱいに広げている）。
  // 電話ボタンだけは、その上に重ねて、別に押せるようにしている
  const items = facilities
    .map(
      (f) => `
      <li class="facility-row">
        <a class="facility-row__main" href="#/facility/${encodeURIComponent(f.id)}">
          <span>
            <span class="facility-row__name">${esc(f.name)}</span>
            <span class="facility-row__hours">${esc(f.open_time)}〜${esc(f.close_time)}</span>
          </span>
        </a>
        <a class="tel-button" href="${esc(telHref(f.phone))}" aria-label="${esc(f.name)}に電話">${PHONE_ICON}</a>
        <span class="chevron-tri" aria-hidden="true"></span>
      </li>`
    )
    .join('');

  return renderSection({
    id: 'sec-facilities',
    color: 'centers',
    icon: 'menu_center.svg',
    title: '支援センター一覧',
    body: `<ul class="plain-list plain-list--fine">${items}</ul>`,
  });
}

