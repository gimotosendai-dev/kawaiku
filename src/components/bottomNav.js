/*
  画面下のナビ（ホーム／さがす／メニュー）
  「さがす」はステップ5で作るので、今は押せない「準備中」の表示。
  「メニュー」を押すと、左からメニューが開く（パソコンでは下部ナビ自体を隠す）（menu.js）。
  @param current 今いる画面（'home' など）。その項目を強調する
*/
export function renderBottomNav(current = 'home') {
  return `
    <nav class="bottom-nav" aria-label="メインメニュー">
      <a class="bottom-nav__item ${current === 'home' ? 'is-current' : ''}" href="#/">
        <span class="bottom-nav__icon" aria-hidden="true">🏠</span>ホーム
      </a>
      <span class="bottom-nav__item is-disabled" aria-disabled="true">
        <span class="bottom-nav__icon" aria-hidden="true">🔍</span>さがす（準備中）
      </span>
      <button type="button" class="bottom-nav__item bottom-nav__menu" data-menu-open>
        <span class="bottom-nav__icon" aria-hidden="true">☰</span>メニュー
      </button>
    </nav>
  `;
}
