export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export const ABILITY_KEYS: AbilityKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const ABILITY_LABELS: Record<AbilityKey, string> = {
  str: 'Сила',
  dex: 'Ловкость',
  con: 'Телосложение',
  int: 'Интеллект',
  wis: 'Мудрость',
  cha: 'Харизма',
};

export interface AbilityState {
  value: number;
}

export interface WeaponDamage {
  count: number;
  die: number;
  bonus: number;
}

export interface Item {
  id: string;
  name: string;
  quantity: number;
  note: string;
  isWeapon: boolean;
  damage: WeaponDamage;
}

export interface SkillEntry {
  id: string;
  name: string;
  bonus: number;
  ability?: AbilityKey;
}

export interface FeatureEntry {
  id: string;
  name: string;
  description: string;
}

export interface AttackVariant {
  id: string;
  name: string;
  attackBonus: string;
  damage: string;
  note: string;
}

export interface HpLogEntry {
  id: string;
  delta: number;
  after: number;
  comment: string;
  time: string;
}

export interface Character {
  id: string;
  name: string;
  charClass: string;
  level: number;
  ac: number;
  notes: string;
  hpCurrent: number;
  hpMax: number;
  hpLog: HpLogEntry[];
  abilities: Record<AbilityKey, AbilityState>;
  items: Item[];
  skills: SkillEntry[];
  features: FeatureEntry[];
  attacks: AttackVariant[];
}

export function uid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

export function fmtSigned(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

export function createCharacter(name: string, hpMax = 10): Character {
  const abilities = Object.fromEntries(
    ABILITY_KEYS.map((k) => [k, { value: 10 }]),
  ) as Record<AbilityKey, AbilityState>;
  return {
    id: uid(),
    name: name.trim(),
    charClass: '',
    level: 1,
    ac: 10,
    notes: '',
    hpCurrent: hpMax,
    hpMax,
    hpLog: [],
    abilities,
    items: [],
    skills: [],
    features: [],
    attacks: [],
  };
}

function toNum(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function normalizeCharacter(raw: unknown): Character {
  if (!raw || typeof raw !== 'object') {
    throw new Error('JSON не является объектом персонажа');
  }
  const r = raw as Record<string, unknown>;
  if (typeof r.name !== 'string' || !r.name.trim()) {
    throw new Error('В JSON отсутствует непустое поле name');
  }
  const rawAb = (r.abilities ?? {}) as Record<string, Partial<AbilityState> | undefined>;
  const abilities = Object.fromEntries(
    ABILITY_KEYS.map((k) => [
      k,
      {
        value: Math.trunc(toNum(rawAb[k]?.value, 10)),
      },
    ]),
  ) as Record<AbilityKey, AbilityState>;

  const items: Item[] = Array.isArray(r.items)
    ? r.items
        .filter((it): it is Record<string, unknown> => !!it && typeof it === 'object')
        .map((it) => {
          const dmg = (it.damage ?? {}) as Record<string, unknown>;
          return {
            id: typeof it.id === 'string' ? it.id : uid(),
            name: String(it.name ?? 'Предмет'),
            quantity: Math.max(1, Math.trunc(toNum(it.quantity, 1))),
            note: String(it.note ?? ''),
            isWeapon: Boolean(it.isWeapon),
            damage: {
              count: Math.max(1, Math.trunc(toNum(dmg.count, 1))),
              die: [4, 6, 8, 10, 12, 20].includes(Number(dmg.die)) ? Number(dmg.die) : 6,
              bonus: Math.trunc(toNum(dmg.bonus, 0)),
            },
          };
        })
    : [];

  const skills: SkillEntry[] = Array.isArray(r.skills)
    ? r.skills
        .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
        .map((s) => ({
          id: typeof s.id === 'string' ? s.id : uid(),
          name: String(s.name ?? ''),
          bonus: toNum(s.bonus, 0),
          ...(ABILITY_KEYS.includes(s.ability as AbilityKey) ? { ability: s.ability as AbilityKey } : {}),
        }))
        .filter((s) => s.name)
    : [];

  const features: FeatureEntry[] = Array.isArray(r.features)
    ? r.features
        .filter((f): f is Record<string, unknown> => !!f && typeof f === 'object')
        .map((f) => ({
          id: typeof f.id === 'string' ? f.id : uid(),
          name: String(f.name ?? ''),
          description: String(f.description ?? ''),
        }))
        .filter((f) => f.name)
    : [];

  const attacks: AttackVariant[] = Array.isArray(r.attacks)
    ? r.attacks
        .filter((a): a is Record<string, unknown> => !!a && typeof a === 'object')
        .map((a) => ({
          id: typeof a.id === 'string' ? a.id : uid(),
          name: String(a.name ?? ''),
          attackBonus: String(a.attackBonus ?? ''),
          damage: String(a.damage ?? ''),
          note: String(a.note ?? ''),
        }))
        .filter((a) => a.name)
    : [];

  const hpMax = Math.max(1, Math.trunc(toNum(r.hpMax, 10)));
  const hpCurrent = Math.min(hpMax, Math.max(0, Math.trunc(toNum(r.hpCurrent, hpMax))));

  const hpLog: HpLogEntry[] = Array.isArray(r.hpLog)
    ? r.hpLog
        .filter((l): l is Record<string, unknown> => !!l && typeof l === 'object')
        .map((l) => ({
          id: typeof l.id === 'string' ? l.id : uid(),
          delta: toNum(l.delta, 0),
          after: Math.trunc(toNum(l.after, hpCurrent)),
          comment: String(l.comment ?? ''),
          time: String(l.time ?? ''),
        }))
    : [];

  return {
    id: typeof r.id === 'string' && r.id ? r.id : uid(),
    name: r.name.trim(),
    charClass: String(r.charClass ?? ''),
    level: Math.max(1, Math.trunc(toNum(r.level, 1))),
    ac: Math.trunc(toNum(r.ac, 10)),
    notes: String(r.notes ?? ''),
    hpCurrent,
    hpMax,
    hpLog,
    abilities,
    items,
    skills,
    features,
    attacks,
  };
}
