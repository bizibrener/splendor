import type { GameState, GameAction, Card, GemColor } from '../data/types';
import { getPossibleActions } from '../game/engine';
import { GEM_COLORS, getPlayerBonuses, getPlayerPoints, canAffordCard } from '../game/helpers';

function cardEfficiency(player: GameState['players'][0], card: Card): number {
  const bonuses = getPlayerBonuses(player);
  let effectiveCost = 0;
  for (const gem of GEM_COLORS) {
    effectiveCost += Math.max(0, (card.cost[gem] || 0) - bonuses[gem]);
  }
  const pointValue = card.points * 3;

  // Bonus for cards that help toward nobles
  const gemBonus = 1;

  return pointValue + gemBonus - effectiveCost * 0.5;
}

function findTargetCard(state: GameState): Card | null {
  const player = state.players[state.currentPlayerIndex];
  let best: Card | null = null;
  let bestScore = -Infinity;

  const allVisible = [...state.board[0], ...state.board[1], ...state.board[2], ...player.reserved];
  for (const card of allVisible) {
    const score = cardEfficiency(player, card);
    if (score > bestScore) {
      bestScore = score;
      best = card;
    }
  }
  return best;
}

function gemsNeededForCard(player: GameState['players'][0], card: Card): Partial<Record<GemColor, number>> {
  const bonuses = getPlayerBonuses(player);
  const needed: Partial<Record<GemColor, number>> = {};
  for (const gem of GEM_COLORS) {
    const cost = (card.cost[gem] || 0) - bonuses[gem] - player.tokens[gem];
    if (cost > 0) needed[gem] = cost;
  }
  return needed;
}

export function chooseAction(state: GameState): GameAction {
  const actions = getPossibleActions(state);
  if (actions.length === 0) {
    throw new Error('No actions available');
  }

  const player = state.players[state.currentPlayerIndex];
  const points = getPlayerPoints(player);

  // Priority 1: Buy the highest-value card we can afford
  const buyActions = actions.filter(a => a.type === 'buy_card');
  if (buyActions.length > 0) {
    let bestBuy: GameAction = buyActions[0];
    let bestScore = -Infinity;

    for (const action of buyActions) {
      if (action.type !== 'buy_card') continue;
      const card = action.fromReserved
        ? player.reserved.find(c => c.id === action.cardId)!
        : [...state.board[0], ...state.board[1], ...state.board[2]].find(c => c.id === action.cardId)!;

      const score = card.points * 10 + cardEfficiency(player, card);
      // Strongly prefer buying if it gets us to 15
      if (points + card.points >= 15) return action;
      if (score > bestScore) {
        bestScore = score;
        bestBuy = action;
      }
    }

    // Buy if card gives points or if we have plenty of gems
    const bestCard = bestBuy.type === 'buy_card'
      ? (bestBuy.fromReserved
          ? player.reserved.find(c => c.id === bestBuy.cardId)
          : [...state.board[0], ...state.board[1], ...state.board[2]].find(c => c.id === bestBuy.cardId))
      : null;

    if (bestCard && (bestCard.points > 0 || buyActions.length >= 2)) {
      return bestBuy;
    }
    // Even 0-point cards are worth buying for the engine
    if (bestCard) return bestBuy;
  }

  // Priority 2: Take gems toward a target card
  const target = findTargetCard(state);
  if (target) {
    const needed = gemsNeededForCard(player, target);
    const neededColors = GEM_COLORS.filter(c => (needed[c] || 0) > 0);

    // Try take 3 different needed gems
    const takeThreeActions = actions.filter(a => {
      if (a.type !== 'take_gems') return false;
      const colors = GEM_COLORS.filter(c => (a.gems[c] || 0) > 0);
      return colors.length === 3;
    });

    if (takeThreeActions.length > 0) {
      // Pick the take-3 action that overlaps most with needed gems
      let bestTake = takeThreeActions[0];
      let bestOverlap = 0;
      for (const action of takeThreeActions) {
        if (action.type !== 'take_gems') continue;
        const colors = GEM_COLORS.filter(c => (action.gems[c] || 0) > 0);
        const overlap = colors.filter(c => neededColors.includes(c)).length;
        if (overlap > bestOverlap) {
          bestOverlap = overlap;
          bestTake = action;
        }
      }
      return bestTake;
    }

    // Try take 2 of a needed gem
    const takeTwoActions = actions.filter(a => {
      if (a.type !== 'take_gems') return false;
      const colors = GEM_COLORS.filter(c => (a.gems[c] || 0) > 0);
      return colors.length === 1 && (a.gems[colors[0]] || 0) === 2 && neededColors.includes(colors[0]);
    });
    if (takeTwoActions.length > 0) return takeTwoActions[0];
  }

  // Priority 3: Any gem-taking action
  const gemActions = actions.filter(a => a.type === 'take_gems');
  if (gemActions.length > 0) {
    return gemActions[Math.floor(Math.random() * gemActions.length)];
  }

  // Priority 4: Reserve a high-value card
  const reserveActions = actions.filter(a => a.type === 'reserve_card');
  if (reserveActions.length > 0) {
    let bestReserve = reserveActions[0];
    let bestScore = -Infinity;
    for (const action of reserveActions) {
      if (action.type !== 'reserve_card' || action.fromDeck) continue;
      const card = [...state.board[0], ...state.board[1], ...state.board[2]].find(c => c.id === action.cardId);
      if (card) {
        const score = cardEfficiency(player, card);
        if (score > bestScore) {
          bestScore = score;
          bestReserve = action;
        }
      }
    }
    return bestReserve;
  }

  return actions[0];
}

export function chooseTokensToReturn(
  state: GameState,
  playerIndex: number,
  count: number
): Partial<Record<GemColor | 'gold', number>> {
  const player = state.players[playerIndex];
  const toReturn: Partial<Record<GemColor | 'gold', number>> = {};
  let remaining = count;

  // Return gems we have the most of and need the least
  const target = findTargetCard(state);
  const needed = target ? gemsNeededForCard(player, target) : {};

  const sortedGems = [...GEM_COLORS].sort((a, b) => {
    const needA = needed[a] || 0;
    const needB = needed[b] || 0;
    if (needA !== needB) return needA - needB; // least needed first
    return player.tokens[b] - player.tokens[a]; // most held first
  });

  for (const gem of sortedGems) {
    while (remaining > 0 && (toReturn[gem] || 0) < player.tokens[gem]) {
      toReturn[gem] = (toReturn[gem] || 0) + 1;
      remaining--;
    }
    if (remaining === 0) break;
  }

  return toReturn;
}
