/*
  メニュー（6つのタイル＋横長ボタン）
  - パソコン（幅1024px以上）：画面の左側に固定して、いつも表示する
  - スマホ：左上のハンバーガーボタン、または下部ナビの「メニュー」で左からスライドして開く
  画面が切り替わっても消えないよう、main.js から最初に1回だけ mountMenu() を呼んで body に入れる。
*/

// メニューの項目。color は tokens.css の --section-◯◯ の「◯◯」部分
// label の「|」は、改行してよい位置（言葉の途中では折り返さない）
// target は、トップ画面のどのセクション（id）まで移動するか
const MENU_ITEMS = [
  { label: '今日の|イベント', color: 'today', icon: 'menu_event.svg', target: 'sec-today' },
  { label: 'イベントを|さがす', color: 'search', icon: 'menu_search.svg', target: 'sec-upcoming' },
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

/** メニュー全体のHTML */
function renderMenu() {
  return `
    <button type="button" class="menu-toggle" id="menu-toggle" aria-label="メニューを開く"
            aria-controls="site-menu" aria-expanded="false">☰</button>
    <div class="menu-overlay" id="menu-overlay" hidden></div>
    <aside class="menu" id="site-menu" aria-label="メニュー">
      <div class="menu__head">
        <span class="menu__title">メニュー</span>
        <button type="button" class="menu__close" id="menu-close" aria-label="メニューを閉じる">✕</button>
      </div>
      <ul class="menu__grid">${MENU_ITEMS.map(renderTile).join('')}</ul>
      <!-- よくある質問・お問い合わせの画面はまだないので「準備中」 -->
      <div class="menu-wide is-disabled" aria-disabled="true">
        <span class="menu-wide__text">${renderLabel('よくある質問・|お問い合わせ')}</span>
        <span class="menu-tile__badge">準備中</span>
      </div>
    </aside>
  `;
}

function openMenu() {
  document.getElementById('site-menu').classList.add('is-open');
  document.getElementById('menu-overlay').hidden = false;
  document.getElementById('menu-toggle').setAttribute('aria-expanded', 'true');
  document.body.classList.add('is-menu-open'); // 後ろの画面がスクロールしないようにする
  document.getElementById('menu-close').focus();
}

function closeMenu() {
  document.getElementById('site-menu').classList.remove('is-open');
  document.getElementById('menu-overlay').hidden = true;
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

/** メニューを body に入れて、ボタンの動きをつける（最初に1回だけ呼ぶ） */
export function mountMenu() {
  document.body.insertAdjacentHTML('beforeend', renderMenu());

  document.getElementById('menu-toggle').addEventListener('click', openMenu);
  document.getElementById('menu-close').addEventListener('click', closeMenu);
  document.getElementById('menu-overlay').addEventListener('click', closeMenu); // 外側をタップで閉じる
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });

  // 下部ナビの「メニュー」ボタン（画面ごとに描き直されるので、document 全体で受け取る）
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-menu-open]')) openMenu();
  });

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
