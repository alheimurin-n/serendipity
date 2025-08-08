export type Lang = 'ru'|'ua'|'en';
export type Category = 'creative'|'practical'|'knowledge'|'fun'|'anomaly'|'mix';

export interface I18NText { title: string; body: string; hint?: string }
export interface Quest {
  id?: number;
  key: string;
  category: Exclude<Category,'mix'>;
  i18n: Record<Lang, I18NText>;
  difficulty?: number;
  tags?: string[];
}
