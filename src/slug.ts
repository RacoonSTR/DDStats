import type { Character } from './types';

const CYRILLIC_MAP: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};

export function slugifyName(name: string): string {
  const latin = name
    .toLowerCase()
    .split('')
    .map((ch) => CYRILLIC_MAP[ch] ?? ch)
    .join('');
  return latin
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function shortId(id: string): string {
  return id.replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase();
}

export function getCharacterSlug(char: Character, characters: Character[]): string {
  const base = slugifyName(char.name) || 'person';
  const collisions = characters.filter(
    (c) => (slugifyName(c.name) || 'person') === base,
  ).length;
  return collisions > 1 ? `${base}-${shortId(char.id)}` : base;
}
