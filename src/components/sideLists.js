/*
  インタビューとPRの一覧
  ・1280px以上：画面の左のカラム（#side-left）に、いつも表示する
  ・1279px以下：左のカラムは出ないので、トップの中央（おすすめスポットの下）にインタビューだけ入れる（PRはおすすめスポットに出る）
  どちらも同じ HTML（renderSideLists）を使う。カードを押すと、詳細モーダル（detailModal.js）が開く。
  インタビュー＝取材レポート（data/reports.json）、PR＝協力者のうちPR枠に出すもの（data/sponsors.json の pr_area）
*/
import { getReports, getSponsors, getFacilities } from '../data/index.js';
import { getToday } from '../utils/date.js';
import { formatDate } from '../utils/date.js';
import { esc } from '../utils/format.js';
import { addDetails, sponsorDetail, reportDetail } from './detailModal.js';

// 一覧モーダル（listModal.js）で使うカードのHTML。renderSideLists を呼ぶたびに更新する
let listCards = { interviews: [], prs: [] };
export const getListCards = () => listCards;

/** 見出し（押すと一覧モーダルが開く）と「すべて見る」ボタン */
const OPEN_LIST_BTN = '<button type="button" class="side-all" data-open-list>すべて見る</button>';
const titleBtn = (id, text) => `<h2 class="side-block__title" id="${id}"><button type="button" class="side-block__title-btn" data-open-list>${text}</button></h2>`;

/** インタビュー（取材レポート）1件：写真・タイトル・施設名と日付 */
function renderInterviewCard(r, facility) {
  return `
    <button type="button" class="side-card" data-detail-open="${esc(r.id)}">
      <span class="side-card__media"><img class="side-card__img" src="${esc(r.main_image_url)}" alt="" loading="lazy" /></span>
      <span class="side-card__body">
        <span class="side-card__title">${esc(r.title)}</span>
        <span class="side-card__meta">${esc(facility?.name ?? '')}　${r.date ? esc(formatDate(r.date)) : ''}</span>
      </span>
    </button>`;
}

/** PR（協力者）1件：写真・名前・短い紹介。PRのカードには、必ず tag-pr.svg を付けて、インタビューと区別する */
function renderPrCard(s) {
  return `
    <button type="button" class="side-card side-card--pr" data-detail-open="${esc(s.id)}">
      <span class="side-card__media">
        <img class="side-card__img" src="${esc(s.main_image_url)}" alt="" loading="lazy" />
        <img class="side-card__pr" src="/design/v5/tag-pr.svg" alt="PR（広告）" />
      </span>
      <span class="side-card__body">
        <span class="side-card__title">${esc(s.name)}</span>
        <span class="side-card__meta">${esc(s.summary)}</span>
      </span>
    </button>`;
}

/** インタビュー2つ → PR1つ の順で、1つの一覧に混ぜる（足りなくなったほうは、残りだけ続ける） */
function mixCards(interviewCards, prCards) {
  const out = [];
  let i = 0;
  let p = 0;
  while (i < interviewCards.length || p < prCards.length) {
    for (let k = 0; k < 2 && i < interviewCards.length; k++) out.push(interviewCards[i++]);
    if (p < prCards.length) out.push(prCards[p++]);
  }
  return out;
}

/** 一覧のHTMLを作り、詳細モーダルで使うデータも登録する。何もなければ空の文字を返す
    interviewsOnly が true のときは、インタビューだけ（1279px以下で、中央に出す分） */
export async function renderSideLists({ interviewsOnly = false } = {}) {
  const [reports, sponsors, facilities] = await Promise.all([
    getReports(),
    getSponsors(getToday(), 'pr_area'),
    getFacilities(),
  ]);
  const facilityMap = Object.fromEntries(facilities.map((f) => [f.id, f]));
  addDetails([...sponsors.map(sponsorDetail), ...reports.map((r) => reportDetail(r, facilityMap[r.facility_id]))]);

  const sortedReports = [...reports].sort((a, b) => (a.date < b.date ? 1 : -1));
  const interviewCards = sortedReports.map((r) => renderInterviewCard(r, facilityMap[r.facility_id]));
  const prCards = sponsors.map(renderPrCard);
  listCards = { interviews: interviewCards, prs: prCards };

  if (interviewsOnly) {
    return interviewCards.length
      ? `<section class="side-block" aria-labelledby="side-interview">
           <div class="side-block__head">
             ${titleBtn('side-interview', 'インタビュー')}
             ${OPEN_LIST_BTN}
           </div>
           <div class="side-block__list">${interviewCards.join('')}</div>
         </section>`
      : '';
  }
  const cards = mixCards(interviewCards, prCards);
  return cards.length
    ? `<section class="side-block side-block--mixed" aria-labelledby="side-mixed">
         <div class="side-block__head">
           ${titleBtn('side-mixed', 'インタビュー・PR')}
           ${OPEN_LIST_BTN}
           <button type="button" class="side-pause" id="side-pause" aria-pressed="false" aria-label="流れる動きを一時停止" hidden>
             <span class="side-pause__icon" aria-hidden="true"></span><span>一時停止</span>
           </button>
         </div>
         <div class="side-block__list" id="side-list">${cards.join('')}</div>
       </section>`
    : '';
}
