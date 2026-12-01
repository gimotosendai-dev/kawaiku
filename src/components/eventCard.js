/*
  イベントカード（縦型。docs/04_デザインルール.md の「部品」）
  上：画像を大きく（写真がなければ、施設の淡い色の背景にジャンルのアイコン＋ジャンル名）
  中：イベント名、施設名のタグ、対象月齢・要予約・定員などのタグ
  下：黄色の帯に日付と時間（例：12/3(木) 14:30〜15:30）
  カード全体がイベント詳細へのリンク。
*/
import { esc, formatAge, formatCapacity } from '../utils/format.js';
import { formatShortDate, formatTimeRange } from '../utils/date.js';
import { getCategory } from '../utils/category.js';

/**
 * @param event    イベント1件
 * @param facility そのイベントの施設（見つからなければ null）
 * @param options  （今は使わない。呼び出し側の形をそのままにするために残している）
 */
export function renderEventCard(event, facility) {
  const category = getCategory(event.category);
  // 施設の色名（mint など）。CSS の .fc-mint などのクラスで色が決まる
  const color = facility?.color ?? 'mint';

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
  tags.push(`<span class="tag">${esc(formatAge(event.min_age_months, event.max_age_months))}</span>`);
  if (event.reservation_required) tags.push('<span class="tag tag--strong">要予約</span>');
  const capacity = formatCapacity(event.capacity, event.reservation_required);
  if (capacity) tags.push(`<span class="tag">${esc(capacity)}</span>`);
  if (event.parking_busy) tags.push('<span class="tag tag--warn">駐車場混雑</span>');

  // 帯：日付と時間（例：12/3(木) 14:30〜15:30）
  const when = `${formatShortDate(event.date)} ${formatTimeRange(event.start_time, event.end_time)}`;

  return `
    <a class="event-card fc-${esc(color)}" href="#/event/${encodeURIComponent(event.id)}">
      ${visual}
      <div class="event-card__body">
        <p class="event-card__title">${esc(event.title)}</p>
        <p><span class="facility-tag">${esc(facility?.name ?? '')}</span></p>
        <div class="tags">${tags.join('')}</div>
      </div>
      <div class="event-card__date">${esc(when)}</div>
    </a>
  `;
}
