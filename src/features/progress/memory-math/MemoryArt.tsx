import './memoryArt.css';

export function MemoryArt() {
  return (
    <div className="memory-orbit" aria-hidden="true">
      <svg viewBox="0 0 300 160" fill="none">
        <g strokeWidth="1.2">
          <ellipse cx="150" cy="80" rx="127" ry="41" transform="rotate(-19 150 80)" stroke="#67e8f9" opacity=".55" />
          <ellipse cx="150" cy="80" rx="120" ry="48" transform="rotate(21 150 80)" stroke="#c4b5fd" strokeDasharray="3 6" opacity=".7" />
          <ellipse cx="150" cy="80" rx="72" ry="72" stroke="#a5b4fc" opacity=".22" />
        </g>
        {[[57, 41], [227, 20], [254, 108], [87, 131], [195, 144]].map(([x, y], i) => (
          <path key={x} transform={`translate(${x} ${y}) scale(${i % 2 ? .55 : 1})`}
            d="M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10" fill={i % 2 ? '#fff' : '#fde68a'} />
        ))}
        <g fill="#67e8f9">
          <circle cx="34" cy="121" r="4" /><circle cx="270" cy="39" r="4" />
          <circle cx="87" cy="16" r="2" /><circle cx="222" cy="119" r="2" />
        </g>
      </svg>
      <div className="memory-cube">
        {['×', '√', 'n³', '÷', 'n²', '+'].map((symbol, i) => (
          <span key={symbol} style={{ transform: (i < 4 ? `rotateY(${i * 90}deg)` : `rotateX(${i === 4 ? 90 : -90}deg)`) + ' translateZ(.5em)' }}>
            <b>{symbol}</b>
          </span>
        ))}
      </div>
    </div>
  );
}
