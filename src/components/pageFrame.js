/*
  固定ページ共通の枠（よくある質問・お問い合わせ・利用規約・プライバシーポリシー・ご利用上の注意）
  白い角丸の板に、太い青の枠。四隅に飾り（public/design/page/）を、角に少し重ねて置く。
  見出しは中央。飾りに文字が重ならないよう、見出しの左右と板の上下に、飾りの分の余白をとる。
  大きさ・動き・色は main.css の「固定ページ」の部分と tokens.css の変数で決めている。
*/
import { esc } from '../utils/format.js';

const CORNERS = ['tl', 'tr', 'bl', 'br'];

/** 枠で囲んだページの HTML を返す（title は見出し、bodyHtml は本文） */
export function renderPageFrame(title, bodyHtml) {
  const decos = CORNERS.map(
    (c) => `<img class="page-deco page-deco--${c}" src="/design/page/page-${c}.svg" alt="" aria-hidden="true" />`,
  ).join('');
  return `
    <article class="page-board">
      ${decos}
      <header class="page-board__head"><h1 class="page-board__title">${esc(title)}</h1></header>
      <div class="page-board__body prose">${bodyHtml}</div>
    </article>
  `;
}
