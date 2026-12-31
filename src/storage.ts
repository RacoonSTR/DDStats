import { Character, normalizeCharacter } from './types';

const STORAGE_KEY = 'dnd-characters-v1';

export function loadCharacters(): Character[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => {
      try {
        return normalizeCharacter(item);
      } catch {
        return null;
      }
    }).filter((c): c is Character => c !== null);
  } catch {
    return [];
  }
}

export function saveCharacters(list: Character[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // localStorage недоступен или переполнен
  }
}

export function downloadCharacterJson(char: Character): void {
  const blob = new Blob([JSON.stringify(char, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${char.name}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
