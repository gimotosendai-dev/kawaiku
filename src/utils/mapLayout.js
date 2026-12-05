/*
  あそびの地図：カードの並べ方を決める計算
  毎回同じ並びになるよう、乱数は使わず、id の文字から決める（hash01）。
  やり方：キャンバスを「マス」に区切り、カードを1枚ずつ別のマスに入れる。
  どのマスに入れるか、マスの中のどこに置くかは id から決まる → 少しずつずれて、重ならない。
*/

/** 文字から 0以上1未満の数を決める（同じ文字なら、いつも同じ数） */
export function hash01(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

// カードとマスの大きさ（px）。パソコンは 6×4 マスで 2400×1800 になる（カード20枚のとき）
const SIZES = {
  desktop: { cardW: 230, reportH: 330, sponsorH: 392, cellW: 400, cellH: 450 },
  mobile: { cardW: 180, reportH: 290, sponsorH: 346, cellW: 290, cellH: 400 },
};
const PAD = 14; // マスの端からカードまでの最低限のすき間
const TOP_ROOM = 30; // マスの上に空けておく高さ（レポートカードの左上のキャラが、上にはみ出す分）

/** 飾りの種類（deco-01 は背景と同じ色で見えないので使わない） */
const DECOS = ['deco-02', 'deco-03', 'deco-04', 'deco-05', 'deco-06'];
const CHARAS = ['chara-drop-01', 'chara-drop-02', 'chara-drop-03', 'chara-drop-04', 'chara-drop-05'];

/**
 * @param items  カードにするもの（{ id, type: 'report' | 'sponsor' } の配列）
 * @param mobile スマホ幅かどうか
 * @returns { size, width, height, cards: [{ item, x, y, h }], decos: [...] }
 */
export function buildLayout(items, mobile) {
  const size = mobile ? SIZES.mobile : SIZES.desktop;
  const n = items.length;
  // 横長（3:2）になるよう、列と行の数を決める
  const cols = Math.max(1, Math.ceil(Math.sqrt(n * 1.5)));
  const rows = Math.max(1, Math.ceil(n / cols));
  const width = cols * size.cellW;
  const height = rows * size.cellH;

  // マスを、id から決まる順番に並べ替えて、カードに1枚ずつ割り当てる（余ったマスは、すき間になる）
  const cells = Array.from({ length: cols * rows }, (_, i) => i).sort(
    (a, b) => hash01(`cell-${a}`) - hash01(`cell-${b}`),
  );

  const cards = items.map((item, i) => {
    const cell = cells[i];
    const h = item.type === 'sponsor' ? size.sponsorH : size.reportH;
    const spanX = Math.max(0, size.cellW - size.cardW - PAD * 2);
    const spanY = Math.max(0, size.cellH - h - PAD - TOP_ROOM);
    return {
      item,
      h,
      x: Math.round((cell % cols) * size.cellW + PAD + hash01(`${item.id}-x`) * spanX),
      y: Math.round(Math.floor(cell / cols) * size.cellH + TOP_ROOM + hash01(`${item.id}-y`) * spanY),
    };
  });

  // 背景の飾り（deco）とキャラ（chara-drop）：数はキャンバスの広さに合わせる
  const area = (width * height) / (size.cellW * size.cellH);
  const make = (kind, files, count, min, max) =>
    Array.from({ length: count }, (_, k) => ({
      kind,
      file: files[k % files.length],
      x: Math.round(hash01(`${kind}-${k}-x`) * width),
      y: Math.round(hash01(`${kind}-${k}-y`) * height),
      size: Math.round(min + hash01(`${kind}-${k}-s`) * (max - min)),
      deg: Math.round((hash01(`${kind}-${k}-r`) - 0.5) * 40),
      delay: -Math.round(hash01(`${kind}-${k}-d`) * 60) / 10,
    }));
  const scale = mobile ? 0.75 : 1;
  const decos = [
    ...make('deco', DECOS, Math.round(area * 0.9), 70 * scale, 130 * scale),
    ...make('chara', CHARAS, Math.round(area * 0.4), 80 * scale, 120 * scale),
  ];

  return { size, width, height, cards, decos };
}
