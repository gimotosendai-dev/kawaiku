/*
  トップ画面（#/）
  上から：①ヒーロー ③今日のイベント ④おすすめスポット ⑤近日開催のイベント ⑥お知らせ ⑦おたより
         ⑧支援センター一覧 ⑨応援してくれている協力者 ⑩ご利用にあたって
  色が変わるセクションの間には、②上下にゆらぐ波（components/wave.js）を置く。
  画面の幅いっぱいにセクションの背景を敷くので、中身は .sec__inner（最大480px）に入れる。
*/
import { getEvents, getFacilities, getNotices, getClosures, getNewsletters, getSponsors, getExternalServices } from '../data/index.js';
import { getToday, isDemoDate, addDays, formatDate, formatMonth, formatMonthDay, sortEvents } from '../utils/date.js';
import { esc, telHref } from '../utils/format.js';
import { formatOpenDays } from '../utils/date.js';
import { safeUrl, externalLinkAttrs } from '../utils/sponsor.js';
import { renderTodayCard, renderSpotCard, renderWideCard, renderFolderTab } from '../components/cards.js';
import { setupMotion } from '../components/motion.js';
import { setupFolders } from '../components/folder.js';
import { renderSectionHead } from '../components/sectionHead.js';
import { renderWave } from '../components/wave.js';
import { renderSideLists } from '../components/sideLists.js';
import { addDetails, sponsorDetail } from '../components/detailModal.js';

// ===== 表示の決まり（数字を変えれば表示が変わる） =====
const UPCOMING_DAYS = 7;   // 「近日」とする日数（明日から何日先まで）
const UPCOMING_LIMIT = 6;  // 近日開催を、トップに何件まで出すか
const NOTICE_LIMIT = 5;    // お知らせを何件まで出すか
const CLOSURE_DAYS = 7;    // 臨時休所の帯を、何日先の分まで出すか（今日を含む）

// セクションの背景色（波の色もここから決まる）。色は tokens.css の変数
const BG_PAGE = 'var(--kw-beige)';
const BG_HERO = 'var(--kw-beige)';   // 上部バーの波の下に色の帯が出ないよう、ヒーローの地はページと同じ色
const BG_UPCOMING = 'var(--kw-sky)';
const BG_SUPPORTERS = 'var(--kw-blue)';
const BG_USING = 'var(--kw-navy)';

/** セクション1つ。bg は背景色（CSS の値）、id はメニューからの移動先 */
function sec(id, bg, inner, extraClass = '') {
  const grid = bg === BG_PAGE ? ' sec--grid' : '';   // ベージュの背景のセクションには、スマホで方眼を敷く
  return `<section class="sec ${extraClass}${grid}" id="${id}" style="--sec-bg:${bg}"><div class="sec__inner">${inner}</div></section>`;
}

export async function renderTop() {
  const today = getToday();
  const [events, facilities, notices, closures, newsletters, prSponsors, supporters, services] = await Promise.all([
    getEvents(),
    getFacilities(),
    getNotices(),
    getClosures(),
    getNewsletters(),
    getSponsors(today, 'pr_area'),
    getSponsors(today, 'footer'),
    getExternalServices(),
  ]);
  addDetails(prSponsors.map(sponsorDetail)); // おすすめスポットのカードを押したときの詳細
  const interviews = await renderSideLists({ interviewsOnly: true });
  const facilityMap = Object.fromEntries(facilities.map((f) => [f.id, f]));

  return `
    ${renderTopNotice(closures, facilityMap, today)}
    ${renderHero()}
    ${renderToday(events, facilityMap, today)}
    ${renderDivider('deco-squiggle-4')}
    ${renderSpots(prSponsors, interviews)}
    ${renderWave(BG_PAGE, BG_UPCOMING)}
    ${renderUpcoming(events, facilityMap, today)}
    ${renderWave(BG_UPCOMING, BG_PAGE)}
    ${renderNotices(notices, facilityMap, today)}
    ${renderDivider()}
    ${renderDivider()}
    ${renderNewsletters(newsletters, facilityMap, today)}
    ${renderDivider()}
    ${renderCenters(facilities)}
    ${renderWave(BG_PAGE, BG_SUPPORTERS)}
    ${renderSupporters(supporters)}
    ${renderRelated(services)}
    ${renderUsing()}
  `;
}

/** 画面を描いたあとに動かす処理 */
export function setupTop() {
  document.querySelectorAll('[data-slider]').forEach(setupSlider);
  setupMotion();
  setupFolders();
  document.querySelectorAll('[data-scroll-to]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById(link.dataset.scrollTo)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

/** 横スライドの「前へ」「次へ」ボタンと、今何枚目かの点の動き */
function setupSlider(slider) {
  const track = slider.querySelector('.slider__track');
  const prev = slider.querySelector('[data-slider-prev]');
  const next = slider.querySelector('[data-slider-next]');
  const dots = [...slider.querySelectorAll('.slider__dots li')];
  if (!track || !prev || !next) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const step = () => {
    const card = track.firstElementChild;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return (card?.getBoundingClientRect().width ?? track.clientWidth) + gap;
  };
  const move = (dir) => track.scrollBy({ left: dir * step(), behavior: reduce.matches ? 'auto' : 'smooth' });
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  const update = () => {
    const max = track.scrollWidth - track.clientWidth;
    slider.classList.toggle('is-static', max <= 1);           // 全部が見えているときは、矢印と点を隠す
    prev.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= max - 1;
    // 今何枚目か（いちばん右まで来たら、最後の1枚）
    const now = track.scrollLeft >= max - 1 ? dots.length - 1 : Math.round(track.scrollLeft / step());
    dots.forEach((d, i) => d.classList.toggle('is-on', i === now));
  };
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

/** 横スライドの枠。cards はカードのHTMLの配列。矢印と点は、カードの下に中央でそろえて並べる（← 点 →）。自動では動かない */
function renderSlider(cards, label) {
  return `
    <div class="slider" data-slider>
      <div class="slider__track" tabindex="0" role="region" aria-label="${esc(label)}（横にスライドできます）">${cards.join('')}</div>
      <div class="slider__nav">
        <button type="button" class="slider__btn slider__btn--prev" data-slider-prev aria-label="前へ"></button>
        <ol class="slider__dots" aria-hidden="true">${cards.map(() => '<li></li>').join('')}</ol>
        <button type="button" class="slider__btn slider__btn--next" data-slider-next aria-label="次へ"></button>
      </div>
    </div>`;
}

// 臨時休所の帯と、確認用の日付（ヒーローの上）
function renderTopNotice(closures, facilityMap, today) {
  const demo = isDemoDate()
    ? `<p class="demo-date">確認用：${esc(formatDate(today))}を「今日」として表示中</p>`
    : '';
  const until = addDays(today, CLOSURE_DAYS - 1);
  const items = closures.filter((c) => c.date >= today && c.date <= until).sort((a, b) => (a.date < b.date ? -1 : 1));
  const band = items.length
    ? `<section class="closure-band" aria-label="臨時休所のお知らせ">
         <p class="closure-band__title"><img src="/design/v5/icon-alert.svg" alt="" width="20" height="20" />臨時休所</p>
         <ul>${items
           .map((c) => {
             const name = facilityMap[c.facility_id]?.name ?? '';
             const text = c.reason ? `${name}：${c.reason}` : `${name}はお休みです`;
             return `<li><strong>${esc(formatDate(c.date))}</strong> ${esc(text)}</li>`;
           })
           .join('')}</ul>
       </section>`
    : '';
  if (!demo && !band) return '';
  // 余白なしで、上部バーとヒーローの間にぴったりはさむ。お知らせがあるときは薄い青緑の地（黄色はPR専用なので使わない）
  return `<div class="top-notice${band ? ' top-notice--alert' : ''}">${demo}${band}</div>`;
}

// ① ヒーロー：写真（仮。あとで差し替える）に、縦書きのコピー（SVG）を重ねる。周りの飾りはモックと同じ位置
// 同じ文章を、読み上げ用に見えない形（sr-only）の h1 でも持っておく（コピーのSVGは飾り扱い）
const HERO_DECO = (name, cls, motion = 'deco') => `<img class="hero__deco hero__deco--${cls} motion-${motion}" src="/design/v5/${name}.svg" alt="" aria-hidden="true" />`;
function renderHero() {
  return `
    <section class="hero" style="--sec-bg:${BG_HERO}">
      <h1 class="sr-only">このまちで子どもと過ごす毎日を。きょう、どこ行く？</h1>
      <div class="hero__stage">
        <div class="hero__frame">
          <img class="hero__photo" src="/design/v5/hero-photo.jpg" alt="" width="967" height="1245" />
          <img class="hero__copy" src="/design/v5/hero-copy-vertical.svg" alt="" aria-hidden="true" />
        </div>
        ${HERO_DECO('deco-squiggle-1', 'sq-tl')}
        ${HERO_DECO('chara-round', 'round', 'chara')}
        ${HERO_DECO('deco-squiggle-2', 'sq-tr')}
        ${HERO_DECO('chara-blob', 'blob', 'chara')}
        ${HERO_DECO('chara-tri', 'tri', 'chara')}
        ${HERO_DECO('deco-squiggle-3', 'sq-bl')}
      </div>
    </section>`;
}

/** セクションの間の点線（左右どちらかに、波線の飾りを付けられる） */
function renderDivider(deco = null) {
  return `<div class="sec-divider" aria-hidden="true">${deco ? `<img class="motion-deco" src="/design/v5/${deco}.svg" alt="" />` : ''}</div>`;
}

// ③ 今日のイベント
function renderToday(events, facilityMap, today) {
  const list = sortEvents(events.filter((e) => e.date === today));
  const body = list.length
    ? renderSlider(list.map((e) => renderTodayCard(e, facilityMap[e.facility_id])), '今日のイベント')
    : `<p class="empty">今日はイベントがありません。<a href="#/" data-scroll-to="sec-upcoming">近日開催のイベントを見る →</a></p>`;
  return sec(
    'sec-today',
    BG_PAGE,
    `${renderSectionHead({ heading: 'today', alt: "今日のイベント TODAY'S EVENT", chara: 'nanikaaru' })}
     ${body}`,
  );
}

// ④ おすすめスポット（PR枠）。1279px以下では、その下にインタビューも出す（1280px以上は左のカラム）
function renderSpots(sponsors, interviews) {
  if (!sponsors.length && !interviews) return '';
  const spots = sponsors.length
    ? renderSlider(sponsors.map(renderSpotCard), 'おすすめスポット')
    : '';
  return sec(
    'sec-recommended',
    BG_PAGE,
    `${renderSectionHead({ heading: 'recommended', alt: 'おすすめスポット RECOMMENDED SPOTS', chara: 'houhou' })}
     ${spots}
     ${interviews ? `<div class="only-below-xl sec__sub">${interviews}</div>` : ''}`,
  );
}

// ⑤ 近日開催のイベント（背景は水色）
function renderUpcoming(events, facilityMap, today) {
  const from = addDays(today, 1);
  const until = addDays(today, UPCOMING_DAYS);
  const all = sortEvents(events.filter((e) => e.date >= from && e.date <= until));
  const body = all.length
    ? `<div class="wide-list">${all
        .slice(0, UPCOMING_LIMIT)
        .map((e) => renderWideCard(e, facilityMap[e.facility_id]))
        .join('')}</div>
       <a class="more-button more-button--outside" href="#/events">すべて見る</a>`
    : '<p class="empty">近日開催のイベントはありません。</p>';
  return sec(
    'sec-upcoming',
    BG_UPCOMING,
    `${renderSectionHead({ heading: 'upcoming', alt: '近日開催のイベント UPCOMING EVENTS', chara: 'waa', small: true })}${body}`,
  );
}

// ⑥ 支援センターからのお知らせ：白いカードの中に、施設名のラベル・1行のお知らせ・▶。項目の間は点線
function renderNotices(notices, facilityMap, today) {
  const list = notices
    .filter((n) => n.published_on <= today && (!n.expires_on || n.expires_on >= today))
    .sort((a, b) => (a.published_on < b.published_on ? 1 : -1))
    .slice(0, NOTICE_LIMIT);
  if (list.length === 0) return '';
  const items = list
    .map(
      (n) => `
      <li>
        <a class="notice-row" href="#/notice/${encodeURIComponent(n.id)}">
          <span class="notice-row__label">${esc(facilityMap[n.facility_id]?.name ?? '')}</span>
          <span class="notice-row__title">${esc(n.title)}</span>
          <span class="go-circle" aria-hidden="true"></span>
        </a>
      </li>`,
    )
    .join('');
  return sec(
    'sec-notices',
    BG_PAGE,
    `${renderSectionHead({ heading: 'notice', alt: '支援センターからのお知らせ NOTICE', chara: 'check', side: 'left' })}
     <ul class="notice-card">${items}</ul>`,
  );
}

// ⑦ おたより：2列のカード。上に施設名、最新号と前の号のサムネイル、号と公開日。新しい号には NEW
function renderNewsletters(newsletters, facilityMap, today) {
  const thisMonth = today.slice(0, 7);
  const byFacility = {};
  for (const n of [...newsletters].sort((x, y) => (x.month < y.month ? 1 : -1))) {
    if (n.month > thisMonth) continue; // 来月以降の号はまだ出さない
    (byFacility[n.facility_id] ??= []).push(n);
  }
  const cards = Object.keys(facilityMap)
    .filter((id) => byFacility[id])
    .map((id) => {
      const issues = byFacility[id].slice(0, 2); // 最新号と前の号
      const thumbs = issues
        .map(
          (n, i) => `
          <a class="issue" href="#/newsletter/${encodeURIComponent(n.id)}">
            <span class="issue__frame">
              <span class="issue__thumb">
                ${n.thumbnail_url ? `<img src="${esc(n.thumbnail_url)}" alt="" loading="lazy" />` : `<span class="issue__month" aria-hidden="true">${esc(formatMonth(n.month))}</span>`}
              </span>
              ${i === 0 ? '<img class="new-tag" src="/design/v5/tag-new.svg" alt="NEW" />' : ''}
            </span>
            <span class="issue__name">${esc(formatMonth(n.month))}号</span>
            ${n.published_on ? `<span class="issue__date">${esc(formatMonthDay(n.published_on))}公開</span>` : ''}
          </a>`,
        )
        .join('');
      return `
        <li class="folder letter-card">
          ${renderFolderTab(facilityMap[id].name)}
          <div class="folder__body"><div class="letter-card__issues">${thumbs}</div></div>
        </li>`;
    })
    .join('');
  if (!cards) return '';
  return sec(
    'sec-newsletters',
    BG_PAGE,
    `${renderSectionHead({ heading: 'newsletter', alt: 'おたより NEWSLETTER', chara: 'raigetsuwa', edge: true })}
     <ul class="two-col">${cards}</ul>`,
  );
}

const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const DAY_LABELS = ['月', '火', '水', '木', '金', '土', '日'];

// ⑧ 支援センター一覧：2列のカード。施設名・外観写真（仮）・住所・開所曜日・開所時間・ボタン
function renderCenters(facilities) {
  const cards = facilities
    .map((f) => {
      const days = DAY_KEYS.map((k, i) => {
        const open = (f.open_days ?? []).includes(k);
        // 読み上げ用に、各曜日に aria-label を付ける（例：「土曜 休み」「月曜 開所」）
        return `<li class="days__day${open ? '' : ' is-closed'}" aria-label="${DAY_LABELS[i]}曜 ${open ? '開所' : '休み'}">${DAY_LABELS[i]}</li>`;
      }).join('');
      const url = safeUrl(f.reservation_url);
      const reserve =
        url && f.reservation_type?.startsWith('external')
          ? `<a class="cta cta--sub" href="${esc(url)}" target="_blank" rel="noopener noreferrer">予約ページへ</a>`
          : '';
      return `
        <li class="folder center-card">
          ${renderFolderTab(f.name, `<a href="#/facility/${encodeURIComponent(f.id)}">${esc(f.name)}</a>`)}
          <div class="folder__body">
          <div class="center-card__photo" aria-hidden="true"><span class="center-card__photo-label">外観写真</span></div>
          <dl class="center-info">
            <div><dt>住所</dt><dd>${esc(f.address)}</dd></div>
            <div><dt>開所曜日</dt><dd><ul class="days" aria-label="開所曜日（${esc(formatOpenDays(f.open_days))}）">${days}</ul></dd></div>
            <div><dt>開所時間</dt><dd class="center-card__hours">${esc(f.open_time)}〜${esc(f.close_time)}</dd></div>
          </dl>
          <a class="cta" href="${esc(telHref(f.phone))}">でんわしてみる</a>
          ${reserve}
          </div>
        </li>`;
    })
    .join('');
  return sec(
    'sec-facilities',
    BG_PAGE,
    `${renderSectionHead({ heading: 'centers', alt: '支援センター一覧 PARENTING SUPPORT CENTERS', chara: 'ittemitai', side: 'left' })}
     <ul class="one-col">${cards}</ul>`,
  );
}

const ICON_BUTTON = (href, attrs, label, icon) =>
  `<a class="icon-btn" href="${esc(href)}" ${attrs} aria-label="${esc(label)}"><img src="${icon}" alt="" width="24" height="24" /></a>`;

// ⑨ カワイクを応援しています：白い板の中に、協力者を4列（スマホは2列）で並べる
function renderSupporters(sponsors) {
  const items = sponsors
    .map((s) => {
      const links = [];
      const insta = safeUrl(s.links?.instagram);
      if (insta) links.push(ICON_BUTTON(insta, externalLinkAttrs(s), `${s.name}のInstagram（外部サイトが開きます）`, '/icons/sns/instagram.svg'));
      if (s.phone) links.push(ICON_BUTTON(telHref(s.phone), '', `${s.name}に電話する`, '/design/v5/icon-phone.svg'));
      // ウェブサイトのURLは、データ（links.website）には残しておくが、今は表示しない（将来使うかもしれないため）
      return `
        <li class="supporter">
          <span class="supporter__img"><img src="${esc(s.main_image_url || s.logo_url)}" alt="${esc(s.name)}" loading="lazy" /></span>
          ${links.length ? `<div class="supporter__links">${links.join('')}</div>` : ''}
        </li>`;
    })
    .join('');
  if (!items) return '';
  return sec(
    'sec-supporters',
    BG_SUPPORTERS,
    `${renderSectionHead({ heading: 'supporters', alt: "カワイクを応援しています KAWAIQU'S SUPPORTERS" })}
     <div class="supporters-board"><ul class="supporters">${items}</ul></div>`,
    'sec--dark',
  );
}

// 関連サービス（保育ナビなど）：「ご利用にあたって」の上。url が空のサービスは、data/index.js で除かれる
function renderRelated(services) {
  if (!services.length) return renderWave(BG_SUPPORTERS, BG_USING);
  const cards = services
    .map((s) => {
      const label = `${s.name}（外部サイト・新しいタブで開きます）`;
      return `
        <li class="folder related-card">
          ${renderFolderTab('外部サービス')}
          <div class="folder__body">
            <div class="related-card__head">
              <img class="related-card__icon" src="/design/v5/${esc(s.icon ?? 'icon-menu-item.svg')}" alt="" width="40" height="40" />
              <h3 class="related-card__name">${esc(s.name)}</h3>
            </div>
            <p class="related-card__desc">${esc(s.description)}</p>
            <a class="cta cta--external" href="${esc(s.url)}" target="_blank" rel="noopener"
               aria-label="${esc(label)}" data-track="external-${esc(s.id)}">${esc(s.name)}をひらく <span aria-hidden="true">↗</span></a>
          </div>
        </li>`;
    })
    .join('');
  return `${renderWave(BG_SUPPORTERS, BG_PAGE)}${sec(
    'sec-related',
    BG_PAGE,
    `<h2 class="related-title">関連サービス</h2>
     <ul class="one-col">${cards}</ul>
     <p class="related-note">外部サイトに移動します。保育ナビの内容は、保育ナビの運営ページをご確認ください。</p>`,
  )}${renderWave(BG_PAGE, BG_USING)}`;
}

// ⑩ カワイクのご利用にあたって：背景は #2C5B75。規約などのボタン（白い枠線・アイコン付き）
const USING_LINKS = [
  { label: '利用規約', href: '#/terms', icon: 'icon-book' },
  { label: 'プライバシーポリシー', href: '#/privacy', icon: 'icon-support' },
  { label: 'よくある質問', href: '#/faq', icon: 'icon-chat' },
  { label: 'お問い合わせ', href: '#/contact', icon: 'icon-mailbox' },
  { label: 'ご利用上の注意', href: '#/notes', icon: 'icon-alert' },
];
function renderUsing() {
  const links = USING_LINKS.map(
    (l) => `
    <li><a class="using-btn" href="${l.href}">
      <span class="using-btn__icon" aria-hidden="true"><span class="using-btn__glyph" style="--icon: url(/design/v5/${l.icon}.svg)"></span></span>
      <span class="using-btn__label">${esc(l.label)}</span>
    </a></li>`,
  ).join('');
  return sec(
    'sec-using',
    BG_USING,
    `${renderSectionHead({ heading: 'usage', alt: 'カワイクのご利用にあたって USING KAWAIQU' })}
     <ul class="using-list">${links}</ul>
     <img class="using-note" src="/design/v5/text-footer-note.svg" alt="最新の情報については、それぞれの支援センターに確認してください。" />
     <img class="using-chara" src="/design/v5/chara-tri-sleep.svg" alt="" aria-hidden="true" />`,
    'sec--dark',
  );
}
