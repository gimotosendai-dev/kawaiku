/*
  メニュー（6つのタイル＋横長ボタン）
  - パソコン（幅1024px以上）：画面の左側に固定して、いつも表示する（上部バーは出さない）
  - スマホ：上部に固定したバー（左にロゴ、右に「≡ MENU」ボタン）。MENUを押すと、画面全体を覆う
    モーダルが右からスライドして開く（上に「メニュー」と「×」、タイル、リンク、注意書き、「閉じる」ボタン）
    バーは、下にスクロールすると隠れ、上に戻すと出る（動きを減らす設定のときは常に表示）
  画面が切り替わっても消えないよう、main.js から最初に1回だけ mountMenu() を呼んで body に入れる。
*/

import { FOOTER_LINKS, SITE_NOTE } from './footerLinks.js';

// メニューの項目。color は tokens.css の --section-◯◯ の「◯◯」部分
// label の「|」は、改行してよい位置（言葉の途中では折り返さない）
// target は、トップ画面のどのセクション（id）まで移動するか（別のページへ行くタイルは、代わりに href を書く）
const MENU_ITEMS = [
  { label: '今日の|イベント', color: 'today', icon: 'menu_event.svg', target: 'sec-today' },
  { label: 'イベントを|さがす', color: 'search', icon: 'menu_search.svg', href: '#/events' }, // 「さがす」ページへ移動
  { label: '支援センター|一覧', color: 'centers', icon: 'menu_center.svg', target: 'sec-facilities' },
  { label: 'おたより', color: 'letter', icon: 'menu_otayori.svg', target: 'sec-newsletters' },
  { label: 'お知らせ', color: 'notice', icon: 'menu_osirase.svg', target: 'sec-notices' },
  // センター紹介はまだ画面がないので「準備中」（target なし＝押せない）
  { label: 'センター紹介', color: 'intro', icon: 'menu_introduce.svg', target: null },
];

// 移動先のセクションが、画面を描き終わるまで覚えておく（別の画面からメニューを押したとき用）
let pendingTarget = null;

/** 「|」で区切った言葉を、途中で折り返さない1かたまりにする */
function renderLabel(label) {
  return label
    .split('|')
    .map((part) => `<span class="nowrap">${part}</span>`)
    .join('');
}

function renderTile(item) {
  const inner = `
    <img class="menu-tile__icon" src="/icons/${item.icon}" alt="" width="40" height="40" />
    <span class="menu-tile__label">${renderLabel(item.label)}</span>
  `;
  // href があれば、別のページへ移動するタイル（押すとメニューを閉じる）
  if (item.href) {
    return `
    <li>
      <a class="menu-tile menu-tile--${item.color}" href="${item.href}" data-menu-link>${inner}</a>
    </li>`;
  }
  if (!item.target) {
    return `
      <li>
        <div class="menu-tile menu-tile--${item.color} is-disabled" aria-disabled="true">
          ${inner}<span class="menu-tile__badge">準備中</span>
        </div>
      </li>`;
  }
  return `
    <li>
      <a class="menu-tile menu-tile--${item.color}" href="#/" data-menu-target="${item.target}">${inner}</a>
    </li>`;
}

/**
 * フッターと同じ項目のリスト。1行ずつ。
 * 中身がある項目：右に「＞」で、押せる。
 * 中身がない項目：「準備中」の小さなタグだけ（「＞」は出さない）。押せない見た目にする
 */
function renderLinks() {
  const rows = FOOTER_LINKS.map((l) =>
    l.ready
      ? `<li><a class="menu-link" href="${l.href}">
           <span class="menu-link__label">${l.label}</span>
           <span class="chevron" aria-hidden="true">＞</span>
         </a></li>`
      : `<li><div class="menu-link is-disabled" aria-disabled="true">
           <span class="menu-link__label">${l.label}</span>
           <span class="menu-link__badge">準備中</span>
         </div></li>`,
  );
  return `<ul class="menu__links">${rows.join('')}</ul>`;
}

/** メニュー全体のHTML */
function renderMenu() {
  return `
    <header class="top-bar" id="top-bar">
      <a class="top-bar__logo" href="#/"><img src="/design/logo-kawaiku-on-blue.svg" alt="カワイク" width="118" height="40" /></a>
      <button type="button" class="menu-toggle" id="menu-toggle"
              aria-controls="site-menu" aria-expanded="false"><span aria-hidden="true">≡</span> MENU</button>
    </header>
    <aside class="menu" id="site-menu" aria-label="メニュー">
      <div class="menu__head">
        <span class="menu__title">メニュー</span>
        <button type="button" class="menu__close" id="menu-close" aria-label="メニューを閉じる">×</button>
      </div>
      <ul class="menu__grid">${MENU_ITEMS.map(renderTile).join('')}</ul>
      ${renderLinks()}
      <p class="note menu__note">${SITE_NOTE}</p>
      <button type="button" class="menu__close-bottom" id="menu-close-bottom">閉じる</button>
    </aside>
  `;
}

function openMenu() {
  document.getElementById('site-menu').classList.add('is-open');
  document.getElementById('menu-toggle').setAttribute('aria-expanded', 'true');
  document.body.classList.add('is-menu-open'); // 後ろの画面がスクロールしないようにする
  document.getElementById('menu-close').focus();
}

function closeMenu() {
  document.getElementById('site-menu').classList.remove('is-open');
  document.getElementById('menu-toggle').setAttribute('aria-expanded', 'false');
  document.body.classList.remove('is-menu-open');
}

/** 指定のセクションまでスクロールする（なければ何もしない） */
function scrollToTarget(id) {
  const target = document.getElementById(id);
  target?.querySelector('details')?.setAttribute('open', ''); // 閉じているセクションなら開く
  target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * 画面を描き終わったあとに main.js から呼ばれる。
 * メニューで選んだセクションがあれば、そこまでスクロールする。
 */
export function scrollToPendingTarget() {
  if (!pendingTarget) return;
  scrollToTarget(pendingTarget);
  pendingTarget = null;
}

/**
 * 上部バーの出し入れ：下にスクロールすると隠し、上に戻すと出す。
 * 「動きを減らす」設定（prefers-reduced-motion）のときは、常に表示する。
 */
function setupTopBarHiding() {
  const bar = document.getElementById('top-bar');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastY = window.scrollY;

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      const goingDown = y > lastY;
      // 一番上の近くや、動きを減らす設定のときは隠さない。少しの揺れ（4px未満）も無視する
      if (reduce.matches || y < bar.offsetHeight) {
        bar.classList.remove('is-hidden');
      } else if (Math.abs(y - lastY) >= 4) {
        bar.classList.toggle('is-hidden', goingDown);
      }
      lastY = y;
    },
    { passive: true },
  );
}

/** メニューを body に入れて、ボタンの動きをつける（最初に1回だけ呼ぶ） */
export function mountMenu() {
  document.body.insertAdjacentHTML('beforeend', renderMenu());

  document.getElementById('menu-toggle').addEventListener('click', openMenu);
  document.getElementById('menu-close').addEventListener('click', closeMenu);
  document.getElementById('menu-close-bottom').addEventListener('click', closeMenu); // 下の「閉じる」
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });

  setupTopBarHiding();

  // 別のページへ移動するタイル：メニューを閉じるだけ（移動はリンクが行う）
  document.querySelectorAll('[data-menu-link]').forEach((tile) => tile.addEventListener('click', closeMenu));

  // タイルを押したとき：メニューを閉じて、トップの該当セクションへ移動する
  document.querySelectorAll('[data-menu-target]').forEach((tile) => {
    tile.addEventListener('click', (e) => {
      const id = tile.dataset.menuTarget;
      closeMenu();
      const onTop = (location.hash || '#/') === '#/';
      if (onTop) {
        e.preventDefault(); // すでにトップなら、移動せずスクロールだけ
        scrollToTarget(id);
      } else {
        pendingTarget = id; // 別の画面なら、トップを描いたあとでスクロールする
      }
    });
  });
}
