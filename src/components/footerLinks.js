/*
  フッターとメニューで共通の、リンク項目と注意書き
  ready が false の項目は、まだ画面がないので、メニューでは「準備中」と表示する。
  画面ができたら、その項目の ready を true にする。
*/
export const FOOTER_LINKS = [
  { label: '利用規約', href: '#/terms', ready: false },
  { label: 'プライバシーポリシー', href: '#/privacy', ready: false },
  { label: 'よくある質問', href: '#/faq', ready: false },
  { label: 'お問い合わせ', href: '#/contact', ready: false },
  { label: 'ご利用上の注意', href: '#/caution', ready: false },
];

export const SITE_NOTE =
  '掲載情報は各センターのおたより等をもとにしています。最新の情報は各センターにご確認ください。';
