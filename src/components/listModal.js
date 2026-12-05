/*
  一覧モーダル：「インタビュー・PR」の見出し、または「すべて見る」で開く。
  ・インタビューとPRを、タブで切り替える（PRのカードには、必ず tag-pr.svg が付く）
  ・カードを押すと、詳細モーダル（detailModal.js）が、この一覧の上に重なって開く。詳細の左上の「戻る」で、この一覧に戻る
  ・Esc・×・後ろの暗い所を押す、で閉じる（HTML標準の <dialog>）。開いている間は、後ろの画面がスクロールしない
  ・タブは ← → キーでも切り替えられる
*/
import { getListCards } from './sideLists.js';
import { lockBody, unlockBody } from './detailModal.js';

let dialog = null;

const TABS = [
  { key: 'interviews', label: 'インタビュー' },
  { key: 'prs', label: 'PR' },
];

function renderPanel(key) {
  const cards = getListCards()[key] ?? [];
  return cards.length ? `<div class="list-modal__grid">${cards.join('')}</div>` : '<p class="list-modal__empty">まだありません。</p>';
}

function selectTab(key, { focus = false } = {}) {
  dialog.querySelectorAll('[role="tab"]').forEach((t) => {
    const on = t.dataset.tab === key;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    if (on && focus) t.focus();
  });
  const panel = dialog.querySelector('[role="tabpanel"]');
  panel.innerHTML = renderPanel(key);
  panel.setAttribute('aria-labelledby', `list-tab-${key}`);
  dialog.querySelector('.detail-modal__scroll').scrollTop = 0;
}

/** 一覧モーダルを開く。tab は最初に出すタブ（interviews / prs） */
export function openListModal(tab = 'interviews') {
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.className = 'detail-modal list-modal';
    dialog.setAttribute('aria-labelledby', 'list-modal-title');
    document.body.appendChild(dialog);
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', unlockBody);
    // タブの ← → で切り替え
    dialog.addEventListener('keydown', (e) => {
      if (!e.target.matches?.('[role="tab"]') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const i = TABS.findIndex((t) => t.key === e.target.dataset.tab);
      selectTab(TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length].key, { focus: true });
    });
    dialog.addEventListener('click', (e) => {
      const t = e.target.closest?.('[role="tab"]');
      if (t) selectTab(t.dataset.tab);
    });
  }
  dialog.innerHTML = `
    <button type="button" class="detail-modal__close" aria-label="閉じる"></button>
    <div class="detail-modal__scroll">
      <div class="detail-modal__inner">
        <h2 class="list-modal__title" id="list-modal-title">インタビュー・PR</h2>
        <div class="list-modal__tabs" role="tablist" aria-label="インタビューとPR">
          ${TABS.map((t) => `<button type="button" role="tab" class="list-modal__tab" id="list-tab-${t.key}" data-tab="${t.key}">${t.label}</button>`).join('')}
        </div>
        <div role="tabpanel"></div>
      </div>
    </div>
  `;
  dialog.querySelector('.detail-modal__close').addEventListener('click', () => dialog.close());
  selectTab(tab);
  lockBody();
  dialog.showModal();
}

/** 「見出し」と「すべて見る」（[data-open-list]）を押したら開く。最初の1回だけ登録する */
let delegated = false;
export function setupListModal() {
  if (delegated) return;
  delegated = true;
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-open-list]')) openListModal();
  });
}
