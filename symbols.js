/* Bank simbol DSST Trainer. Setiap simbol: { id, render() -> HTML string } */
(function () {
  const svg = (inner) =>
    `<svg viewBox="0 0 48 48" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

  // 1) Geometris abstrak (27 variasi mirip)
  const GEO_INNER = [
    '<line x1="10" y1="36" x2="38" y2="36"/><line x1="24" y1="36" x2="24" y2="12"/><polyline points="16,20 24,12 32,20"/>',
    '<line x1="10" y1="12" x2="38" y2="12"/><line x1="24" y1="12" x2="24" y2="36"/><polyline points="16,28 24,36 32,28"/>',
    '<rect x="12" y="12" width="24" height="24"/><line x1="12" y1="24" x2="36" y2="24"/>',
    '<rect x="12" y="12" width="24" height="24"/><line x1="24" y1="12" x2="24" y2="36"/>',
    '<rect x="12" y="12" width="24" height="24"/><line x1="12" y1="12" x2="36" y2="36"/>',
    '<circle cx="24" cy="24" r="13"/><line x1="24" y1="11" x2="24" y2="37"/>',
    '<circle cx="24" cy="24" r="13"/><line x1="11" y1="24" x2="37" y2="24"/>',
    '<circle cx="24" cy="24" r="13"/><circle cx="24" cy="24" r="3" fill="currentColor"/>',
    '<polyline points="12,14 24,34 36,14"/><line x1="12" y1="34" x2="36" y2="34"/>',
    '<polyline points="12,34 24,14 36,34"/><line x1="12" y1="14" x2="36" y2="14"/>',
    '<polyline points="14,12 34,24 14,36"/><line x1="34" y1="12" x2="34" y2="36"/>',
    '<polyline points="34,12 14,24 34,36"/><line x1="14" y1="12" x2="14" y2="36"/>',
    '<line x1="12" y1="18" x2="36" y2="18"/><line x1="12" y1="30" x2="36" y2="30"/><line x1="24" y1="10" x2="24" y2="38"/>',
    '<line x1="18" y1="12" x2="18" y2="36"/><line x1="30" y1="12" x2="30" y2="36"/><line x1="10" y1="24" x2="38" y2="24"/>',
    '<polyline points="12,14 12,34 36,34"/><circle cx="26" cy="22" r="4"/>',
    '<polyline points="36,14 36,34 12,34"/><circle cx="22" cy="22" r="4"/>',
    '<polyline points="12,34 12,14 36,14"/><circle cx="26" cy="26" r="4"/>',
    '<polygon points="24,10 38,24 24,38 10,24"/><line x1="17" y1="24" x2="31" y2="24"/>',
    '<polygon points="24,10 38,24 24,38 10,24"/><line x1="24" y1="17" x2="24" y2="31"/>',
    '<path d="M12,32 A12,12 0 0,1 36,32"/><line x1="24" y1="20" x2="24" y2="36"/>',
    '<path d="M12,16 A12,12 0 0,0 36,16"/><line x1="24" y1="12" x2="24" y2="28"/>',
    '<line x1="12" y1="12" x2="36" y2="36"/><line x1="36" y1="12" x2="12" y2="36"/><circle cx="24" cy="11" r="2.5" fill="currentColor"/>',
    '<line x1="12" y1="12" x2="36" y2="36"/><line x1="36" y1="12" x2="12" y2="36"/><circle cx="24" cy="37" r="2.5" fill="currentColor"/>',
    '<polyline points="12,24 20,14 28,34 36,24"/>',
    '<polyline points="12,24 20,34 28,14 36,24"/>',
    '<rect x="14" y="14" width="20" height="20" rx="5"/><line x1="10" y1="24" x2="14" y2="24"/><line x1="34" y1="24" x2="38" y2="24"/>',
    '<rect x="14" y="14" width="20" height="20" rx="5"/><line x1="24" y1="10" x2="24" y2="14"/><line x1="24" y1="34" x2="24" y2="38"/>'
  ];
  const geometric = GEO_INNER.map((inner, i) => ({ id: `g${i + 1}`, render: () => svg(inner) }));

  // 2) Karakter Yunani & teknis
  const UNI = ["Ω", "Ψ", "Φ", "Σ", "Δ", "Λ", "Θ", "Ξ", "Π", "⌘", "✦", "◈",
    "❖", "⬡", "⊕", "⊗", "⧖", "⟁", "⋈", "⍟", "⎈", "⎊", "⏣", "⎔"];
  const unicode = UNI.map((ch, i) => ({ id: `u${i + 1}`, render: () => `<span class="char-sym">${ch}</span>` }));

  // 3) Bentuk berwarna (8 bentuk x 6 warna = 48 kombinasi)
  const SHAPES = {
    circle: (c) => `<circle cx="24" cy="24" r="13" fill="${c}" stroke="none"/>`,
    square: (c) => `<rect x="11" y="11" width="26" height="26" rx="3" fill="${c}" stroke="none"/>`,
    triangle: (c) => `<polygon points="24,9 39,36 9,36" fill="${c}" stroke="none"/>`,
    diamond: (c) => `<polygon points="24,7 41,24 24,41 7,24" fill="${c}" stroke="none"/>`,
    hexagon: (c) => `<polygon points="24,8 38,16 38,32 24,40 10,32 10,16" fill="${c}" stroke="none"/>`,
    star: (c) => `<polygon points="24,8 28.5,19 40,19.5 31,27 34,38.5 24,32 14,38.5 17,27 8,19.5 19.5,19" fill="${c}" stroke="none"/>`,
    plus: (c) => `<polygon points="19,9 29,9 29,19 39,19 39,29 29,29 29,39 19,39 19,29 9,29 9,19 19,19" fill="${c}" stroke="none"/>`,
    pentagon: (c) => `<polygon points="24,8 39,19 33,37 15,37 9,19" fill="${c}" stroke="none"/>`
  };
  const COLORS = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#a855f7", "#ec4899"];
  const colored = [];
  Object.keys(SHAPES).forEach((shape) => {
    COLORS.forEach((color, ci) => {
      colored.push({ id: `c-${shape}-${ci}`, render: () => svg(SHAPES[shape](color)) });
    });
  });

  // 4) Emoji
  const EMOJI = ["🍎", "🍋", "🍇", "🐙", "🦊", "🐢", "🌵", "🚀", "⚡", "🎲", "🔔", "🧩",
    "🍄", "🐝", "🌙", "⭐", "🔥", "💎", "🎈", "🧲", "🪐", "🦋", "🍉", "🥑"];
  const emoji = EMOJI.map((ch, i) => ({ id: `e${i + 1}`, render: () => `<span class="char-sym emoji">${ch}</span>` }));

  // 5) Pola titik 3x3
  const MASKS = [273, 84, 170, 325, 448, 56, 7, 292, 146, 73, 408, 240,
    51, 92, 164, 297, 140, 419, 133, 330, 201, 392, 37, 266];
  const dots = MASKS.map((mask, i) => ({
    id: `d${i + 1}`,
    render: () => {
      let inner = "";
      for (let b = 0; b < 9; b++) {
        if (mask & (1 << b)) {
          const cx = 14 + (b % 3) * 10;
          const cy = 14 + Math.floor(b / 3) * 10;
          inner += `<circle cx="${cx}" cy="${cy}" r="3.4" fill="currentColor" stroke="none"/>`;
        }
      }
      return svg(inner);
    }
  }));

  // 6) Campuran semua bank
  const mixed = [].concat(geometric, unicode, colored, emoji, dots);

  window.DSST_BANKS = { geometric, unicode, colored, emoji, dots, mixed };
})();
