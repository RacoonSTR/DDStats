import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  AbilityKey,
  Character,
  Item,
  abilityMod,
  fmtSigned,
  uid,
} from '../types';
import { downloadCharacterJson } from '../storage';
import { NumberField } from '../components/NumberField';

interface Props {
  characters: Character[];
  onUpdate: (id: string, updater: (c: Character) => Character) => void;
  onDelete: (id: string) => void;
}

const DICE = [4, 6, 8, 10, 12, 20];

function formatDamage(count: number, die: number, bonus: number): string {
  const suffix = bonus > 0 ? `+${bonus}` : bonus < 0 ? `${bonus}` : '';
  return `${count}d${die}${suffix}`;
}

export function CharacterPage({ characters, onUpdate, onDelete }: Props) {
  const params = useParams<{ name: string }>();
  const routeName = params.name ?? '';
  const char = characters.find((c) => c.name === routeName);
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [hpModal, setHpModal] = useState<'damage' | 'heal' | null>(null);
  const [hpAmount, setHpAmount] = useState(1);
  const [hpReason, setHpReason] = useState('');
  const [logPage, setLogPage] = useState(0);

  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('1');
  const [itemNote, setItemNote] = useState('');
  const [itemWeapon, setItemWeapon] = useState(false);
  const [itemDiceCount, setItemDiceCount] = useState('1');
  const [itemDie, setItemDie] = useState(8);
  const [itemBonus, setItemBonus] = useState('0');

  const [skillName, setSkillName] = useState('');
  const [skillBonus, setSkillBonus] = useState('0');
  const [skillAbility, setSkillAbility] = useState<AbilityKey | ''>('');
  const [dragItemId, setDragItemId] = useState<string | null>(null);
  const [featuresOpen, setFeaturesOpen] = useState(true);

  const [featName, setFeatName] = useState('');
  const [featDesc, setFeatDesc] = useState('');

  const [atkName, setAtkName] = useState('');
  const [atkBonus, setAtkBonus] = useState('');
  const [atkDamage, setAtkDamage] = useState('');
  const [atkNote, setAtkNote] = useState('');

  const charId = char?.id;
  useEffect(() => {
    setNameDraft(char?.name ?? '');
    setEditing(false);
  }, [charId]);

  if (!char) {
    return (
      <div className="page">
        <p>Персонаж «{routeName}» не найден.</p>
        <Link to="/">← К списку персонажей</Link>
      </div>
    );
  }

  const update = (updater: (c: Character) => Character) => onUpdate(char.id, updater);

  const commitName = () => {
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === char.name) {
      setNameDraft(char.name);
      return;
    }
    const taken = characters.some(
      (c) => c.id !== char.id && c.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (taken) {
      window.alert('Персонаж с таким именем уже существует');
      setNameDraft(char.name);
      return;
    }
    update((c) => ({ ...c, name: trimmed }));
    navigate(`/person/${encodeURIComponent(trimmed)}`, { replace: true });
  };

  useEffect(() => {
    if (!hpModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHpModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hpModal]);

  const openHpModal = (mode: 'damage' | 'heal') => {
    setHpAmount(1);
    setHpReason('');
    setHpModal(mode);
  };

  const applyHp = (sign: 1 | -1) => {
    const amount = Math.abs(Math.round(hpAmount));
    if (!amount || !Number.isFinite(amount)) return;
    const next = Math.min(char.hpMax, Math.max(0, char.hpCurrent + sign * amount));
    const realDelta = next - char.hpCurrent;
    if (realDelta !== 0) {
      const entry = {
        id: uid(),
        delta: realDelta,
        after: next,
        comment: hpReason.trim(),
        time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      };
      update((c) => ({
        ...c,
        hpCurrent: next,
        hpLog: [entry, ...c.hpLog],
      }));
    }
    setLogPage(0);
    setHpModal(null);
  };

  const setAbilityValue = (key: AbilityKey, n: number) => {
    update((c) => ({
      ...c,
      abilities: {
        ...c.abilities,
        [key]: {
          ...c.abilities[key],
          value: n,
        },
      },
    }));
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    const item: Item = {
      id: uid(),
      name: itemName.trim(),
      quantity: Math.max(1, Math.round(Number(itemQty) || 1)),
      note: itemNote.trim(),
      isWeapon: itemWeapon,
      damage: {
        count: Math.max(1, Math.round(Number(itemDiceCount) || 1)),
        die: itemDie,
        bonus: Math.round(Number(itemBonus) || 0),
      },
    };
    update((c) => ({ ...c, items: [...c.items, item] }));
    setItemName('');
    setItemQty('1');
    setItemNote('');
    setItemWeapon(false);
    setItemDiceCount('1');
    setItemDie(8);
    setItemBonus('0');
  };

  const dragIdRef = useRef<string | null>(null);

  const moveItemTo = (activeId: string, targetId: string, after: boolean) => {
    if (activeId === targetId) return;
    update((c) => {
      const next = c.items.filter((it) => it.id !== activeId);
      const targetIdx = next.findIndex((it) => it.id === targetId);
      if (targetIdx < 0 || next.length === c.items.length) return c;
      const moved = c.items.find((it) => it.id === activeId)!;
      next.splice(targetIdx + (after ? 1 : 0), 0, moved);
      return { ...c, items: next };
    });
  };

  const endDrag = () => {
    dragIdRef.current = null;
    setDragItemId(null);
  };

  const updateItem = (itemId: string, patch: Partial<Item>) => {
    update((c) => ({
      ...c,
      items: c.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    }));
  };

  const addSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName.trim()) return;
    update((c) => ({
      ...c,
      skills: [
        ...c.skills,
        {
          id: uid(),
          name: skillName.trim(),
          bonus: Math.round(Number(skillBonus) || 0),
          ...(skillAbility ? { ability: skillAbility } : {}),
        },
      ],
    }));
    setSkillName('');
    setSkillBonus('0');
    setSkillAbility('');
  };

  const addFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!featName.trim()) return;
    update((c) => ({
      ...c,
      features: [...c.features, { id: uid(), name: featName.trim(), description: featDesc.trim() }],
    }));
    setFeatName('');
    setFeatDesc('');
  };

  const addAttack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!atkName.trim()) return;
    update((c) => ({
      ...c,
      attacks: [
        ...c.attacks,
        { id: uid(), name: atkName.trim(), attackBonus: atkBonus.trim(), damage: atkDamage.trim(), note: atkNote.trim() },
      ],
    }));
    setAtkName('');
    setAtkBonus('');
    setAtkDamage('');
    setAtkNote('');
  };

  return (
    <div className="page">
      <div className="topbar">
        <Link to="/">← К списку</Link>
        <button
          type="button"
          className={editing ? 'warn' : ''}
          onClick={() => {
            if (editing) commitName();
            setEditing((v) => !v);
          }}
        >
          {editing ? 'Редактирование: вкл' : 'Редактирование: выкл'}
        </button>
      </div>

      <div className="card">
        {editing ? (
          <input
            className="name-input"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            }}
          />
        ) : (
          <h1>{char.name}</h1>
        )}
        {editing ? (
          <>
            <div className="row">
              <input
                type="text"
                placeholder="Класс"
                value={char.charClass}
                onChange={(e) => update((c) => ({ ...c, charClass: e.target.value }))}
              />
              <label className="inline-label">
                Ур.
                <input
                  type="number"
                  min={1}
                  value={char.level}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (v >= 1) update((c) => ({ ...c, level: Math.min(20, Math.round(v)) }));
                  }}
                />
              </label>
            </div>
            <div className="row">
              <label className="inline-label">
                КЗ
                <input
                  type="number"
                  value={char.ac}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (Number.isFinite(v)) update((c) => ({ ...c, ac: Math.round(v) }));
                  }}
                />
              </label>
            </div>
          </>
        ) : (
          <>
            <p className="muted">
              {[char.charClass, `Уровень ${char.level}`].filter(Boolean).join(' · ')}
            </p>
            <p className="muted">Класс защиты: {char.ac}</p>
          </>
        )}
      </div>

      <section className="card">
        <h2>Хиты</h2>
        <div className="hp-big">
          <span className="hp-current">{char.hpCurrent}</span>
          <span className="hp-sep">/</span>
          {editing ? (
            <input
              type="number"
              min={1}
              value={char.hpMax}
              onChange={(e) => {
                const v = Math.max(1, Math.round(Number(e.target.value) || 1));
                update((c) => ({ ...c, hpMax: v, hpCurrent: Math.min(c.hpCurrent, v) }));
              }}
            />
          ) : (
            <span>{char.hpMax}</span>
          )}
        </div>
        <div className="row">
          <button type="button" className="danger grow" onClick={() => openHpModal('damage')}>
            Урон
          </button>
          <button type="button" className="primary grow" onClick={() => openHpModal('heal')}>
            Хил
          </button>
        </div>

        {char.hpLog.length > 0 && (() => {
          const pageSize = 5;
          const totalPages = Math.ceil(char.hpLog.length / pageSize);
          const currentPage = Math.min(logPage, totalPages - 1);
          const pageItems = char.hpLog.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
          return (
            <div className="log">
              <div className="row space-between">
                <span className="muted">Лог здоровья</span>
                {editing && (
                  <button
                    type="button"
                    className="small"
                    onClick={() => {
                      if (window.confirm('Очистить весь лог здоровья?')) {
                        update((c) => ({ ...c, hpLog: [] }));
                        setLogPage(0);
                      }
                    }}
                  >
                    Очистить
                  </button>
                )}
              </div>
              <ul>
                {pageItems.map((l) => (
                  <li key={l.id}>
                    <strong className={l.delta >= 0 ? 'pos' : 'neg'}>
                      {l.delta >= 0 ? `+${l.delta}` : l.delta}
                    </strong>
                    <span className="muted"> → {l.after}</span>
                    {l.comment && <span> · {l.comment}</span>}
                    <span className="muted small-text"> · {l.time}</span>
                  </li>
                ))}
              </ul>
              {totalPages > 1 && (
                <div className="row space-between log-pager">
                  <button
                    type="button"
                    className="small"
                    disabled={currentPage === 0}
                    onClick={() => setLogPage(currentPage - 1)}
                  >
                    ← Новее
                  </button>
                  <span className="muted small-text">
                    {currentPage + 1} / {totalPages}
                  </span>
                  <button
                    type="button"
                    className="small"
                    disabled={currentPage >= totalPages - 1}
                    onClick={() => setLogPage(currentPage + 1)}
                  >
                    Старше →
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </section>

      <section className="card">
        <h2>Характеристики</h2>
        <div className="ability-grid">
          {ABILITY_KEYS.map((key) => {
            const ab = char.abilities[key];
            return (
              <div key={key} className="ability-box">
                <div className="ability-title">{ABILITY_LABELS[key]}</div>
                <div className="ability-main">
                  {editing ? (
                    <NumberField
                      value={ab.value}
                      min={1}
                      max={99}
                      onChange={(n) => setAbilityValue(key, n)}
                    />
                  ) : (
                    <span className="ability-val">{ab.value}</span>
                  )}
                  <span className="mod-badge">{fmtSigned(abilityMod(ab.value))}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card">
        <h2>Вещи</h2>
        {editing && (
          <form onSubmit={addItem} className="subform">
            <input
              type="text"
              placeholder="Название вещи"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
            />
            <div className="row">
              <label className="inline-label">
                Кол-во
                <input
                  type="number"
                  min={1}
                  value={itemQty}
                  onChange={(e) => setItemQty(e.target.value)}
                />
              </label>
              <label className="inline-label">
                <input
                  type="checkbox"
                  checked={itemWeapon}
                  onChange={(e) => setItemWeapon(e.target.checked)}
                />
                Оружие
              </label>
            </div>
            {itemWeapon && (
              <div className="row wrap">
                <input
                  type="number"
                  min={1}
                  className="narrow"
                  value={itemDiceCount}
                  onChange={(e) => setItemDiceCount(e.target.value)}
                  aria-label="Количество кубов"
                />
                <select value={itemDie} onChange={(e) => setItemDie(Number(e.target.value))}>
                  {DICE.map((d) => (
                    <option key={d} value={d}>
                      d{d}
                    </option>
                  ))}
                </select>
                <label className="inline-label">
                  Бонус
                  <input
                    type="number"
                    className="narrow"
                    value={itemBonus}
                    onChange={(e) => setItemBonus(e.target.value)}
                  />
                </label>
              </div>
            )}
            <input
              type="text"
              placeholder="Заметка (необязательно)"
              value={itemNote}
              onChange={(e) => setItemNote(e.target.value)}
            />
            <button type="submit" className="primary" disabled={!itemName.trim()}>
              Добавить вещь
            </button>
          </form>
        )}

        {char.items.length === 0 ? (
          <p className="muted">Предметов нет.</p>
        ) : (
          <ul className="plain-list">
            {char.items.map((it) => (
              <li
                key={it.id}
                data-item-id={it.id}
                className={`subcard item-row${dragItemId === it.id ? ' dragging' : ''}`}
              >
                <span
                  className="drag-handle"
                  title="Перетащить"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    dragIdRef.current = it.id;
                    setDragItemId(it.id);
                  }}
                  onPointerMove={(e) => {
                    const activeId = dragIdRef.current;
                    if (!activeId) return;
                    const el = document.elementFromPoint(e.clientX, e.clientY);
                    const row = el?.closest('[data-item-id]') as HTMLElement | null;
                    const targetId = row?.dataset.itemId;
                    if (!row || !targetId || targetId === activeId) return;
                    const rect = row.getBoundingClientRect();
                    moveItemTo(activeId, targetId, e.clientY > rect.top + rect.height / 2);
                  }}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                >
                  ⠿
                </span>
                <div className="item-body">
                {editing ? (
                  <div className="stack">
                    <div className="row">
                      <input
                        type="text"
                        value={it.name}
                        onChange={(e) => updateItem(it.id, { name: e.target.value })}
                      />
                      <button
                        type="button"
                        className="danger small"
                        onClick={() => update((c) => ({ ...c, items: c.items.filter((x) => x.id !== it.id) }))}
                      >
                        ✕
                      </button>
                    </div>
                    <div className="row wrap">
                      <label className="inline-label">
                        Кол-во
                        <input
                          type="number"
                          min={1}
                          className="narrow"
                          value={it.quantity}
                          onChange={(e) =>
                            updateItem(it.id, { quantity: Math.max(1, Math.round(Number(e.target.value) || 1)) })
                          }
                        />
                      </label>
                      <label className="inline-label">
                        <input
                          type="checkbox"
                          checked={it.isWeapon}
                          onChange={(e) => updateItem(it.id, { isWeapon: e.target.checked })}
                        />
                        Оружие
                      </label>
                    </div>
                    {it.isWeapon && (
                      <div className="row wrap">
                        <input
                          type="number"
                          min={1}
                          className="narrow"
                          value={it.damage.count}
                          onChange={(e) =>
                            updateItem(it.id, {
                              damage: { ...it.damage, count: Math.max(1, Math.round(Number(e.target.value) || 1)) },
                            })
                          }
                        />
                        <select
                          value={it.damage.die}
                          onChange={(e) => updateItem(it.id, { damage: { ...it.damage, die: Number(e.target.value) } })}
                        >
                          {DICE.map((d) => (
                            <option key={d} value={d}>
                              d{d}
                            </option>
                          ))}
                        </select>
                        <label className="inline-label">
                          Бонус
                          <input
                            type="number"
                            className="narrow"
                            value={it.damage.bonus}
                            onChange={(e) =>
                              updateItem(it.id, {
                                damage: { ...it.damage, bonus: Math.round(Number(e.target.value) || 0) },
                              })
                            }
                          />
                        </label>
                      </div>
                    )}
                    <input
                      type="text"
                      placeholder="Заметка"
                      value={it.note}
                      onChange={(e) => updateItem(it.id, { note: e.target.value })}
                    />
                  </div>
                ) : (
                  <>
                    <div className="row space-between">
                      <strong>
                        {it.name} {it.quantity !== 1 ? `×${it.quantity}` : ''}
                      </strong>
                      {it.isWeapon && (
                        <span className="badge">
                          {formatDamage(it.damage.count, it.damage.die, it.damage.bonus)}
                        </span>
                      )}
                    </div>
                    {it.note && <p className="muted item-note">{it.note}</p>}
                  </>
                )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>Умения</h2>
        {editing && (
          <form onSubmit={addSkill} className="row wrap">
            <input
              type="text"
              placeholder="Например, Верховая езда"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
            />
            <select
              value={skillAbility}
              onChange={(e) => setSkillAbility(e.target.value as AbilityKey | '')}
              aria-label="Характеристика умения"
            >
              <option value="">Без характеристики</option>
              {ABILITY_KEYS.map((k) => (
                <option key={k} value={k}>
                  {ABILITY_LABELS[k]}
                </option>
              ))}
            </select>
            <input
              type="number"
              className="narrow"
              value={skillBonus}
              onChange={(e) => setSkillBonus(e.target.value)}
              aria-label="Бонус умения"
            />
            <button type="submit" className="primary" disabled={!skillName.trim()}>
              +
            </button>
          </form>
        )}
        {char.skills.length === 0 ? (
          <p className="muted">Умений нет.</p>
        ) : (
          <div className="skill-groups">
            {([...ABILITY_KEYS, 'none'] as const).map((groupKey) => {
              const groupSkills = char.skills.filter((s) => (s.ability ?? 'none') === groupKey);
              if (groupSkills.length === 0 && !editing) return null;
              const label = groupKey === 'none' ? 'Без характеристики' : ABILITY_LABELS[groupKey];
              return (
                <div key={groupKey} className="skill-group">
                  <div className="skill-group-title">
                    {label}
                    {groupKey !== 'none' && (
                      <span className="mod-badge">
                        {fmtSigned(abilityMod(char.abilities[groupKey].value))}
                      </span>
                    )}
                  </div>
                  <div className="skill-col">
                    {groupSkills.length === 0 ? (
                      <p className="muted small-text">Нет умений</p>
                    ) : (
                      groupSkills.map((s) => (
                        <div key={s.id} className="chip">
                          <span>
                            {s.name} <strong>{fmtSigned(s.bonus)}</strong>
                          </span>
                          {editing && (
                            <>
                              <select
                                className="chip-ability"
                                value={s.ability ?? ''}
                                onChange={(e) =>
                                  update((c) => ({
                                    ...c,
                                    skills: c.skills.map((x) =>
                                      x.id === s.id
                                        ? {
                                            ...x,
                                            ability: (e.target.value || undefined) as AbilityKey | undefined,
                                          }
                                        : x,
                                    ),
                                  }))
                                }
                                aria-label={`Характеристика ${s.name}`}
                              >
                                <option value="">—</option>
                                {ABILITY_KEYS.map((k) => (
                                  <option key={k} value={k}>
                                    {ABILITY_LABELS[k]}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                className="chip-del"
                                onClick={() =>
                                  update((c) => ({ ...c, skills: c.skills.filter((x) => x.id !== s.id) }))
                                }
                                aria-label={`Удалить ${s.name}`}
                              >
                                ✕
                              </button>
                            </>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card">
        <button
          type="button"
          className="collapse-header"
          onClick={() => setFeaturesOpen((v) => !v)}
          aria-expanded={featuresOpen}
        >
          <h2>Навыки</h2>
          <span className="muted">{featuresOpen ? '▾' : '▸'}</span>
        </button>
        {featuresOpen && (
          <>
        {editing && (
          <form onSubmit={addFeature} className="subform">
            <input
              type="text"
              placeholder="Название навыка (например, Мощная атака)"
              value={featName}
              onChange={(e) => setFeatName(e.target.value)}
            />
            <textarea
              rows={3}
              placeholder="Описание"
              value={featDesc}
              onChange={(e) => setFeatDesc(e.target.value)}
            />
            <button type="submit" className="primary" disabled={!featName.trim()}>
              Добавить навык
            </button>
          </form>
        )}
        {char.features.length === 0 ? (
          <p className="muted">Навыков нет.</p>
        ) : (
          <div className="features-grid">
            {char.features.map((f) => (
              <div key={f.id} className="subcard">
                {editing ? (
                  <div className="stack">
                    <div className="row">
                      <input
                        type="text"
                        value={f.name}
                        onChange={(e) =>
                          update((c) => ({
                            ...c,
                            features: c.features.map((x) => (x.id === f.id ? { ...x, name: e.target.value } : x)),
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="danger small"
                        onClick={() => update((c) => ({ ...c, features: c.features.filter((x) => x.id !== f.id) }))}
                      >
                        ✕
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={f.description}
                      onChange={(e) =>
                        update((c) => ({
                          ...c,
                          features: c.features.map((x) => (x.id === f.id ? { ...x, description: e.target.value } : x)),
                        }))
                      }
                    />
                  </div>
                ) : (
                  <>
                    <h3>{f.name}</h3>
                    {f.description && <p className="feat-desc">{f.description}</p>}
                  </>
                )}
              </div>
            ))}
          </div>
        )}
          </>
        )}
      </section>

      <section className="card">
        <h2>Варианты атак</h2>
        {editing && (
          <form onSubmit={addAttack} className="subform">
            <div className="row wrap">
              <input
                type="text"
                placeholder="Название (например, Катана двуручно)"
                value={atkName}
                onChange={(e) => setAtkName(e.target.value)}
              />
              <input
                type="text"
                placeholder="Бонус (например, +12+7)"
                value={atkBonus}
                onChange={(e) => setAtkBonus(e.target.value)}
              />
              <input
                type="text"
                placeholder="Урон (например, 1д10+6)"
                value={atkDamage}
                onChange={(e) => setAtkDamage(e.target.value)}
              />
            </div>
            <input
              type="text"
              placeholder="Заметка (необязательно)"
              value={atkNote}
              onChange={(e) => setAtkNote(e.target.value)}
            />
            <button type="submit" className="primary" disabled={!atkName.trim()}>
              Добавить вариант атаки
            </button>
          </form>
        )}
        {char.attacks.length === 0 ? (
          <p className="muted">Вариантов атак нет.</p>
        ) : (
          <div className="features-grid">
            {char.attacks.map((a) => (
              <div key={a.id} className="subcard">
                {editing ? (
                  <div className="stack">
                    <div className="row">
                      <input
                        type="text"
                        value={a.name}
                        onChange={(e) =>
                          update((c) => ({
                            ...c,
                            attacks: c.attacks.map((x) => (x.id === a.id ? { ...x, name: e.target.value } : x)),
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="danger small"
                        onClick={() => update((c) => ({ ...c, attacks: c.attacks.filter((x) => x.id !== a.id) }))}
                      >
                        ✕
                      </button>
                    </div>
                    <div className="row">
                      <input
                        type="text"
                        placeholder="Бонус атаки"
                        value={a.attackBonus}
                        onChange={(e) =>
                          update((c) => ({
                            ...c,
                            attacks: c.attacks.map((x) => (x.id === a.id ? { ...x, attackBonus: e.target.value } : x)),
                          }))
                        }
                      />
                      <input
                        type="text"
                        placeholder="Урон"
                        value={a.damage}
                        onChange={(e) =>
                          update((c) => ({
                            ...c,
                            attacks: c.attacks.map((x) => (x.id === a.id ? { ...x, damage: e.target.value } : x)),
                          }))
                        }
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Заметка"
                      value={a.note}
                      onChange={(e) =>
                        update((c) => ({
                          ...c,
                          attacks: c.attacks.map((x) => (x.id === a.id ? { ...x, note: e.target.value } : x)),
                        }))
                      }
                    />
                  </div>
                ) : (
                  <>
                    <h3>{a.name}</h3>
                    <p>
                      {a.attackBonus && <strong>Атака: {a.attackBonus} </strong>}
                      {a.damage && <span>Урон: {a.damage}</span>}
                    </p>
                    {a.note && <p className="feat-desc">{a.note}</p>}
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Заметки</h2>
        <textarea
          rows={4}
          value={char.notes}
          readOnly={!editing}
          placeholder="Заметки о персонаже..."
          onChange={(e) => update((c) => ({ ...c, notes: e.target.value }))}
        />
      </section>

      <section className="card">
        <h2>Экспорт и удаление</h2>
        <div className="row wrap">
          <button type="button" className="primary" onClick={() => downloadCharacterJson(char)}>
            Экспорт JSON
          </button>
          <button
            type="button"
            className="danger"
            onClick={() => {
              if (window.confirm(`Удалить персонажа «${char.name}»?`)) {
                onDelete(char.id);
                navigate('/', { replace: true });
              }
            }}
          >
            Удалить персонажа
          </button>
        </div>
      </section>

      {hpModal && (
        <div className="modal-backdrop" onClick={() => setHpModal(null)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()}>
            <h2>{hpModal === 'damage' ? 'Получен урон' : 'Лечение'}</h2>
            <label className="field-label">
              Значение
              <div className="row">
                <button
                  type="button"
                  className="hp-step"
                  aria-label="Уменьшить значение"
                  onClick={() => setHpAmount((v) => Math.max(1, v - 1))}
                >
                  −
                </button>
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  className="hp-modal-input"
                  value={Number.isNaN(hpAmount) ? '' : hpAmount}
                  onChange={(e) => setHpAmount(e.target.value === '' ? Number.NaN : Number(e.target.value))}
                  onBlur={() => {
                    if (!Number.isFinite(hpAmount) || hpAmount < 1) setHpAmount(1);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyHp(hpModal === 'damage' ? -1 : 1);
                  }}
                />
                <button
                  type="button"
                  className="hp-step"
                  aria-label="Увеличить значение"
                  onClick={() => setHpAmount((v) => (Number.isFinite(v) ? v + 1 : 1))}
                >
                  +
                </button>
              </div>
            </label>
            <label className="field-label">
              Причина (необязательное)
              <input
                type="text"
                placeholder="необязательное"
                value={hpReason}
                onChange={(e) => setHpReason(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyHp(hpModal === 'damage' ? -1 : 1);
                }}
              />
            </label>
            <div className="row">
              <button type="button" onClick={() => setHpModal(null)}>
                Отмена
              </button>
              <button
                type="button"
                className={`grow ${hpModal === 'damage' ? 'danger' : 'primary'}`}
                disabled={!Number.isFinite(hpAmount) || hpAmount < 1}
                onClick={() => applyHp(hpModal === 'damage' ? -1 : 1)}
              >
                {hpModal === 'damage' ? 'Нанести урон' : 'Вылечить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
