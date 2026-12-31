import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Character, createCharacter, normalizeCharacter } from '../types';
import { getCharacterSlug } from '../slug';
import { HankoSeal } from '../components/HankoSeal';

interface Props {
  characters: Character[];
  onAdd: (char: Character) => void;
  onReplace: (name: string, char: Character) => void;
  onDelete: (id: string) => void;
}

export function ListPage({ characters, onAdd, onReplace, onDelete }: Props) {
  const [name, setName] = useState('');
  const [hpMax, setHpMax] = useState('10');
  const [error, setError] = useState('');
  const [importError, setImportError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    if (characters.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('Персонаж с таким именем уже есть');
      return;
    }
    const maxHp = Math.max(1, Math.round(Number(hpMax) || 10));
    onAdd(createCharacter(trimmed, maxHp));
    setName('');
    setError('');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError('');
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const imported = normalizeCharacter(parsed);
      const existing = characters.find(
        (c) => c.name.toLowerCase() === imported.name.toLowerCase(),
      );
      if (existing) {
        if (!window.confirm(`Персонаж «${existing.name}» уже есть. Перезаписать?`)) {
          return;
        }
        onReplace(existing.name, { ...imported, id: existing.id });
      } else {
        onAdd(imported);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Не удалось прочитать файл');
    }
  };

  return (
    <div className="page">
      <div className="title-with-seal">
        <h1>Персонажи</h1>
        <HankoSeal size={40} />
      </div>

      <form className="card" onSubmit={handleCreate}>
        <h2>Новый персонаж</h2>
        <input
          type="text"
          placeholder="Имя персонажа"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
        />
        {error && <p className="error">{error}</p>}
        <div className="row">
          <span className="muted">Макс. хиты</span>
          <button
            type="button"
            className="hp-step"
            aria-label="Уменьшить макс. хиты"
            onClick={() => setHpMax(String(Math.max(1, (Math.round(Number(hpMax) || 10) - 1))))}
          >
            −
          </button>
          <input
            type="number"
            min={1}
            inputMode="numeric"
            className="hp-max-input"
            value={hpMax}
            onChange={(e) => setHpMax(e.target.value)}
            onBlur={() => setHpMax(String(Math.max(1, Math.round(Number(hpMax) || 10))))}
            aria-label="Макс. хиты"
          />
          <button
            type="button"
            className="hp-step"
            aria-label="Увеличить макс. хиты"
            onClick={() => setHpMax(String(Math.round(Number(hpMax) || 0) + 1))}
          >
            +
          </button>
        </div>
        <button type="submit" className="primary" disabled={!name.trim()}>
          Создать
        </button>
      </form>

      <div className="card">
        <h2>Импорт из JSON</h2>
        <p className="muted">Загрузить файл персонажа. При совпадении имени предложит перезапись.</p>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImportFile}
        />
        {importError && <p className="error">{importError}</p>}
      </div>

      {characters.length === 0 ? (
        <p className="muted">Персонажей пока нет.</p>
      ) : (
        <ul className="char-list">
          {characters.map((c) => (
            <li key={c.id} className="card char-row">
              <Link to={`/person/${getCharacterSlug(c, characters)}`} className="char-link">
                <strong>{c.name}</strong>
                <span className="muted">
                  {[c.charClass, c.level ? `Ур. ${c.level}` : ''].filter(Boolean).join(' · ')}
                </span>
                <span>
                  Хиты: {c.hpCurrent}/{c.hpMax}
                </span>
              </Link>
              <button
                type="button"
                className="danger small"
                onClick={() => {
                  if (window.confirm(`Удалить персонажа «${c.name}»?`)) onDelete(c.id);
                }}
              >
                Удалить
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
