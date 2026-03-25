import type { Card, Noble } from './types';

let nextId = 1;
function card(tier: 1 | 2 | 3, gem: Card['gem'], points: number, cost: Card['cost']): Card {
  return { id: nextId++, tier, gem, points, cost };
}

// ===== TIER 1 (40 cards) =====
export const tier1Cards: Card[] = [
  // Diamond (white) - 8 cards
  card(1, 'diamond', 0, { sapphire: 1, onyx: 1, emerald: 1, ruby: 1 }),
  card(1, 'diamond', 0, { sapphire: 1, onyx: 2 }),
  card(1, 'diamond', 0, { sapphire: 2, onyx: 2 }),
  card(1, 'diamond', 0, { sapphire: 2, emerald: 2, ruby: 1 }),
  card(1, 'diamond', 0, { ruby: 2, onyx: 1 }),
  card(1, 'diamond', 0, { sapphire: 3 }),
  card(1, 'diamond', 0, { emerald: 2, ruby: 1 }),
  card(1, 'diamond', 1, { emerald: 4 }),

  // Sapphire (blue) - 8 cards
  card(1, 'sapphire', 0, { diamond: 1, emerald: 1, ruby: 1, onyx: 1 }),
  card(1, 'sapphire', 0, { diamond: 1, onyx: 2 }),
  card(1, 'sapphire', 0, { emerald: 2, onyx: 2 }),
  card(1, 'sapphire', 0, { diamond: 1, emerald: 2, ruby: 2 }),
  card(1, 'sapphire', 0, { onyx: 2, emerald: 1 }),
  card(1, 'sapphire', 0, { onyx: 3 }),
  card(1, 'sapphire', 0, { diamond: 2, onyx: 1 }),
  card(1, 'sapphire', 1, { ruby: 4 }),

  // Emerald (green) - 8 cards
  card(1, 'emerald', 0, { diamond: 1, sapphire: 1, ruby: 1, onyx: 1 }),
  card(1, 'emerald', 0, { diamond: 2, sapphire: 1 }),
  card(1, 'emerald', 0, { sapphire: 2, ruby: 2 }),
  card(1, 'emerald', 0, { diamond: 2, sapphire: 1, onyx: 2 }),
  card(1, 'emerald', 0, { ruby: 1, onyx: 2 }),
  card(1, 'emerald', 0, { ruby: 3 }),
  card(1, 'emerald', 0, { diamond: 1, sapphire: 2 }),
  card(1, 'emerald', 1, { onyx: 4 }),

  // Ruby (red) - 8 cards
  card(1, 'ruby', 0, { diamond: 1, sapphire: 1, emerald: 1, onyx: 1 }),
  card(1, 'ruby', 0, { diamond: 2, ruby: 2 }),
  card(1, 'ruby', 0, { diamond: 2, emerald: 1 }),
  card(1, 'ruby', 0, { diamond: 1, onyx: 1, sapphire: 1, emerald: 1 }),
  card(1, 'ruby', 0, { diamond: 2, emerald: 1, onyx: 2 }),
  card(1, 'ruby', 0, { diamond: 3 }),
  card(1, 'ruby', 0, { emerald: 2, onyx: 1 }),
  card(1, 'ruby', 1, { diamond: 4 }),

  // Onyx (black) - 8 cards
  card(1, 'onyx', 0, { diamond: 1, sapphire: 1, emerald: 1, ruby: 1 }),
  card(1, 'onyx', 0, { emerald: 2, ruby: 1 }),
  card(1, 'onyx', 0, { diamond: 2, ruby: 2 }),
  card(1, 'onyx', 0, { emerald: 1, ruby: 2, onyx: 2 }),
  card(1, 'onyx', 0, { diamond: 1, sapphire: 2 }),
  card(1, 'onyx', 0, { emerald: 3 }),
  card(1, 'onyx', 0, { sapphire: 1, emerald: 1, ruby: 1, onyx: 1 }),
  card(1, 'onyx', 1, { sapphire: 4 }),
];

// ===== TIER 2 (30 cards) =====
export const tier2Cards: Card[] = [
  // Diamond (white) - 6 cards
  card(2, 'diamond', 1, { emerald: 3, ruby: 2, onyx: 2 }),
  card(2, 'diamond', 1, { emerald: 2, ruby: 3, onyx: 3 }),
  card(2, 'diamond', 2, { ruby: 5 }),
  card(2, 'diamond', 2, { ruby: 5, onyx: 3 }),
  card(2, 'diamond', 2, { ruby: 1, emerald: 4, sapphire: 2 }),
  card(2, 'diamond', 3, { diamond: 6 }),

  // Sapphire (blue) - 6 cards
  card(2, 'sapphire', 1, { sapphire: 2, emerald: 2, ruby: 3 }),
  card(2, 'sapphire', 1, { sapphire: 2, emerald: 3, onyx: 3 }),
  card(2, 'sapphire', 2, { sapphire: 5 }),
  card(2, 'sapphire', 2, { diamond: 5, sapphire: 3 }),
  card(2, 'sapphire', 2, { diamond: 2, ruby: 1, onyx: 4 }),
  card(2, 'sapphire', 3, { sapphire: 6 }),

  // Emerald (green) - 6 cards
  card(2, 'emerald', 1, { diamond: 3, emerald: 2, ruby: 3 }),
  card(2, 'emerald', 1, { diamond: 2, sapphire: 3, onyx: 2 }),
  card(2, 'emerald', 2, { emerald: 5 }),
  card(2, 'emerald', 2, { emerald: 5, sapphire: 3 }),
  card(2, 'emerald', 2, { diamond: 4, sapphire: 2, onyx: 1 }),
  card(2, 'emerald', 3, { emerald: 6 }),

  // Ruby (red) - 6 cards
  card(2, 'ruby', 1, { diamond: 2, ruby: 2, onyx: 3 }),
  card(2, 'ruby', 1, { diamond: 3, sapphire: 3, emerald: 2 }),
  card(2, 'ruby', 2, { onyx: 5 }),
  card(2, 'ruby', 2, { diamond: 3, onyx: 5 }),
  card(2, 'ruby', 2, { sapphire: 1, emerald: 2, onyx: 4 }),
  card(2, 'ruby', 3, { ruby: 6 }),

  // Onyx (black) - 6 cards
  card(2, 'onyx', 1, { diamond: 3, sapphire: 2, emerald: 2 }),
  card(2, 'onyx', 1, { diamond: 3, sapphire: 3, ruby: 2 }),
  card(2, 'onyx', 2, { diamond: 5 }),
  card(2, 'onyx', 2, { emerald: 5, ruby: 3 }),
  card(2, 'onyx', 2, { diamond: 1, sapphire: 4, emerald: 2 }),
  card(2, 'onyx', 3, { onyx: 6 }),
];

// ===== TIER 3 (20 cards) =====
export const tier3Cards: Card[] = [
  // Diamond (white) - 4 cards
  card(3, 'diamond', 3, { diamond: 3, sapphire: 3, emerald: 5, onyx: 3 }),
  card(3, 'diamond', 4, { diamond: 3, ruby: 3, onyx: 6 }),
  card(3, 'diamond', 4, { onyx: 7 }),
  card(3, 'diamond', 5, { diamond: 3, onyx: 7 }),

  // Sapphire (blue) - 4 cards
  card(3, 'sapphire', 3, { diamond: 3, emerald: 3, ruby: 3, onyx: 5 }),
  card(3, 'sapphire', 4, { diamond: 6, sapphire: 3, onyx: 3 }),
  card(3, 'sapphire', 4, { diamond: 7 }),
  card(3, 'sapphire', 5, { diamond: 7, sapphire: 3 }),

  // Emerald (green) - 4 cards
  card(3, 'emerald', 3, { diamond: 5, sapphire: 3, ruby: 3, onyx: 3 }),
  card(3, 'emerald', 4, { diamond: 3, sapphire: 6, emerald: 3 }),
  card(3, 'emerald', 4, { sapphire: 7 }),
  card(3, 'emerald', 5, { sapphire: 7, emerald: 3 }),

  // Ruby (red) - 4 cards
  card(3, 'ruby', 3, { diamond: 3, sapphire: 5, emerald: 3, ruby: 3 }),
  card(3, 'ruby', 4, { sapphire: 3, emerald: 6, ruby: 3 }),
  card(3, 'ruby', 4, { emerald: 7 }),
  card(3, 'ruby', 5, { emerald: 7, ruby: 3 }),

  // Onyx (black) - 4 cards
  card(3, 'onyx', 3, { diamond: 3, sapphire: 3, emerald: 3, ruby: 5 }),
  card(3, 'onyx', 4, { emerald: 3, ruby: 6, onyx: 3 }),
  card(3, 'onyx', 4, { ruby: 7 }),
  card(3, 'onyx', 5, { ruby: 7, onyx: 3 }),
];

// ===== NOBLES (10 tiles) =====
let nobleId = 1;
export const allNobles: Noble[] = [
  { id: nobleId++, points: 3, requirements: { diamond: 4, sapphire: 4 } },
  { id: nobleId++, points: 3, requirements: { diamond: 4, onyx: 4 } },
  { id: nobleId++, points: 3, requirements: { sapphire: 4, emerald: 4 } },
  { id: nobleId++, points: 3, requirements: { emerald: 4, ruby: 4 } },
  { id: nobleId++, points: 3, requirements: { ruby: 4, onyx: 4 } },
  { id: nobleId++, points: 3, requirements: { diamond: 3, sapphire: 3, emerald: 3 } },
  { id: nobleId++, points: 3, requirements: { diamond: 3, sapphire: 3, onyx: 3 } },
  { id: nobleId++, points: 3, requirements: { sapphire: 3, emerald: 3, ruby: 3 } },
  { id: nobleId++, points: 3, requirements: { diamond: 3, emerald: 3, ruby: 3 } },
  { id: nobleId++, points: 3, requirements: { emerald: 3, ruby: 3, onyx: 3 } },
];
