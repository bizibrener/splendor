export type GemColor = 'diamond' | 'sapphire' | 'emerald' | 'ruby' | 'onyx';
export type TokenColor = GemColor | 'gold';

export type GemCount = Record<GemColor, number>;
export type TokenCount = Record<TokenColor, number>;

export interface Card {
  id: number;
  tier: 1 | 2 | 3;
  gem: GemColor;
  points: number;
  cost: Partial<GemCount>;
}

export interface Noble {
  id: number;
  points: number;
  requirements: Partial<GemCount>;
}

export interface Player {
  id: number;
  name: string;
  isHuman: boolean;
  tokens: TokenCount;
  cards: Card[];
  reserved: Card[];
  nobles: Noble[];
}

export type ActionType = 'take_gems' | 'buy_card' | 'reserve_card';

export interface TakeGemsAction {
  type: 'take_gems';
  gems: Partial<Record<TokenColor, number>>;
}

export interface BuyCardAction {
  type: 'buy_card';
  cardId: number;
  fromReserved: boolean;
}

export interface ReserveCardAction {
  type: 'reserve_card';
  cardId: number;
  fromDeck?: 1 | 2 | 3;
}

export type GameAction = TakeGemsAction | BuyCardAction | ReserveCardAction;

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  tokens: TokenCount;
  tiers: [Card[], Card[], Card[]]; // face-down decks
  board: [Card[], Card[], Card[]]; // face-up cards (4 per tier)
  nobles: Noble[];
  winner: number | null;
  finalRound: boolean;
  finalRoundStartPlayer: number | null;
  log: string[];
}
