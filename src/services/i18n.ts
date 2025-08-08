import ru from '../../i18n/ru.json';
import ua from '../../i18n/ua.json';
import en from '../../i18n/en.json';
import type { Lang } from '../types';
const dict = { ru, ua, en } as const;
export const t = (lang: Lang) => dict[lang] || dict.ru;