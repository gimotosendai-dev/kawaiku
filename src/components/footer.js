/*
  フッター（トップと固定ページで共通）
  いちばん上に、協賛の方の一覧（ロゴと名前）。そのすぐ下に、利用規約・プライバシーポリシーなどのリンクと注意書き。
  協賛の一覧は、掲載場所に footer が入っていて、掲載期間内の協力者だけ。
*/
import { FOOTER_LINKS, SITE_NOTE } from './footerLinks.js';
import { getSponsors } from '../data/index.js';
import { getToday } from '../utils/date.js';
import { esc } from '../utils/format.js';
import { primaryLinkUrl, externalLinkAttrs } from '../utils/sponsor.js';

/** 協賛の1人ぶん：ロゴ（あれば）と名前。リンク先があれば新しいタブで開く */
function renderSponsorItem(s) {
  const logo = s.logo_url ? `<img class="footer-sponsors__logo" src="${esc(s.logo_url)}" alt="" />` : '';
  const inner = `${logo}<span class="footer-sponsors__name">${esc(s.name)}</span>`;
  const url = primaryLinkUrl(s);
  return url
    ? `<li><a class="footer-sponsors__item" href="${esc(url)}" ${externalLinkAttrs(s)}>${inner}</a></li>`
    : `<li><span class="footer-sponsors__item">${inner}</span></li>`;
}

export async function renderFooter() {
  const sponsors = await getSponsors(getToday(), 'footer');
  const sponsorBlock =
    sponsors.length === 0
      ? ''
      : `
      <section class="footer-sponsors" aria-labelledby="footer-sponsors-title">
        <h2 class="footer-sponsors__title" id="footer-sponsors-title">カワイクを応援しています（協賛）</h2>
        <ul class="footer-sponsors__list">${sponsors.map(renderSponsorItem).join('')}</ul>
      </section>`;
  const links = FOOTER_LINKS.map((l) => `<a href="${l.href}">${l.label}</a>`).join('');
  return `
    <footer class="site-footer">
      ${sponsorBlock}
      ${links}
      <p class="note">${SITE_NOTE}</p>
    </footer>
  `;
}
