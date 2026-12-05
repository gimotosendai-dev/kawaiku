/*
  固定ページ共通の枠（よくある質問・お問い合わせ・利用規約・プライバシーポリシー・ご利用上の注意）
  白い角丸の板に、薄い水色の枠。四隅の飾りは使わない（3分割デザイン）。見出しは中央。
  大きさ・動き・色は main.css の「固定ページ」の部分と tokens.css の変数で決めている。
*/
import { esc } from '../utils/format.js';

/** 枠で囲んだページの HTML を返す（title は見出し、bodyHtml は本文） */
export function renderPageFrame(title, bodyHtml) {
  return `
    <article class="page-board">
      <header class="page-board__head"><h1 class="page-board__title">${esc(title)}</h1></header>
      <div class="page-board__body prose">${bodyHtml}</div>
    </article>
  `;
}
