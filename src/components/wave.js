/*
  波の区切り（セクションとセクションの間に置く共通の部品）
  SVG の波の形を、requestAnimationFrame で毎回、正弦波（sin）から計算して描き直す。
  ・動くのは「上下」だけ。横には流れない（山と谷の位置は動かず、高さだけがゆっくり変わる）
  ・上下の幅は 8〜12px（AMP）、1往復は約 4.5 秒
  ・波の色は、下のセクションの背景色（below）。上の色（above）は、波の後ろの色
  ・横幅いっぱい（preserveAspectRatio="none"）で、左右の端にすき間を出さない
  ・画面に見えていない波は、計算を止める（IntersectionObserver）
  ・「視差効果を減らす」設定の人には、動かさず、静止した波を1回だけ描く
*/

const W = 480;          // 波の座標の横幅（SVG の中の数字。実際の幅は画面に合わせて伸びる）
const H = 36;           // 波の高さ（px）
const BASE = H / 2;     // 波の中心の高さ
const AMP = 10;         // 上下に動く幅（px）。8〜12 の範囲
const STATIC_AMP = 5;   // 動かないときの山の高さ（px）
const WAVES = 4;        // 画面の幅に入る山の数（波の幅は、前の半分くらい）
const STEP = 8;         // 点を打つ間隔（細かいほど、なめらか）
const PERIOD = 4500;    // 1往復の時間（ミリ秒）。前の約2倍の速さ

/** 波1本のHTML（above：上のセクションの色、below：下のセクションの色。どちらも CSS の変数名か色） */
export function renderWave(above, below) {
  return `
    <div class="wave" aria-hidden="true" style="--wave-above:${above};--wave-below:${below}">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" focusable="false"><path d=""/></svg>
    </div>`;
}

/** 揺れ swing（-1〜1）のときの波の path を作る。
    形：固定の山（sin）に、「cos の山 × 揺れ」を足す。山と谷の位置は動かない（横に流れない） */
function buildPath(swing) {
  const k = (Math.PI * 2 * WAVES) / W;
  const fixed = STATIC_AMP * 0.4;
  let d = '';
  for (let x = -STEP; x <= W + STEP; x += STEP) {
    const y = BASE + fixed * Math.sin(k * x) + AMP * 0.9 * swing * Math.cos(k * x);
    d += `${d ? 'L' : 'M'}${x},${y.toFixed(2)}`;
  }
  return `${d}L${W + STEP},${H}L${-STEP},${H}Z`;   // 下の端まで閉じる（下のセクションの色で塗る）
}

let observer = null;   // 前の画面の波を見ていた observer（画面が変わるたびに作り直す）

/** 画面の中の波に動きをつける（画面を描いたあとに毎回呼ぶ） */
export function setupWaves() {
  observer?.disconnect();
  const waves = [...document.querySelectorAll('.wave')];
  if (waves.length === 0) return;
  const pathOf = (wave) => wave.querySelector('path');

  // 静止した波：揺れが 0 のときの形を1回だけ描く（「視差効果を減らす」設定の人用）
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const d = buildPath(0);
    waves.forEach((w) => pathOf(w).setAttribute('d', d));
    return;
  }

  const visible = new Set();   // いま画面に見えている波
  let raf = 0;
  const tick = (now) => {
    const d = buildPath(Math.sin((now / PERIOD) * Math.PI * 2));   // 計算は1回。見えている波すべてで使い回す
    visible.forEach((w) => pathOf(w).setAttribute('d', d));
    raf = visible.size ? requestAnimationFrame(tick) : 0;          // 見えている波がなければ止める
  };

  const first = buildPath(0);
  waves.forEach((w) => pathOf(w).setAttribute('d', first));
  observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    if (visible.size && !raf) raf = requestAnimationFrame(tick);
  });
  waves.forEach((w) => observer.observe(w));
}
