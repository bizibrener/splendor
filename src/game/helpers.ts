import type { GemColor, GemCount, TokenColor, TokenCount, Player, Card } from '../data/types';

export const GEM_COLORS: GemColor[] = ['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'];
export const TOKEN_COLORS: TokenColor[] = [...GEM_COLORS, 'gold'];

export function emptyGemCount(): GemCount {
  return { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0 };
}

export function emptyTokenCount(): TokenCount {
  return { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 };
}

export function totalTokens(tokens: TokenCount): number {
  return TOKEN_COLORS.reduce((sum, c) => sum + tokens[c], 0);
}

export function getPlayerBonuses(player: Player): GemCount {
  const bonuses = emptyGemCount();
  for (const card of player.cards) {
    bonuses[card.gem]++;
  }
  return bonuses;
}

export function getPlayerPoints(player: Player): number {
  const cardPoints = player.cards.reduce((sum, c) => sum + c.points, 0);
  const noblePoints = player.nobles.reduce((sum, n) => sum + n.points, 0);
  return cardPoints + noblePoints;
}

export function canAffordCard(player: Player, card: Card): boolean {
  const bonuses = getPlayerBonuses(player);
  let goldNeeded = 0;
  for (const gem of GEM_COLORS) {
    const cost = card.cost[gem] || 0;
    const discount = bonuses[gem];
    const remaining = Math.max(0, cost - discount);
    const deficit = Math.max(0, remaining - player.tokens[gem]);
    goldNeeded += deficit;
  }
  return goldNeeded <= player.tokens.gold;
}

export function getPayment(player: Player, card: Card): TokenCount {
  const bonuses = getPlayerBonuses(player);
  const payment = emptyTokenCount();
  let goldUsed = 0;

  for (const gem of GEM_COLORS) {
    const cost = card.cost[gem] || 0;
    const discount = bonuses[gem];
    const remaining = Math.max(0, cost - discount);
    const fromTokens = Math.min(remaining, player.tokens[gem]);
    payment[gem] = fromTokens;
    goldUsed += remaining - fromTokens;
  }
  payment.gold = goldUsed;
  return payment;
}

export function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
