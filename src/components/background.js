/*
  背景（四隅の絵と川）
  画面に固定した（position: fixed）1枚の「背景の層」を、最初に1回だけ body に入れる（main.js から mountBackground() を呼ぶ）。
  スクロールしても背景は動かず、本文（白い板）だけが動く。層は板の後ろに置き、押せない（pointer-events: none）。
  重なり順：いちばん下が川、その上に四隅の絵。
  素材は public/design/v4/ にある（説明は、その中の README.md）。

  四隅の絵と川は <img> ではなく、SVG の中身を HTML に直接書き込む。
  理由：SVG の中の部品（四隅は id が「〇〇-sway-1」「〇〇-float-1」のもの、川は3本の帯の path）を、CSS で個別に動かすため。
  （「?raw」を付けて読み込むと、ファイルの中身が文字としてそのまま入る。Vite の機能）
  大きさ・動きは main.css の「背景」の部分で決めている。色は tokens.css。
*/
import river from '../../public/design/v4/bg-river.svg?raw';
import cornerTl from '../../public/design/v4/bg-corner-tl.svg?raw';
import cornerTr from '../../public/design/v4/bg-corner-tr.svg?raw';
import cornerBl from '../../public/design/v4/bg-corner-bl.svg?raw';
import cornerBr from '../../public/design/v4/bg-corner-br.svg?raw';

/** 背景の層を body の先頭に入れる（最初に1回だけ呼ぶ） */
export function mountBackground() {
  const html = `
    <div class="bg-layer" aria-hidden="true">
      <div class="bg-river">${river}</div>
      <div class="bg-corner bg-corner--tl">${cornerTl}</div>
      <div class="bg-corner bg-corner--tr">${cornerTr}</div>
      <div class="bg-corner bg-corner--bl">${cornerBl}</div>
      <div class="bg-corner bg-corner--br">${cornerBr}</div>
    </div>
  `;
  document.body.insertAdjacentHTML('afterbegin', html);
}
