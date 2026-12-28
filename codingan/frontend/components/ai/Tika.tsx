/** Maskot asisten: selembar tiket yang punya wajah. */
export default function Tika({ className, kedip = false }: { className?: string; kedip?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden focusable="false">
      <g transform="rotate(-7 24 24)">
        <path
          d="M8 10h32a4 4 0 0 1 4 4v5.5a4.5 4.5 0 0 0 0 9V34a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-5.5a4.5 4.5 0 0 0 0-9V14a4 4 0 0 1 4-4Z"
          fill="#EAAA00"
          stroke="#3A0F34"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M35 13.5v21" stroke="#3A0F34" strokeWidth="2" strokeDasharray="2.5 3" strokeLinecap="round" />
        {[15, 26].map((x) => (
          <ellipse key={x} cx={x} cy="21.5" rx="2.4" ry="3" fill="#3A0F34">
            {kedip && <animate attributeName="ry" values="3;3;0.3;3" keyTimes="0;0.92;0.96;1" dur="4s" repeatCount="indefinite" />}
          </ellipse>
        ))}
        <path d="M16.5 28.5q4 4 8 0" fill="none" stroke="#3A0F34" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="11.5" cy="27.5" r="2" fill="#E2603F" opacity="0.55" />
        <circle cx="29.5" cy="27.5" r="2" fill="#E2603F" opacity="0.55" />
      </g>
    </svg>
  );
}
