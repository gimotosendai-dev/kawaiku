/*
  支援センター詳細画面（#/facility/:id）
  docs/02_画面一覧.md の「支援センター詳細」：
  開所日・時間、住所（地図アプリで開く）、電話（タップで発信）、予約方法、
  駐車場の注意、今月のイベント、おたより。
*/
import { getFacilityById, getEvents, getNewsletters } from '../data/index.js';
import { getToday, formatMonth, formatOpenDays, sortEvents } from '../utils/date.js';
import { esc, isSafeUrl, telHref, mapHref } from '../utils/format.js';
import { renderEventCard } from '../components/eventCard.js';
import { renderBottomNav } from '../components/bottomNav.js';

/** 「見出し ＋ 内容」の1行をつくる（内容が空なら何も出さない） */
function row(label, valueHtml) {
  if (!valueHtml) return '';
  return `
    <div class="detail-row">
      <dt>${esc(label)}</dt>
      <dd>${valueHtml}</dd>
    </div>
  `;
}

export async function renderFacility(params) {
  const facility = await getFacilityById(params.id);

  if (!facility) {
    return `
      <h1>支援センターが見つかりません</h1>
      <p class="note">ID：${esc(params.id)}</p>
      <p><a href="#/">トップへ戻る</a></p>
    `;
  }

  const today = getToday();
  const thisMonth = today.slice(0, 7); // 「2026-12-05」→「2026-12」
  const [allEvents, allNewsletters] = await Promise.all([getEvents(), getNewsletters()]);

  // この施設の「今月」のイベント
  const events = sortEvents(
    allEvents.filter((e) => e.facility_id === facility.id && e.date.startsWith(thisMonth)),
  );
  // この施設のおたより（来月以降の号はまだ出さない。新しい号が先）
  const newsletters = allNewsletters
    .filter((n) => n.facility_id === facility.id && n.month <= thisMonth)
    .sort((a, b) => (a.month < b.month ? 1 : -1));

  // 開所日・時間
  const hours = `${formatOpenDays(facility.open_days)}　${facility.open_time}〜${facility.close_time}`;

  // 住所：タップで地図アプリが開く
  const address = facility.address
    ? `<a href="${esc(mapHref(facility.address))}" target="_blank" rel="noopener noreferrer">${esc(facility.address)}</a>
       <span class="note">（地図アプリで開きます）</span>`
    : '';

  // 電話：タップで発信
  const phone = facility.phone
    ? `<a href="${esc(telHref(facility.phone))}">${esc(facility.phone)}</a>`
    : '';

  // 予約方法（外部予約の施設は、予約ページへのリンクも出す）
  const reservation = [
    facility.reservation_note ? `<p>${esc(facility.reservation_note)}</p>` : '',
    isSafeUrl(facility.reservation_url)
      ? `<p><a href="${esc(facility.reservation_url)}" target="_blank" rel="noopener noreferrer">施設の予約ページへ</a></p>`
      : '',
  ].join('');

  // 駐車場の注意（データに parking_note があるときだけ表示）
  const parking = facility.parking_note ? esc(facility.parking_note) : '';

  const eventsHtml =
    events.length === 0
      ? '<p class="empty">今月のイベントはありません。</p>'
      : `<div class="card-grid">${events.map((e) => renderEventCard(e, facility)).join('')}</div>`;

  const newslettersHtml =
    newsletters.length === 0
      ? '<p class="empty">おたよりはまだありません。</p>'
      : `<div class="chip-list">${newsletters
          .map(
            (n) => `
            <a class="chip fc-${esc(facility.color)}" href="#/newsletter/${encodeURIComponent(n.id)}">
              ${esc(formatMonth(n.month))}号
            </a>`,
          )
          .join('')}</div>`;

  return `
    <p class="back-link"><a href="#/">← トップへ戻る</a></p>

    <header class="facility-head fc-${esc(facility.color)}">
      <h1 class="facility-head__name">${esc(facility.name)}</h1>
      ${facility.host ? `<p>${esc(facility.host)}</p>` : ''}
    </header>

    <dl class="detail-rows">
      ${row('開所', esc(hours))}
      ${row('住所', address)}
      ${row('電話', phone)}
      ${row('対象', esc(facility.target_note ?? ''))}
      ${row('予約方法', reservation)}
      ${row('駐車場', parking)}
    </dl>

    ${
      facility.phone
        ? `<a class="btn btn--primary facility-call" href="${esc(telHref(facility.phone))}">📞 ${esc(facility.name)}に電話する</a>`
        : ''
    }

    <section class="section">
      <h2>今月のイベント <span class="h2-sub">${esc(formatMonth(thisMonth))}</span></h2>
      ${eventsHtml}
    </section>

    <section class="section">
      <h2>おたより</h2>
      ${newslettersHtml}
    </section>

    ${renderBottomNav('home')}
  `;
}
