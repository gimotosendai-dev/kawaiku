/*
  イベントカード（docs/04_デザインルール.md の「部品」）
  白い背景＋オレンジの枠。上に黄色の日付の帯（濃い文字）。
  左に正方形の写真（なければ、施設の淡い色の正方形の上にジャンルのアイコン）、
  右にイベント名・時間・施設タグ・その他のタグ（対象月齢・要予約・定員・駐車場混雑）。
  定員は「先着7組」「定員10組」のタグ（ボタンではない）。
  カード全体がイベント詳細へのリンク。
  スマホでは小さめの正方形＋文章、パソコンでは少し大きい正方形の横並び（CSSで切り替え）。
*/
import { esc, formatAge, formatCapacity } from '../utils/format.js';
import { formatDate, formatTimeRange } from '../utils/date.js';
import { getCategory } from '../utils/category.js';

/**
 * @param event    イベント1件
 * @param facility そのイベントの施設（見つからなければ null）
 * @param options  showDate: 日付の帯に日付を出すか（今日のイベントでは開始時間を出すので false）
 */
export function renderEventCard(event, facility, { showDate = true } = {}) {
  const category = getCategory(event.category);
  // 施設の色名（mint など）。CSS の .fc-mint などのクラスで色が決まる
  const color = facility?.color ?? 'mint';

  // 写真があれば写真、なければジャンルのアイコン
  const visual = event.image_url
    ? `<img class="event-card__img" src="${esc(event.image_url)}" alt="" />`
    : `<div class="event-card__icon" aria-hidden="true">${category.icon}</div>`;

  // タグは、値があるものだけ並べる
  const tags = [];
  if (event.status === 'cancelled') tags.push('<span class="tag tag--cancel">中止</span>');
  tags.push(`<span class="tag">${esc(formatAge(event.min_age_months, event.max_age_months))}</span>`);
  if (event.reservation_required) tags.push('<span class="tag tag--strong">要予約</span>');
  const capacity = formatCapacity(event.capacity, event.reservation_required);
  if (capacity) tags.push(`<span class="tag">${esc(capacity)}</span>`);
  if (event.parking_busy) tags.push('<span class="tag tag--warn">駐車場混雑</span>');

  const time = formatTimeRange(event.start_time, event.end_time);
  // 今日のイベントでは、日付の代わりに開始時間（例：9:50〜）を帯に出す
  const dateLabel = showDate ? formatDate(event.date) : formatTimeRange(event.start_time, null) || '今日';

  return `
    <a class="event-card fc-${esc(color)}" href="#/event/${encodeURIComponent(event.id)}">
      <div class="event-card__date">${esc(dateLabel)}</div>
      <div class="event-card__main">
        ${visual}
        <div class="event-card__body">
          <p class="event-card__title">${esc(event.title)}</p>
          <p class="event-card__when">${esc(time)}</p>
          <p class="event-card__facility"><span class="facility-tag">${esc(facility?.name ?? '')}</span></p>
          <div class="tags">${tags.join('')}</div>
        </div>
      </div>
    </a>
  `;
}
