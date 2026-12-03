/*
  イベントカード（小さめの縦型）
  写真：白い太い枠で囲み、角丸。写真の下に、枠と一体の白い帯（イベント名。2行まで）
  その下：半透明の白いラベルを縦に2つ（日付と時間／施設名）、さらに下にタグ（月齢・要予約など）
  紹介文はカードには出さない（イベント詳細にだけ表示）
  カード全体がイベント詳細へのリンク。同じ行のカードは、高さがそろう（CSS の grid）。
  白い板の中（さがす・支援センター詳細）では、配色が青系に切り替わる（main.css の .board .event-card）

  このファイルには、もう1種類のカード（renderSlideCard）もある。
  今日のイベント（横スライド）用：白い角丸のカードで、写真の右上に日付と時間のタブを重ねる。
*/
import { esc, formatAge, formatCapacity } from '../utils/format.js';
import { getDateParts, formatTimeRange } from '../utils/date.js';
import { getCategory } from '../utils/category.js';

/** 写真（なければ、ジャンルのアイコン）。prefix は CSS のクラス名の頭（event-card / slide-card） */
function renderVisual(event, prefix) {
  const category = getCategory(event.category);
  return event.image_url
    ? `<img class="${prefix}__img" src="${esc(event.image_url)}" alt="" loading="lazy" />`
    : `<div class="${prefix}__icon">
         <span class="${prefix}__emoji" aria-hidden="true">${category.icon}</span>
         <span class="${prefix}__genre">${esc(category.label)}</span>
       </div>`;
}

/** タグ（値があるものだけ並べる） */
function renderTags(event) {
  const tags = [];
  if (event.status === 'cancelled') tags.push('<span class="tag tag--cancel">中止</span>');
  tags.push(`<span class="tag tag--age">${esc(formatAge(event.min_age_months, event.max_age_months))}</span>`);
  if (event.reservation_required) tags.push('<span class="tag tag--strong">要予約</span>');
  const capacity = formatCapacity(event.capacity, event.reservation_required);
  if (capacity) tags.push(`<span class="tag">${esc(capacity)}</span>`);
  if (event.parking_busy) tags.push('<span class="tag tag--warn">駐車場混雑</span>');
  return `<div class="tags">${tags.join('')}</div>`;
}

/** 時間：「10:00〜11:30」。「〜」のあとは、せまいとき折り返してよい */
function renderTime(event) {
  return esc(formatTimeRange(event.start_time, event.end_time)).replace('〜', '〜<wbr>');
}

/**
 * 近日・さがす・支援センター詳細で使う、小さめのカード
 * @param event    イベント1件
 * @param facility そのイベントの施設（見つからなければ null）
 */
export function renderEventCard(event, facility) {
  // 開催日：「12/23（火）」
  const { md, dow } = getDateParts(event.date);

  return `
    <a class="event-card" href="#/event/${encodeURIComponent(event.id)}">
      <div class="event-card__media">
        ${renderVisual(event, 'event-card')}
        <p class="event-card__band"><span class="event-card__title">${esc(event.title)}</span></p>
      </div>
      <div class="event-card__labels">
        <p class="event-card__label event-card__when"><span class="event-card__date">${md}（${dow}）</span> <span class="event-card__time">${renderTime(event)}</span></p>
        <p class="event-card__label event-card__facility">${esc(facility?.name ?? '')}</p>
      </div>
      ${renderTags(event)}
    </a>
  `;
}

/**
 * 今日のイベント（横スライド）用のカード
 * 白い角丸のカード。写真の右上に、カードと同じ白のタブを重ねて、日付と時間を2行で書く（時間を大きく）。
 * 写真の下にイベント名、施設名のラベル、タグ。
 */
export function renderSlideCard(event, facility) {
  const { md, dow } = getDateParts(event.date);

  return `
    <a class="slide-card" href="#/event/${encodeURIComponent(event.id)}">
      <div class="slide-card__media">
        ${renderVisual(event, 'slide-card')}
        <div class="slide-card__tab">
          <span class="slide-card__date">${md}（${dow}）</span>
          <span class="slide-card__time">${renderTime(event)}</span>
        </div>
      </div>
      <div class="slide-card__body">
        <p class="slide-card__title">${esc(event.title)}</p>
        <p><span class="slide-card__facility">${esc(facility?.name ?? '')}</span></p>
        ${renderTags(event)}
      </div>
    </a>
  `;
}
