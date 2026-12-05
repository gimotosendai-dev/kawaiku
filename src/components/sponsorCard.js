/*
  トップの「おすすめ」（PR枠）のカード
  今日のイベントと同じ白いカード（.slide-card）。違うのは次の点：
  - 写真は協力者の記事の画像、日付タブは「日付」か「期間」
  - タブは左上に置き、右上には、広告（is_pr）のときだけ黄色い丸の「PR」を置く
  - 押すと、協力者の詳細（sponsorModal.js）を開く
*/
import { esc } from '../utils/format.js';
import { getDateParts, formatMonthDay } from '../utils/date.js';

/** タブに出す文字：日付（12/24（水））か、期間（12/1〜12/20） */
function renderWhen(post) {
  if (post.date) {
    const { md, dow } = getDateParts(post.date);
    return `${md}（${dow}）`;
  }
  if (post.start_date && post.end_date) {
    return `${formatMonthDay(post.start_date)}〜<wbr>${formatMonthDay(post.end_date)}`;
  }
  return '';
}

/** 記事1件ぶんのカード（post は記事、sponsor はその協力者） */
export function renderPostCard(post, sponsor) {
  const when = renderWhen(post);
  const tags = (post.tags ?? []).map((t) => `<span class="tag">${esc(t)}</span>`).join('');
  return `
    <button type="button" class="slide-card slide-card--sponsor" data-detail-open="${esc(sponsor.id)}"
            aria-label="${esc(post.title)}（${esc(sponsor.name)}）の詳細を開く">
      <div class="slide-card__media">
        <img class="slide-card__img" src="${esc(post.image_url)}" alt="" loading="lazy" />
        ${when ? `<div class="slide-card__tab"><span class="slide-card__time">${when}</span></div>` : ''}
        ${sponsor.is_pr ? '<span class="pr-badge" aria-label="広告">PR</span>' : ''}
      </div>
      <div class="slide-card__body">
        <p class="slide-card__title">${esc(post.title)}</p>
        <p><span class="slide-card__facility">${esc(sponsor.name)}</span></p>
        ${tags ? `<div class="tags">${tags}</div>` : ''}
      </div>
    </button>
  `;
}
