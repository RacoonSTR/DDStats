import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Character } from './types';
import { loadCharacters, saveCharacters } from './storage';
import { ListPage } from './pages/ListPage';
import { CharacterPage } from './pages/CharacterPage';
import { PwaBanners } from './components/PwaBanners';

export default function App() {
  const [characters, setCharacters] = useState<Character[]>(() => loadCharacters());

  useEffect(() => {
    saveCharacters(characters);
  }, [characters]);

  const addCharacter = (char: Character) => {
    setCharacters((prev) => [...prev, char]);
  };

  const replaceCharacter = (existingName: string, char: Character) => {
    setCharacters((prev) => prev.map((c) => (c.name === existingName ? char : c)));
  };

  const updateCharacter = (id: string, updater: (c: Character) => Character) => {
    setCharacters((prev) => prev.map((c) => (c.id === id ? updater(c) : c)));
  };

  const deleteCharacter = (id: string) => {
    setCharacters((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <>
      <PwaBanners />
      <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route
          path="/"
          element={
            <ListPage
              characters={characters}
              onAdd={addCharacter}
              onReplace={replaceCharacter}
              onDelete={deleteCharacter}
            />
          }
        />
        <Route
          path="/person/:name"
          element={
            <CharacterPage
              characters={characters}
              onUpdate={updateCharacter}
              onDelete={deleteCharacter}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </BrowserRouter>
    </>
  );
}
