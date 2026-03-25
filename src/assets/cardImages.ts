import type { GemColor } from '../data/types';

import diamondT1 from './cards/diamond/tier1.png';
import diamondT2 from './cards/diamond/tier2.png';
import diamondT3a from './cards/diamond/tier3a.png';
import diamondT3b from './cards/diamond/tier3b.png';

import sapphireT1 from './cards/sapphire/tier1.png';
import sapphireT2 from './cards/sapphire/tier2.png';
import sapphireT3 from './cards/sapphire/tier3.png';

import rubyT1 from './cards/ruby/tier1.png';
import rubyT2 from './cards/ruby/tier2.png';
import rubyT3 from './cards/ruby/tier3.png';

import onyxT1 from './cards/onyx/tier1.png';
import onyxT2 from './cards/onyx/tier2.png';
import onyxT3 from './cards/onyx/tier3.png';

import emeraldT1 from './cards/emerald/tier1.png';
import emeraldT2 from './cards/emerald/tier2.png';
import emeraldT3 from './cards/emerald/tier3.png';

import deckBack1 from './cards/backs/tier1.png';
import deckBack2 from './cards/backs/tier2.png';
import deckBack3 from './cards/backs/tier3.png';

type TierImages = {
  1: string[];
  2: string[];
  3: string[];
};

const cardImages: Partial<Record<GemColor, TierImages>> = {
  diamond: {
    1: [diamondT1],
    2: [diamondT2],
    3: [diamondT3a, diamondT3b],
  },
  sapphire: {
    1: [sapphireT1],
    2: [sapphireT2],
    3: [sapphireT3],
  },
  ruby: {
    1: [rubyT1],
    2: [rubyT2],
    3: [rubyT3],
  },
  onyx: {
    1: [onyxT1],
    2: [onyxT2],
    3: [onyxT3],
  },
  emerald: {
    1: [emeraldT1],
    2: [emeraldT2],
    3: [emeraldT3],
  },
};

export function getCardImage(gem: GemColor, tier: 1 | 2 | 3, cardId: number): string | null {
  const gemImages = cardImages[gem];
  if (!gemImages) return null;
  const tierImgs = gemImages[tier];
  if (!tierImgs || tierImgs.length === 0) return null;
  return tierImgs[cardId % tierImgs.length];
}

const deckBacks: Record<1 | 2 | 3, string> = {
  1: deckBack1,
  2: deckBack2,
  3: deckBack3,
};

export function getDeckBack(tier: 1 | 2 | 3): string {
  return deckBacks[tier];
}
