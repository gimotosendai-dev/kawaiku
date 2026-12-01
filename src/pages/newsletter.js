/*
  おたより画面（#/newsletter/:id）
  PDFがあればひらくボタンを出す。なければ「準備中」。
  （PDFは別タブで開く。スマホではPDFを画面内に埋め込むと見づらいため）
*/
import { getNewsletterById, getFacilityById } from '../data/index.js';
import { esc, isSafeUrl } from '../utils/format.js';
import { formatMonth } from '../utils/date.js';
import { renderBottomNav } from '../components/bottomNav.js';

export async function renderNewsletter(params) {
  const newsletter = await getNewsletterById(params.id);

  if (!newsletter) {
    return `
      <h1>おたよりが見つかりません</h1>
      <p class="note">ID：${esc(params.id)}</p>
      <p><a href="#/">トップへ戻る</a></p>
    `;
  }

  const facility = await getFacilityById(newsletter.facility_id);
  const color = facility?.color ?? 'mint';
  const title = `${facility?.name ?? ''} ${formatMonth(newsletter.month)}号 おたより`;

  const body = isSafeUrl(newsletter.file_url) || String(newsletter.file_url ?? '').startsWith('/')
    ? `<a class="btn btn--primary" href="${esc(newsletter.file_url)}" target="_blank" rel="noopener noreferrer">📄 おたよりのPDFをひらく</a>`
    : '<p class="empty">このおたよりは準備中です。</p>';

  return `
    <p class="back-link"><a href="#/">← トップへ戻る</a></p>
    <header class="facility-head fc-${esc(color)}">
      <h1 class="facility-head__name">${esc(title)}</h1>
    </header>
    <section class="section">${body}</section>
    ${
      facility
        ? `<a class="btn btn--outline" href="#/facility/${encodeURIComponent(facility.id)}">${esc(facility.name)}の詳細を見る</a>`
        : ''
    }
    ${renderBottomNav('home')}
  `;
}
