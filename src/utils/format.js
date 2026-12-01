/*
  表示用の文字づくり（docs/04_デザインルール.md の「表示のきまり」）
*/

/**
 * 文字を HTML として安全に表示できる形にする
 * 例：「<」を「&lt;」に変える。
 * 後で施設の職員が入力した文字を表示するとき、
 * 文字の中に HTML のタグが入っていても画面が壊れたり、悪用されたりしないようにする。
 * 画面に出すデータの文字には必ずこれを通す。
 */
export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** 月齢1つを文字にする：5 →「5か月」、12 →「1歳」、14 →「1歳2か月」 */
function formatMonths(months) {
  if (months < 12) return `${months}か月`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return rest === 0 ? `${years}歳` : `${years}歳${rest}か月`;
}

/**
 * 対象月齢の表示
 *   null / null → どなたでも
 *   0 / 11      → 0〜11か月（どちらも1歳未満なら「か月」は最後だけ）
 *   12 / null   → 1歳〜
 *   14 / null   → 1歳2か月〜
 *   12 / 71     → 1歳〜5歳11か月
 */
export function formatAge(min, max) {
  // 0か月から上限なし ＝ 年齢を問わないのと同じ
  if ((min === null || min === 0) && max === null) return 'どなたでも';
  if (min !== null && max !== null && min < 12 && max < 12) {
    return `${min}〜${max}か月`;
  }
  const from = min !== null ? formatMonths(min) : '';
  const to = max !== null ? formatMonths(max) : '';
  return `${from}〜${to}`;
}

/** 料金：0 →「無料」、null →「料金は当日ご確認ください」、500 →「500円」 */
export function formatFee(yen) {
  if (yen === null || yen === undefined) return '料金は当日ご確認ください';
  if (yen === 0) return '無料';
  return `${yen.toLocaleString()}円`;
}

/**
 * 定員：予約が必要なら「定員10組」、予約なしなら「先着7組」、null → 空（表示しない）
 * @param capacity            組数
 * @param reservationRequired 予約が必要か（省略すると「定員」表記）
 */
export function formatCapacity(capacity, reservationRequired = true) {
  if (!capacity) return '';
  return reservationRequired ? `定員${capacity}組` : `先着${capacity}組`;
}

/** http:// か https:// で始まるURLだけを「安全なURL」として扱う（javascript: などを防ぐ） */
export function isSafeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//.test(url);
}

/** 電話番号を tel: リンク用にする（ハイフンや空白を除く）：0996-22-5800 → 0996225800 */
export function telHref(phone) {
  return `tel:${String(phone ?? '').replace(/[^0-9+]/g, '')}`;
}

/** 住所をタップすると、スマホの地図アプリで開くためのURL（Google マップの検索リンク） */
export function mapHref(address) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address ?? '')}`;
}
