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

/** インタビュー（取材レポート）1件：写真・タイトル・施設名と日付 */
function renderInterviewCard(r, facility) {
  return `
    <button type="button" class="side-card" data-detail-open="${esc(r.id)}">
      <img class="side-card__img" src="${esc(r.main_image_url)}" alt="" loading="lazy" />
      <span class="side-card__body">
        <span class="side-card__title">${esc(r.title)}</span>
        <span class="side-card__meta">${esc(facility?.name ?? '')}　${r.date ? esc(formatDate(r.date)) : ''}</span>
      </span>
    </button>`;
}

/** PR（協力者）1件：写真・名前・短い紹介。広告のものには、黄色い「PR」を付ける（黄色はPRだけ） */
function renderPrCard(s) {
  return `
    <button type="button" class="side-card" data-detail-open="${esc(s.id)}">
      <img class="side-card__img" src="${esc(s.main_image_url)}" alt="" loading="lazy" />
      <span class="side-card__body">
        <span class="side-card__title">${s.is_pr ? '<span class="pr-tag">PR</span>' : ''}${esc(s.name)}</span>
        <span class="side-card__meta">${esc(s.summary)}</span>
      </span>
    </button>`;
}

/** 一覧のHTMLを作り、詳細モーダルで使うデータも登録する。何もなければ空の文字を返す */
export async function renderSideLists({ interviewsOnly = false } = {}) {
  const [reports, sponsors, facilities] = await Promise.all([
    getReports(),
    getSponsors(getToday(), 'pr_area'),
    getFacilities(),
  ]);
  const facilityMap = Object.fromEntries(facilities.map((f) => [f.id, f]));
  addDetails([...sponsors.map(sponsorDetail), ...reports.map((r) => reportDetail(r, facilityMap[r.facility_id]))]);

  const sortedReports = [...reports].sort((a, b) => (a.date < b.date ? 1 : -1));
  const interviews = sortedReports.length
    ? `<section class="side-block" aria-labelledby="side-interview">
         <h2 class="side-block__title" id="side-interview">インタビュー</h2>
         <div class="side-block__list">${sortedReports.map((r) => renderInterviewCard(r, facilityMap[r.facility_id])).join('')}</div>
       </section>`
    : '';
  const prs = sponsors.length && !interviewsOnly
    ? `<section class="side-block" aria-labelledby="side-pr">
         <h2 class="side-block__title" id="side-pr">おすすめ・PR</h2>
         <div class="side-block__list">${sponsors.map(renderPrCard).join('')}</div>
       </section>`
    : '';
  return interviews + prs;
}
