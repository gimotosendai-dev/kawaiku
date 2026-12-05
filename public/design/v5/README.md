# デザイン素材 v5（3分割の新デザイン、2026-12-05）

元：Google Drive「21_カワイク(川育)/svg_20261205(claue提出)」（アセット50〜99）。
ファイル名を英語にし、色を fill 属性に直した（.cls- は使っていない）。

## 波（セクションの区切り、2026-12-05 作り直し：波の部分だけの細いもの）
| ファイル | 色 | 使い道 |
|---|---|---|
| wave-light.svg | 薄い水色 #B1D2D5 | 上部の帯の下、近日開催のセクション |
| wave-beige.svg | ベージュ #F4F1E9 | ベージュのセクションへの区切り |
| wave-teal.svg | 青緑 #5E92A5 | 応援していますのセクションへの区切り |
| wave-navy.svg | 紺 #2B5B75 | 利用にあたって（フッター）への区切り |
- 形：viewBox 268.24×15.57。波は1周期が約42.6（横幅の約1/6.3）、上下の幅は約7。中央の列（480px）に置くと、1周期 約76px・上下の幅 約12〜13px・全体の高さ 約28px
- JavaScript でゆらがせるときも、この周期・上下の幅・色に合わせる。wave-header.svg と wave-hero.svg は廃止

## 見出し（文字はアウトライン済み。img の alt に同じ文を入れる）
heading-today（今日のイベント TODAY'S EVENT）／heading-recommended（おすすめスポット RECOMMENDED SPOTS）／heading-upcoming（近日開催のイベント UPCOMING EVENTS、白）／heading-notice（支援センターからのお知らせ NOTICE）／heading-newsletter（おたより NEWSLETTER）／heading-centers（支援センター PARENTING SUPPORT）

heading-usage（カワイクの利用にあたって USING KAWAIQU、ベージュの文字）
heading-supporters（カワイクを応援しています KAWAIQU'S SUPPORTERS、ベージュの文字）

## 札
tag-pr（PR、黄）／tag-new（NEW、くすみコーラル #D79783）

## フッターの文字（白）
label-faq／label-notes／label-contact／label-privacy／label-terms／text-footer-note

## アイコン
icon-phone／icon-search／icon-alert／icon-chat／icon-megaphone／icon-talk／icon-mailbox／icon-building／icon-support／icon-book／icon-menu-item（メニューの各項目の赤ちゃんの顔）／btn-menu（メニューボタン）

## キャラ・飾り
chara-nanikaaru（ナニカアル？）／chara-houhou（ホウホウ！）／chara-check（チェック！）／chara-raigetsuwa（ライゲツワ？）／chara-ittemitai（イッテミタイ！）／chara-waa（わー！わー！）／chara-tri-sleep／chara-tri／chara-blob／chara-round
deco-squiggle-1〜4（川の波線の飾り）
badge-still-open（まだ参加可能：フェーズ1では使わない）

## ロゴ・写真
logo-full（アイコン＋KAWAIQU＋英語の副題）／logo-horizontal（KAWAIQUの文字だけ）／logo-white（白、濃い背景用）／logo-icon-white（Wのアイコン、白）
hero-photo.jpg（ヒーローの写真、967×1245px、角は四角。角丸はCSSで付ける）
hero-copy-vertical.svg（ヒーローの縦書きコピー。読み上げ用に同じ文をHTMLでも持つ）

## 色（素材から読み取った値）
文字・濃い色 #2B5B75／青緑 #5E92A5（アイコンは #4C94A7 のものもある）／薄い水色 #93CBD1・#B1D2D5／ごく薄い #E8F3F2／ベージュ #F4F1E9／白っぽい #F5F5F5・#FCFBF7／黄 #DCB870（札）・#F4D750（キラッとした飾り）
