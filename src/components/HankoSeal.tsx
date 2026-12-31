interface Props {
  size?: number;
}

export function HankoSeal({ size = 36 }: Props) {
  return (
    <span className="hanko-seal" aria-hidden="true" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width="100%" height="100%" focusable="false">
        <rect x="2" y="2" width="96" height="96" rx="5" fill="var(--accent)" />
        <rect
          x="8"
          y="8"
          width="84"
          height="84"
          rx="2"
          fill="none"
          stroke="var(--accent-contrast)"
          strokeWidth="3"
          opacity="0.88"
        />
        <g transform="translate(10.998 77.803) scale(0.30002 -0.30002)">
          <path d="M213 10Q217 6 219 13L223 32L243 21L238 -3Q230 -35 198 -9Q155 35 154 127L17 123V145L152 148L150 206H171Q182 205 173 199L174 149L240 152V130L176 128Q179 43 213 10ZM204 156Q194 169 180 182L199 196Q211 188 224 171ZM44 168V190H130V168ZM30 -18 21 9 43 11V103H62Q70 102 63 97V14L87 18V117H106Q114 116 107 111V85H146V66H107V22L156 32V12L35 -15Q34 -22 30 -18Z" fill="var(--accent-contrast)" />
        </g>
      </svg>
    </span>
  );
}
