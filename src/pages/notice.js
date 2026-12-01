/*
  お知らせ詳細画面（#/notice/:id）
*/
import { getNoticeById, getFacilityById } from '../data/index.js';
import { esc } from '../utils/format.js';
import { formatDate } from '../utils/date.js';
import { renderBottomNav } from '../components/bottomNav.js';

export async function renderNotice(params) {
  const notice = await getNoticeById(params.id);

  if (!notice) {
    return `
      <h1>お知らせが見つかりません</h1>
      <p class="note">ID：${esc(params.id)}</p>
      <p><a href="#/">トップへ戻る</a></p>
    `;
  }

  const facility = await getFacilityById(notice.facility_id);
  const color = facility?.color ?? 'mint';

  return `
    <p class="back-link"><a href="#/">← トップへ戻る</a></p>
    <header class="facility-head fc-${esc(color)}">
      <p>${esc(facility?.name ?? '')}</p>
      <h1 class="facility-head__name">${esc(notice.title)}</h1>
    </header>
    <p class="note">${esc(formatDate(notice.published_on))} 掲載</p>
    <section class="section notice-body">
      <p>${esc(notice.body)}</p>
    </section>
    ${
      facility
        ? `<a class="btn btn--outline" href="#/facility/${encodeURIComponent(facility.id)}">${esc(facility.name)}の詳細を見る</a>`
        : ''
    }
    ${renderBottomNav('home')}
  `;
}
