/*
  イベントカード（縦型。docs/04_デザインルール.md の「部品」）
  カード全体は濃い青の面。
  上：写真（4:3。写真がなければ、薄い水色の地にジャンルの絵文字＋ジャンル名）。
      写真の右上に、同じ青のタブ（日付と時間を2行。日付と時間の数字は Fredoka）を重ねる
  下：イベント名（白・太字）、施設名のラベル、対象月齢・要予約・定員などのタグ
  カード全体がイベント詳細へのリンク。
*/
import { esc, formatAge, formatCapacity } from '../utils/format.js';
import { getDateParts, formatTimeRange } from '../utils/date.js';
import { getCategory } from '../utils/category.js';

/**
 * @param event    イベント1件
 * @param facility そのイベントの施設（見つからなければ null）
 * @param options.timeOnly true なら、タブに時間だけを出す（「今日のイベント」では日付がわかっているため）
 */
export function renderEventCard(event, facility, { timeOnly = false } = {}) {
  const category = getCategory(event.category);

  // 写真があれば写真、なければジャンルのアイコン
  const visual = event.image_url
    ? `<img class="event-card__img" src="${esc(event.image_url)}" alt="" />`
    : `<div class="event-card__icon">
         <span class="event-card__emoji" aria-hidden="true">${category.icon}</span>
         <span class="event-card__genre">${esc(category.label)}</span>
       </div>`;

  // タグは、値があるものだけ並べる
  const tags = [];
  if (event.status === 'cancelled') tags.push('<span class="tag tag--cancel">中止</span>');
  tags.push(`<span class="tag tag--age">${esc(formatAge(event.min_age_months, event.max_age_months))}</span>`);
  if (event.reservation_required) tags.push('<span class="tag tag--strong">要予約</span>');
  const capacity = formatCapacity(event.capacity, event.reservation_required);
  if (capacity) tags.push(`<span class="tag">${esc(capacity)}</span>`);
  if (event.parking_busy) tags.push('<span class="tag tag--warn">駐車場混雑</span>');

  // タブ：1行目に日付（大きい数字）と曜日の丸、2行目に時間。「〜」のあとは、せまいとき折り返してよい
  const time = esc(formatTimeRange(event.start_time, event.end_time)).replace('〜', '〜<wbr>');
  const { md, dow, kind } = getDateParts(event.date);
  const tab = timeOnly
    ? `<div class="event-card__tab event-card__tab--time-only">
         <span class="event-card__time">${time}</span>
       </div>`
    : `<div class="event-card__tab">
         <span class="event-card__when">
           <span class="event-card__md">${md}</span>
           <span class="event-card__dow event-card__dow--${kind}">${dow}</span>
         </span>
         <span class="event-card__time">${time}</span>
       </div>`;

  return `
    <a class="event-card" href="#/event/${encodeURIComponent(event.id)}">
      <div class="event-card__media">
        ${visual}
        ${tab}
      </div>
      <div class="event-card__body">
        <p class="event-card__title">${esc(event.title)}</p>
        <p><span class="facility-tag">${esc(facility?.name ?? '')}</span></p>
        <div class="tags">${tags.join('')}</div>
      </div>
    </a>
  `;
}
