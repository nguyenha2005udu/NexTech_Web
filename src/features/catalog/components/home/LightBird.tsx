// Chim Lạc bằng dải sáng bay ngang mặt trống (trang trí, vẽ riêng cho NexTech).
export function LightBird({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1060 420" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="bird-tail" x1="0" x2="1">
          <stop offset="0" stopColor="#ff8a1f" stopOpacity="0" />
          <stop offset=".35" stopColor="#ff9a24" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffe9a6" stopOpacity=".95" />
        </linearGradient>
        <linearGradient id="bird-body" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ff9d00" stopOpacity=".15" />
          <stop offset=".45" stopColor="#ffc23d" stopOpacity=".9" />
          <stop offset="1" stopColor="#fff6cf" />
        </linearGradient>
        <linearGradient id="bird-wing" x1="0" y1="1" x2=".6" y2="0">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#ff9410" stopOpacity=".25" />
        </linearGradient>
        <radialGradient id="bird-spark">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".25" stopColor="#ffe48f" stopOpacity=".8" />
          <stop offset="1" stopColor="#ffb52e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M10 222C210 322 430 336 640 254C770 204 870 152 1040 120C900 192 760 266 600 312C400 366 170 336 10 222Z" fill="url(#bird-tail)" opacity=".7" />
      <path d="M220 96C320 206 470 262 650 232C790 208 890 150 1040 120C880 134 770 148 690 202C560 252 350 226 220 96Z" fill="url(#bird-tail)" opacity=".75" />
      <path d="M190 176C330 246 500 272 660 240" fill="none" stroke="#ffd27a" strokeOpacity=".7" strokeWidth="1.5" />
      <path d="M500 400C640 330 820 226 1040 120L772 112L706 170C760 166 800 172 826 182C740 240 620 320 500 400Z" fill="url(#bird-body)" />
      <path d="M706 170L772 112L1040 120L846 152Z" fill="#ffb31a" opacity=".85" />
      <path d="M706 170C640 220 560 236 470 232" fill="none" stroke="#7fe9e0" strokeOpacity=".8" strokeWidth="2.5" />
      <path d="M840 148C930 130 980 74 996 0C1006 78 960 138 884 148Z" fill="url(#bird-wing)" />
      <path d="M866 146C962 124 1016 66 1030 8C1040 76 996 132 912 144Z" fill="url(#bird-wing)" />
      <path d="M892 142C986 124 1040 76 1058 24C1062 82 1020 128 938 138Z" fill="url(#bird-wing)" />
      <circle cx="872" cy="152" r="62" fill="url(#bird-spark)" />
      <path d="M872 100L877 147L924 152L877 157L872 204L867 157L820 152L867 147Z" fill="#fff" />
    </svg>
  );
}
