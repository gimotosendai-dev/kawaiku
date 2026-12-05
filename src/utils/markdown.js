/*
  とても小さな Markdown 変換
  固定ページの原稿（src/content/pages/*.md）を、画面で使える「ブロックの並び」にする。
  対応しているのは、原稿で使っている書き方だけ：
    # 見出し1 / ## 見出し2 / ### 見出し3 / - 箇条書き / 1. 番号つき / **太字** / 空行で段落
  新しいライブラリは入れず、自作の短い関数にしている（原稿の文章は一切書き換えない）。
*/
import { esc } from './format.js';

// メールアドレス（押すとメールが開く。件名に「カワイク」を自動で入れる）
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const MAIL_SUBJECT = 'カワイク';

/** 1行の中の飾り（太字・メールのリンク）を HTML にする。先にエスケープするので安全 */
export function inline(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(EMAIL, (m) => `<a href="mailto:${m}?subject=${encodeURIComponent(MAIL_SUBJECT)}">${m}</a>`);
}

/**
 * Markdown の文字列を、ブロックの配列にする
 * 例：[{ type: 'h2', text: '…' }, { type: 'ul', items: ['…'] }, { type: 'p', lines: ['…'] }]
 */
export function parseBlocks(source) {
  const blocks = [];
  let current = null; // 続いている箇条書き・段落

  const flush = () => {
    if (current) blocks.push(current);
    current = null;
  };

  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    let m;
    if (line.trim() === '') {
      flush();
    } else if ((m = line.match(/^(#{1,3}) (.+)$/))) {
      flush();
      blocks.push({ type: `h${m[1].length}`, text: m[2] });
    } else if ((m = line.match(/^- (.+)$/))) {
      if (current?.type !== 'ul') {
        flush();
        current = { type: 'ul', items: [] };
      }
      current.items.push(m[1]);
    } else if ((m = line.match(/^\d+\. (.+)$/))) {
      if (current?.type !== 'ol') {
        flush();
        current = { type: 'ol', items: [] };
      }
      current.items.push(m[1]);
    } else {
      if (current?.type !== 'p') {
        flush();
        current = { type: 'p', lines: [] };
      }
      current.lines.push(line);
    }
  }
  flush();
  return blocks;
}

/** 見出し以外のブロック（段落・箇条書き）を HTML にする */
export function renderBlock(block) {
  if (block.type === 'p') return `<p>${block.lines.map(inline).join('<br />')}</p>`;
  if (block.type === 'ul') return `<ul>${block.items.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>`;
  if (block.type === 'ol') return `<ol>${block.items.map((t) => `<li>${inline(t)}</li>`).join('')}</ol>`;
  return '';
}
