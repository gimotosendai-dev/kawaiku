/*
  キャラと飾りの動き（動かすのは transform だけ。動きの定義は main.css の「キャラと飾りの動き」）
  ・キャラ（.motion-chara）：ゆっくり80%まで縮んで、ぱっと110%に大きくなり、すぐ100%に戻る。基準はキャラの下の端
  ・飾り（.motion-deco）：中心を基準に、±6度ゆらゆら回転
  ・1つずつ、速さ（--dur）と始まる時間（--delay）をずらす
  ・画面に見えていないものは止める（IntersectionObserver で .is-active を付け外しし、CSS で再生・停止）
  ・「視差効果を減らす」設定の人には、CSS 側でアニメーションを付けない（止まったまま）
*/
let observer = null;

/** a〜b の範囲の乱数 */
const rand = (a, b) => a + Math.random() * (b - a);

/** 画面の中のキャラと飾りに、動きの設定をつける（画面を描いたあとに毎回呼ぶ） */
export function setupMotion() {
  observer?.disconnect();
  const items = [...document.querySelectorAll('.motion-chara, .motion-deco')];
  if (items.length === 0) return;

  items.forEach((el) => {
    const chara = el.classList.contains('motion-chara');
    const dur = chara ? rand(3, 4) : rand(4, 6);                 // 1回の秒数：キャラ 3〜4秒／飾り 4〜6秒
    el.style.setProperty('--dur', `${dur.toFixed(2)}s`);
    el.style.setProperty('--delay', `${(-rand(0, dur)).toFixed(2)}s`); // 始まる時間をずらす（負の値＝途中から始める）
  });

  observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-active', e.isIntersecting));
  });
  items.forEach((el) => observer.observe(el));
}
