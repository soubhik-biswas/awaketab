export type TToolLang = 'en' | 'de' | 'ja' | 'zh' | 'hi' | 'es' | 'fr' | 'pt-br';

export const TOOL_LANGS: readonly TToolLang[] = ['en', 'de', 'ja', 'zh', 'hi', 'es', 'fr', 'pt-br'];

export const isToolLang = (v: string): v is TToolLang => (TOOL_LANGS as readonly string[]).includes(v);
