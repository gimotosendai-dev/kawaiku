/*
  イベント詳細画面（#/event/:id）
  docs/02_画面一覧.md の「2 イベント詳細」：
  写真、イベント名、日時、場所、対象月齢、定員、要予約、料金、持ち物、説明、施設カード、
  画面下に固定の予約ボタン。
*/
import { getEventById, getFacilityById } from '../data/index.js';
import { renderReservationBar } from '../components/reservationBar.js';
import { esc, formatAge, formatCapacity, formatFee } from '../utils/format.js';
import { formatDate, formatTimeRange } from '../utils/date.js';
import { getCategory } from '../utils/category.js';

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

// params.id に URL の「ev001」の部分が入ってくる
export async function renderEvent(params) {
  const ev = await getEventById(params.id);

  if (!ev) {
    return `
      <div class="board">
        <h1>イベントが見つかりません</h1>
        <p class="note">ID：${esc(params.id)}</p>
        <p><a href="#/">トップへ戻る</a></p>
      </div>
    `;
  }

  const facility = await getFacilityById(ev.facility_id);
  const category = getCategory(ev.category);

  // 写真があれば写真、なければジャンルのアイコン
  const visual = ev.image_url
    ? `<img class="detail__img" src="${esc(ev.image_url)}" alt="" />`
    : `<div class="detail__icon" aria-hidden="true">${category.icon}</div>`;

  // タグ（対象月齢・要予約・駐車場混雑・対象の補足）
  const tags = [];
  if (ev.status === 'cancelled') tags.push('<span class="tag tag--cancel">中止</span>');
  tags.push(`<span class="tag">${esc(category.label)}</span>`);
  tags.push(`<span class="tag">${esc(formatAge(ev.min_age_months, ev.max_age_months))}</span>`);
  if (ev.reservation_required) tags.push('<span class="tag tag--strong">要予約</span>');
  if (ev.parking_busy) tags.push('<span class="tag tag--warn">駐車場混雑</span>');
  for (const t of ev.target_tags ?? []) tags.push(`<span class="tag">${esc(t)}</span>`);

  // 場所：施設の外で開催するときは place_name（集合場所）、なければ施設の場所
  const place = ev.place_name
    ? esc(ev.place_name)
    : esc([facility?.name, facility?.host].filter(Boolean).join('（') + (facility?.host ? '）' : ''));

  // 持ち物
  const items = ev.items_to_bring ?? [];
  const itemsHtml = items.length
    ? `<ul class="detail__list">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`
    : '';

  // おたよりから転記したイベントには、出どころを小さく表示する（source_note「12月号おたより」→「おたより（12月号）」）
  let sourceHtml = '';
  if (ev.source === 'newsletter') {
    const issue = /(\d+月号)/.exec(ev.source_note ?? '')?.[1];
    const from = issue ? `おたより（${issue}）` : (ev.source_note ?? 'おたより');
    sourceHtml = `<p class="note detail__source">${esc(from)}より・最新情報は施設へ</p>`;
  }

  // 施設カード（施設名と下のボタンから、支援センター詳細へ移動できる）
  const facilityCard = facility
    ? `
      <section class="facility-card">
        <p class="facility-card__name"><a href="#/facility/${encodeURIComponent(facility.id)}">${esc(facility.name)}</a></p>
        <p class="note">${esc(facility.host ?? '')}</p>
        <p class="facility-card__row">📍 ${esc(facility.address ?? '')}</p>
        ${facility.reservation_note ? `<p class="facility-card__row">📝 予約方法：${esc(facility.reservation_note)}</p>` : ''}
        <a class="btn btn--outline facility-card__link" href="#/facility/${encodeURIComponent(facility.id)}">支援センターの詳細を見る</a>
      </section>
    `
    : '';

  return `
    <div class="event-detail">
      <p class="back-link"><a href="#/">← トップへ戻る</a></p>

      <div class="board">
      <div class="detail__visual">
        <div class="detail__band">${esc(facility?.name ?? '')}</div>
        ${visual}
      </div>

      <h1 class="detail__title">${esc(ev.title)}</h1>
      <div class="tags">${tags.join('')}</div>

      <dl class="detail-rows">
        ${row('日時', `${esc(formatDate(ev.date))}<br />${esc(formatTimeRange(ev.start_time, ev.end_time))}`)}
        ${row('場所', place)}
        ${row('対象', esc(formatAge(ev.min_age_months, ev.max_age_months)))}
        ${row('定員', esc(formatCapacity(ev.capacity, ev.reservation_required)))}
        ${row('予約', ev.reservation_required ? '要予約' : '予約不要')}
        ${row('料金', esc(formatFee(ev.fee_yen)))}
        ${row('持ち物', itemsHtml)}
      </dl>

      ${sourceHtml}

      ${ev.description ? `<section class="detail__section"><h2>内容</h2><p>${esc(ev.description)}</p></section>` : ''}

      ${facilityCard}
      </div>
    </div>

    ${renderReservationBar(ev, facility)}
  `;
}
