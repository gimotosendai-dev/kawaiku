/*
  イベントカード（小さめの縦型。docs/04_デザインルール.md の「部品」）
  上：写真の枠（4:3・角丸・青い枠）。枠の下部に濃い青の帯を重ねて、イベント名を白い太字で書く（2行まで）。
      写真がなければ、薄い水色の地にジャンルの絵文字＋ジャンル名
  下：施設名（青い文字）、開催日と時間、紹介文（2行まで）、タグ
  カード全体がイベント詳細へのリンク。同じ行のカードは、高さがそろう（CSS の grid）。
*/
import { esc, formatAge, formatCapacity } from '../utils/format.js';
import { getDateParts, formatTimeRange } from '../utils/date.js';
import { getCategory } from '../utils/category.js';

/**
 * @param event    イベント1件
 * @param facility そのイベントの施設（見つからなければ null）
 */
export function renderEventCard(event, facility) {
  const category = getCategory(event.category);

  // 写真があれば写真、なければジャンルのアイコン
  const visual = event.image_url
    ? `<img class="event-card__img" src="${esc(event.image_url)}" alt="" loading="lazy" />`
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

  // 開催日と時間：「12/23（火） 10:00〜11:30」。「〜」のあとは、せまいとき折り返してよい
  const { md, dow } = getDateParts(event.date);
  const time = esc(formatTimeRange(event.start_time, event.end_time)).replace('〜', '〜<wbr>');

  // 紹介文（ないイベントもある。2行までに切るのは CSS）
  const description = event.description
    ? `<p class="event-card__desc">${esc(event.description)}</p>`
    : '';

  return `
    <a class="event-card" href="#/event/${encodeURIComponent(event.id)}">
      <div class="event-card__media">
        ${visual}
        <p class="event-card__band"><span class="event-card__title">${esc(event.title)}</span></p>
      </div>
      <div class="event-card__body">
        <p class="event-card__facility">${esc(facility?.name ?? '')}</p>
        <p class="event-card__when"><span class="event-card__date">${md}（${dow}）</span> <span class="event-card__time">${time}</span></p>
        ${description}
        <div class="tags">${tags.join('')}</div>
      </div>
    </a>
  `;
}
