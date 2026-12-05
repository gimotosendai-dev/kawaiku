/*
  トップ画面のカード
  ・renderTodayCard：今日のイベントとおすすめスポットで共通の縦型カード（横スライド用）
  ・renderWideCard ：近日開催のイベントの横長カード
  カードの見た目は、白い面・#93CBD1 の太い枠・右下にずらして重ねた #93CBD1 の影（main.css の .ev-card）。
  「まだ参加可能」「予約受付中」「残りわずか」はフェーズ1では出さない。
*/
import { esc, formatAge, formatCapacity } from '../utils/format.js';
import { getDateParts, formatTimeRange } from '../utils/date.js';
import { getCategory } from '../utils/category.js';

/** 写真（なければ、ジャンルのアイコン） */
function renderPhoto(event) {
  const category = getCategory(event.category);
  return event.image_url
    ? `<img class="ev-card__img" src="${esc(event.image_url)}" alt="" loading="lazy" />`
    : `<div class="ev-card__icon" aria-hidden="true">
         <span class="ev-card__emoji">${category.icon}</span>
         <span class="ev-card__genre">${esc(category.label)}</span>
       </div>`;
}

/** タグ：#E5F3F2 の地に #1E4558 の文字。中止・駐車場混雑だけは注意の色 */
function renderTags(event) {
  const tags = [];
  if (event.status === 'cancelled') tags.push('<span class="tag tag--cancel">中止</span>');
  tags.push(`<span class="tag">${esc(formatAge(event.min_age_months, event.max_age_months))}</span>`);
  if (event.reservation_required) tags.push('<span class="tag">要予約</span>');
  const capacity = formatCapacity(event.capacity, event.reservation_required);
  if (capacity) tags.push(`<span class="tag">${esc(capacity)}</span>`);
  if (event.parking_busy) tags.push('<span class="tag tag--warn">駐車場混雑</span>');
  return `<div class="tags">${tags.join('')}</div>`;
}

/** 「くわしくみる？」ボタン（イベント詳細へ） */
const detailButton = (href, label = 'くわしくみる？') => `<a class="cta" href="${href}">${esc(label)}</a>`;

/** 縦型カード（今日のイベント）：写真 → 点線 → イベント名 → 時間 → 説明2行 → タグ → ボタン */
export function renderTodayCard(event, facility) {
  const time = formatTimeRange(event.start_time, event.end_time);
  return `
    <article class="ev-card">
      <div class="ev-card__media">${renderPhoto(event)}</div>
      <hr class="ev-card__rule" />
      <h3 class="ev-card__title">${esc(event.title)}</h3>
      <p class="ev-card__time"><span>${esc(time)}</span>${facility ? `<span class="ev-card__place">${esc(facility.name)}</span>` : ''}</p>
      ${event.description ? `<p class="ev-card__desc">${esc(event.description)}</p>` : ''}
      ${renderTags(event)}
      ${detailButton(`#/event/${encodeURIComponent(event.id)}`)}
    </article>`;
}

/** おすすめスポット（協力者）のカード：今日のイベントと同じ形。PRのものは、左上に黄色い「PR」の札 */
export function renderSpotCard(sponsor) {
  return `
    <article class="ev-card">
      <div class="ev-card__media">
        <img class="ev-card__img" src="${esc(sponsor.main_image_url)}" alt="" loading="lazy" />
        ${sponsor.is_pr ? '<img class="pr-flag" src="/design/v5/tag-pr.svg" alt="PR（広告）" />' : ''}
      </div>
      <hr class="ev-card__rule" />
      <h3 class="ev-card__title">${esc(sponsor.name)}</h3>
      <p class="ev-card__desc">${esc(sponsor.summary)}</p>
      <button type="button" class="cta" data-detail-open="${esc(sponsor.id)}">どんなところかみる？</button>
    </article>`;
}

/**
 * フォルダの形のカードの「タブ」（おたより・支援センター一覧・近日開催で共通）
 * 左に小さな丸、右に施設名。形は CSS だけで作る（main.css の .folder）。
 * nameHtml を渡すと、施設名の部分をその HTML（リンクなど）にする
 */
export function renderFolderTab(name, nameHtml = null) {
  return `<span class="folder__tab"><span class="folder__dot" aria-hidden="true"></span><span class="folder__name">${nameHtml ?? esc(name)}</span><span class="folder__curve" aria-hidden="true"></span></span>`;
}

/** 横長カード（近日開催）：左上に施設名のタブ、左に写真、右にイベント名・日付と時間・説明・タグ・ボタン */
export function renderWideCard(event, facility) {
  const { md, dow } = getDateParts(event.date);
  const time = formatTimeRange(event.start_time, event.end_time);
  return `
    <article class="folder folder--wide">
      ${renderFolderTab(facility?.name ?? '')}
      <div class="folder__body">
        <div class="ev-card__media">${renderPhoto(event)}</div>
        <div class="ev-card__main">
          <h3 class="ev-card__title">${esc(event.title)}</h3>
          <p class="ev-card__when"><span>${md}（${dow}）</span> <span>${esc(time)}</span></p>
          ${event.description ? `<p class="ev-card__desc">${esc(event.description)}</p>` : ''}
          ${renderTags(event)}
          ${detailButton(`#/event/${encodeURIComponent(event.id)}`)}
        </div>
      </div>
    </article>`;
}
