/*
  フォルダの形の枠（おたより・支援センター一覧・近日開催のイベントで共通）
  枠は、SVG の1本の線（path）で描く。カードの中に、カード全体を覆う SVG を置き（内容の後ろ、押せない）、
  ResizeObserver で「カードの大きさ」か「タブの幅」が変わるたびに、形を描き直す。
  タブの幅は、中の施設名の長さで決まる（普通の文字）。SVG はその幅を測って描く。

  形（線の太さ 4px の半分＝2px だけ内側に描く）：
    タブの左上から始め、タブの上の角（半径16px）→ タブの右辺を下る
    → タブの右下で、内側にへこんだ半径12pxのカーブでカードの上辺につなぐ
    → カードの右上の角（18px）→ 右辺 → 右下の角（18px）→ 下辺 → 左下の角（18px）
    → 左辺をまっすぐタブの左上まで上がる（カードの左上は丸めない）
  線の色・太さ・中の色・影は main.css の .folder__bg（tokens.css の変数）で決めている。
*/
const NS = 'http://www.w3.org/2000/svg';
const HALF = 2;        // 線の太さ（4px）の半分。この分だけ内側に描く
const TAB_R = 16;      // タブの上の角の半径
const CURVE_R = 12;    // タブの右下の、内側にへこんだカーブの半径
const CARD_R = 18;     // カードの角の半径

let observer = null;

/** 枠の path の d を作る（w, h：カード全体の幅・高さ、tabW, tabH：タブの幅・高さ） */
export function folderPath(w, h, tabW, tabH) {
  const left = HALF;
  const top = HALF;
  const right = w - HALF;
  const bottom = h - HALF;
  const cardTop = tabH + HALF;               // カードの上辺（タブの下）
  const tabRight = Math.min(tabW, w - CURVE_R - CARD_R) - HALF;   // タブの右辺（カードより長くならないように）
  return [
    `M${left},${top + TAB_R}`,
    `A${TAB_R},${TAB_R} 0 0 1 ${left + TAB_R},${top}`,            // タブの左上の角
    `H${tabRight - TAB_R}`,
    `A${TAB_R},${TAB_R} 0 0 1 ${tabRight},${top + TAB_R}`,         // タブの右上の角
    `V${cardTop - CURVE_R}`,                                       // タブの右辺を下る
    `A${CURVE_R},${CURVE_R} 0 0 0 ${tabRight + CURVE_R},${cardTop}`, // 内側にへこんだカーブ
    `H${right - CARD_R}`,
    `A${CARD_R},${CARD_R} 0 0 1 ${right},${cardTop + CARD_R}`,     // カードの右上の角
    `V${bottom - CARD_R}`,
    `A${CARD_R},${CARD_R} 0 0 1 ${right - CARD_R},${bottom}`,      // 右下の角
    `H${left + CARD_R}`,
    `A${CARD_R},${CARD_R} 0 0 1 ${left},${bottom - CARD_R}`,       // 左下の角
    `Z`,                                                           // 左辺をまっすぐ、タブの左上まで
  ].join('');
}

/** 1つのカードの SVG を、今の大きさに合わせて描き直す */
function draw(card) {
  const tab = card.querySelector('.folder__tab');
  const path = card.querySelector('.folder__bg path');
  if (!tab || !path) return;
  const w = card.offsetWidth;
  const h = card.offsetHeight;
  if (!w || !h) return;
  card.querySelector('.folder__bg svg').setAttribute('viewBox', `0 0 ${w} ${h}`);
  path.setAttribute('d', folderPath(w, h, tab.offsetWidth, tab.offsetHeight));
}

/** 画面の中の .folder すべてに、SVG の枠をつけて、大きさが変わるたびに描き直す（画面を描いたあとに毎回呼ぶ） */
export function setupFolders() {
  observer?.disconnect();
  const cards = [...document.querySelectorAll('.folder')];
  if (cards.length === 0) return;

  observer = new ResizeObserver((entries) => {
    entries.forEach((e) => draw(e.target.closest('.folder')));
  });
  cards.forEach((card) => {
    if (!card.querySelector('.folder__bg')) {
      const wrap = document.createElement('span');
      wrap.className = 'folder__bg';
      wrap.setAttribute('aria-hidden', 'true');
      const svg = document.createElementNS(NS, 'svg');
      svg.appendChild(document.createElementNS(NS, 'path'));
      wrap.appendChild(svg);
      card.prepend(wrap);                  // 内容の後ろ
    }
    draw(card);
    observer.observe(card);                // カードの大きさが変わったとき
    observer.observe(card.querySelector('.folder__tab')); // タブの幅が変わったとき
  });
}
