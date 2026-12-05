/*
  ベージュの背景のセクション（おたより・支援センター一覧）に、飾りを散らす
  ・セクションごとに専用の背景レイヤー（.sec-bg：absolute・カードより下・押せない・aria-hidden）を作り、その中に置く
  ・置く場所は「カードの行と行のすき間の真ん中」と「見出しの左」。カードより後ろ（下）の層なので、すき間からのぞくように見える（カードの間隔は変えない）
  ・すき間の位置は、画面を描いたあとにカードの位置を測って決める（カードの高さが変わっても、すき間の真ん中に来る）
  ・どのすき間に・どの素材を・どの向きで置くかは、下の SPECS に固定値で書く（ランダムではない）
  ・外側の span が位置と向き（固定）、内側の img が ±6度のゆらゆら（.motion-deco。setupMotion が速さと始まりをずらす）
*/
const BASE = '/design/v5/';

/*
  gaps[k]：k番目のすき間（0 = 1行目と2行目の間）に置く飾りの一覧
  kind：'s' = くねくね線（deco-squiggle-n）／'c' = キャラ（chara-◯）
  x：セクションの幅に対する横位置（%、中心）、size：幅（px）、rot：向き（度）、op：不透明度
  くねくね線とキャラは、交互に並べる
*/
const SPECS = {
  'sec-newsletters': {
    list: '.two-col',
    head: { x: 17, kind: 's', name: 'deco-squiggle-3', size: 36, rot: -12, op: 0.7 }, // 見出しの左
    gaps: [
      [
        { x: 15, kind: 'c', name: 'chara-tri', size: 36, rot: -10, op: 0.75 },
        { x: 82, kind: 's', name: 'deco-squiggle-1', size: 38, rot: 12, op: 0.7 },
      ],
      [
        { x: 20, kind: 's', name: 'deco-squiggle-2', size: 34, rot: 8, op: 0.65 },
        { x: 80, kind: 'c', name: 'chara-round', size: 38, rot: 14, op: 0.75 },
      ],
      [
        { x: 14, kind: 'c', name: 'chara-blob', size: 40, rot: 6, op: 0.7 },
        { x: 84, kind: 's', name: 'deco-squiggle-4', size: 34, rot: -14, op: 0.7 },
      ],
    ],
  },
  'sec-facilities': {
    list: '.one-col',
    // カード2枚ごとに、2個・1個（くねくね線とキャラを交互に）
    gaps: [
      [
        { x: 10, kind: 's', name: 'deco-squiggle-2', size: 36, rot: -10, op: 0.7 },
        { x: 88, kind: 'c', name: 'chara-tri-sleep', size: 38, rot: 10, op: 0.75 },
      ],
      [{ x: 50, kind: 'c', name: 'chara-blob', size: 38, rot: -8, op: 0.7 }],
      [
        { x: 12, kind: 'c', name: 'chara-round', size: 40, rot: 12, op: 0.75 },
        { x: 86, kind: 's', name: 'deco-squiggle-4', size: 38, rot: -12, op: 0.7 },
      ],
      [{ x: 45, kind: 's', name: 'deco-squiggle-1', size: 40, rot: 9, op: 0.65 }],
      [
        { x: 9, kind: 's', name: 'deco-squiggle-3', size: 34, rot: 14, op: 0.7 },
        { x: 90, kind: 'c', name: 'chara-tri', size: 40, rot: -6, op: 0.75 },
      ],
      [{ x: 52, kind: 'c', name: 'chara-round', size: 36, rot: 15, op: 0.7 }],
      [
        { x: 11, kind: 'c', name: 'chara-blob', size: 38, rot: -14, op: 0.75 },
        { x: 87, kind: 's', name: 'deco-squiggle-2', size: 36, rot: 7, op: 0.7 },
      ],
    ],
  },
};

const SHADOW = 8; // カードの右下の影（px）。影はカードの下にはみ出すので、空いている所の真ん中は、その半分だけ下にずれる
let observer = null;

/** 飾り1つのHTML。位置は left / top（px・%）で固定 */
function itemHtml(it, topPx) {
  return `<span class="sec-bg__item" style="left:${it.x}%;top:${topPx}px;width:${it.size}px;margin:${-it.size / 2}px 0 0 ${-it.size / 2}px;opacity:${it.op};transform:rotate(${it.rot}deg)"><img class="motion-deco" src="${BASE}${it.name}.svg" alt="" /></span>`;
}

/** カードを「行」ごとにまとめて、行と行のすき間の真ん中（セクション上端からの距離）を返す */
function gapCenters(list, secTop) {
  const rows = [];
  [...list.children].forEach((li) => {
    const r = li.getBoundingClientRect();
    const row = rows.find((x) => Math.abs(x.top - r.top) < 4);
    if (row) row.bottom = Math.max(row.bottom, r.bottom);
    else rows.push({ top: r.top, bottom: r.bottom });
  });
  rows.sort((a, b) => a.top - b.top);
  return rows.slice(0, -1).map((row, i) => (row.bottom + rows[i + 1].top) / 2 - secTop + SHADOW / 2);
}

function layout(sec, spec) {
  const list = sec.querySelector(spec.list);
  if (!list) return;
  const secTop = sec.getBoundingClientRect().top;
  let layer = sec.querySelector(':scope > .sec-bg');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'sec-bg';
    layer.setAttribute('aria-hidden', 'true');
    sec.prepend(layer);
  }
  const centers = gapCenters(list, secTop);
  let html = '';
  spec.gaps.forEach((items, k) => {
    if (centers[k] === undefined) return;
    items.forEach((it) => (html += itemHtml(it, centers[k])));
  });
  if (spec.head) {
    const title = sec.querySelector('.sec-head__title');
    if (title) {
      const t = title.getBoundingClientRect();
      html += itemHtml(spec.head, t.top + t.height / 2 - secTop);
    }
  }
  layer.innerHTML = html;
}

/** 画面を描いたあとに呼ぶ。大きさが変わったら置き直す */
export function setupBackdrops(onUpdated) {
  observer?.disconnect();
  observer = new ResizeObserver(() => {
    Object.entries(SPECS).forEach(([id, spec]) => {
      const sec = document.getElementById(id);
      if (sec) layout(sec, spec);
    });
    onUpdated?.();
  });
  Object.entries(SPECS).forEach(([id, spec]) => {
    const sec = document.getElementById(id);
    const list = sec?.querySelector(spec.list);
    if (list) observer.observe(list);
    if (sec) observer.observe(sec);
  });
}
