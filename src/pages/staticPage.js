/*
  固定ページ（#/faq #/contact #/terms #/privacy #/notes）
  原稿は src/content/pages/*.md。文章は書き換えず、そのまま表示する。
  - よくある質問：「### 質問」を押すと答えが開く（details / summary）
  - 利用規約・プライバシーポリシー：上に目次（各「## 見出し」へのリンク）
*/
import faqMd from '../content/pages/faq.md?raw';
import contactMd from '../content/pages/contact.md?raw';
import termsMd from '../content/pages/terms.md?raw';
import privacyMd from '../content/pages/privacy.md?raw';
import notesMd from '../content/pages/notes.md?raw';
import { parseBlocks, renderBlock, inline } from '../utils/markdown.js';
import { renderPageFrame } from '../components/pageFrame.js';
import { renderFooter } from '../components/footer.js';

const PAGES = {
  faq: { md: faqMd, accordion: true },
  contact: { md: contactMd },
  terms: { md: termsMd, toc: true },
  privacy: { md: privacyMd, toc: true },
  notes: { md: notesMd },
};

/** よくある質問：### の質問ごとに、<details> で答えを閉じておく */
function renderAccordion(blocks, startIndex) {
  const answer = [];
  let i = startIndex + 1;
  for (; i < blocks.length && !/^h[123]$/.test(blocks[i].type); i++) answer.push(renderBlock(blocks[i]));
  const html = `
    <details class="faq-item">
      <summary class="faq-item__q">${inline(blocks[startIndex].text)}</summary>
      <div class="faq-item__a">${answer.join('')}</div>
    </details>`;
  return { html, next: i };
}

/** 本文のブロックを HTML にする。## には目次用の id（sec-1, sec-2…）をつける */
function renderBody(blocks, { accordion }) {
  const out = [];
  let sec = 0;
  for (let i = 0; i < blocks.length; ) {
    const b = blocks[i];
    if (b.type === 'h1') {
      i++; // h1 は枠の見出しに使うので、本文には出さない
    } else if (b.type === 'h2') {
      sec++;
      out.push(`<h2 id="sec-${sec}">${inline(b.text)}</h2>`);
      i++;
    } else if (b.type === 'h3' && accordion) {
      const r = renderAccordion(blocks, i);
      out.push(r.html);
      i = r.next;
    } else if (b.type === 'h3') {
      out.push(`<h3>${inline(b.text)}</h3>`);
      i++;
    } else {
      out.push(renderBlock(b));
      i++;
    }
  }
  return out.join('');
}

/** 目次：## 見出しへのリンクの一覧 */
function renderToc(blocks) {
  const items = blocks
    .filter((b) => b.type === 'h2')
    .map((b, i) => `<li><a href="#/" data-toc-target="sec-${i + 1}">${inline(b.text)}</a></li>`)
    .join('');
  return `<nav class="page-toc" aria-label="目次"><p class="page-toc__label">目次</p><ul>${items}</ul></nav>`;
}

/** ページを描く関数を作る（main.js の対応表で使う） */
export function staticPage(key) {
  const { md, accordion = false, toc = false } = PAGES[key];
  const blocks = parseBlocks(md);
  const title = blocks.find((b) => b.type === 'h1')?.text ?? '';
  return async () => renderPageFrame(title, (toc ? renderToc(blocks) : '') + renderBody(blocks, { accordion })) + (await renderFooter());
}

/** 目次のリンク：ハッシュルーティングなので、URL は変えずに、その見出しまでスクロールする */
export function setupStaticPage() {
  document.querySelectorAll('[data-toc-target]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.getElementById(link.dataset.tocTarget);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  });
}
