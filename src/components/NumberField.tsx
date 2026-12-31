import { useEffect, useState } from 'react';

interface Props {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  className?: string;
  ariaLabel?: string;
}

export function NumberField({ value, onChange, min, max, className, ariaLabel }: Props) {
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(String(value));
  }, [value, focused]);

  const clampNum = (n: number) => {
    let v = Math.round(n);
    if (min !== undefined) v = Math.max(min, v);
    if (max !== undefined) v = Math.min(max, v);
    return v;
  };

  return (
    <input
      type="number"
      inputMode="numeric"
      className={className}
      aria-label={ariaLabel}
      value={text}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const raw = e.target.value;
        setText(raw);
        if (raw !== '') {
          const n = Number(raw);
          if (Number.isFinite(n)) onChange(clampNum(n));
        }
      }}
      onBlur={() => {
        setFocused(false);
        const n = text === '' ? value : Number(text);
        const next = Number.isFinite(n) ? clampNum(n) : value;
        setText(String(next));
        onChange(next);
      }}
    />
  );
}
