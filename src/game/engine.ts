import type {
  GameState, GameAction, Player, Card, Noble,
  TokenCount, GemColor, TakeGemsAction, BuyCardAction, ReserveCardAction,
} from '../data/types';
import { tier1Cards, tier2Cards, tier3Cards, allNobles } from '../data/cards';
import {
  GEM_COLORS, emptyTokenCount, totalTokens,
  getPlayerBonuses, getPlayerPoints, canAffordCard, getPayment, shuffle,
} from './helpers';

const WINNING_POINTS = 15;
const MAX_TOKENS = 10;
const CARDS_PER_ROW = 4;

function initialTokens(playerCount: number): TokenCount {
  const gemCount = playerCount === 2 ? 4 : playerCount === 3 ? 5 : 7;
  return {
    diamond: gemCount, sapphire: gemCount, emerald: gemCount,
    ruby: gemCount, onyx: gemCount, gold: 5,
  };
}

function noblesForGame(playerCount: number): Noble[] {
  return shuffle(allNobles).slice(0, playerCount + 1);
}

function createPlayer(id: number, name: string, isHuman: boolean): Player {
  return {
    id, name, isHuman,
    tokens: emptyTokenCount(),
    cards: [], reserved: [], nobles: [],
  };
}

export function createGame(playerNames: { name: string; isHuman: boolean }[]): GameState {
  const count = playerNames.length;
  const shuffled1 = shuffle(tier1Cards);
  const shuffled2 = shuffle(tier2Cards);
  const shuffled3 = shuffle(tier3Cards);

  return {
    players: playerNames.map((p, i) => createPlayer(i, p.name, p.isHuman)),
    currentPlayerIndex: 0,
    tokens: initialTokens(count),
    tiers: [
      shuffled1.slice(CARDS_PER_ROW),
      shuffled2.slice(CARDS_PER_ROW),
      shuffled3.slice(CARDS_PER_ROW),
    ],
    board: [
      shuffled1.slice(0, CARDS_PER_ROW),
      shuffled2.slice(0, CARDS_PER_ROW),
      shuffled3.slice(0, CARDS_PER_ROW),
    ],
    nobles: noblesForGame(count),
    winner: null,
    finalRound: false,
    finalRoundStartPlayer: null,
    log: [],
  };
}

// ---- Validation ----

export function validateTakeGems(state: GameState, action: TakeGemsAction): string | null {
  const gems = action.gems;
  const colors = GEM_COLORS.filter(c => (gems[c] || 0) > 0);
  const totalTaking = colors.reduce((s, c) => s + (gems[c] || 0), 0);

  if (gems.gold && gems.gold > 0) return 'Cannot take gold tokens directly';

  const isTwoSame = colors.length === 1 && totalTaking === 2;
  const isDistinct = colors.every(c => (gems[c] || 0) === 1);

  if (isTwoSame) {
    const color = colors[0];
    if (state.tokens[color] < 4) {
      return `Need at least 4 ${color} tokens in bank to take 2`;
    }
  } else if (isDistinct) {
    const availableColors = GEM_COLORS.filter(c => state.tokens[c] > 0).length;
    if (colors.length < Math.min(3, availableColors)) {
      return `You can take up to ${Math.min(3, availableColors)} different gems`;
    }
  } else {
    return 'Must take 3 different gems or 2 of the same color';
  }

  for (const color of colors) {
    if (state.tokens[color] < (gems[color] || 0)) {
      return `Not enough ${color} tokens in bank`;
    }
  }

  return null;
}

export function validateBuyCard(state: GameState, action: BuyCardAction): string | null {
  const player = state.players[state.currentPlayerIndex];
  let card: Card | undefined;

  if (action.fromReserved) {
    card = player.reserved.find(c => c.id === action.cardId);
    if (!card) return 'Card not found in reserved';
  } else {
    for (const row of state.board) {
      card = row.find(c => c.id === action.cardId);
      if (card) break;
    }
    if (!card) return 'Card not found on board';
  }

  if (!canAffordCard(player, card)) return 'Cannot afford this card';
  return null;
}

export function validateReserveCard(state: GameState, action: ReserveCardAction): string | null {
  const player = state.players[state.currentPlayerIndex];
  if (player.reserved.length >= 3) return 'Already have 3 reserved cards';

  if (action.fromDeck) {
    const tierIdx = action.fromDeck - 1;
    if (state.tiers[tierIdx].length === 0) return 'No cards left in this deck';
  } else {
    let found = false;
    for (const row of state.board) {
      if (row.find(c => c.id === action.cardId)) { found = true; break; }
    }
    if (!found) return 'Card not found on board';
  }

  return null;
}

export function validate(state: GameState, action: GameAction): string | null {
  if (state.winner !== null) return 'Game is over';

  switch (action.type) {
    case 'take_gems': return validateTakeGems(state, action);
    case 'buy_card': return validateBuyCard(state, action);
    case 'reserve_card': return validateReserveCard(state, action);
  }
}

// ---- Apply ----

function refillBoard(state: GameState, tierIdx: number) {
  while (state.board[tierIdx].length < CARDS_PER_ROW && state.tiers[tierIdx].length > 0) {
    state.board[tierIdx].push(state.tiers[tierIdx].pop()!);
  }
}

function checkNobles(state: GameState) {
  const player = state.players[state.currentPlayerIndex];
  const bonuses = getPlayerBonuses(player);

  for (let i = state.nobles.length - 1; i >= 0; i--) {
    const noble = state.nobles[i];
    const qualifies = GEM_COLORS.every(
      g => bonuses[g] >= (noble.requirements[g] || 0)
    );
    if (qualifies) {
      player.nobles.push(noble);
      state.nobles.splice(i, 1);
      state.log.push(`${player.name} attracted noble #${noble.id} (+${noble.points} pts)`);
      break; // only one noble per turn
    }
  }
}

function advanceTurn(state: GameState) {
  checkNobles(state);

  const player = state.players[state.currentPlayerIndex];
  const pts = getPlayerPoints(player);

  if (pts >= WINNING_POINTS && !state.finalRound) {
    state.finalRound = true;
    state.finalRoundStartPlayer = state.currentPlayerIndex;
    state.log.push(`${player.name} reached ${pts} points! Final round begins.`);
  }

  const nextIndex = (state.currentPlayerIndex + 1) % state.players.length;

  if (state.finalRound && nextIndex === state.finalRoundStartPlayer) {
    let bestScore = -1;
    let bestPlayer = -1;
    for (const p of state.players) {
      const score = getPlayerPoints(p);
      if (score > bestScore || (score === bestScore && p.cards.length < state.players[bestPlayer].cards.length)) {
        bestScore = score;
        bestPlayer = p.id;
      }
    }
    state.winner = bestPlayer;
    state.log.push(`Game over! ${state.players[bestPlayer].name} wins with ${bestScore} points!`);
    return;
  }

  state.currentPlayerIndex = nextIndex;
}

export function applyAction(state: GameState, action: GameAction): GameState {
  const newState: GameState = JSON.parse(JSON.stringify(state));
  const player = newState.players[newState.currentPlayerIndex];

  switch (action.type) {
    case 'take_gems': {
      const taking = action.gems;
      for (const color of GEM_COLORS) {
        const amount = taking[color] || 0;
        if (amount > 0) {
          player.tokens[color] += amount;
          newState.tokens[color] -= amount;
        }
      }
      const colors = GEM_COLORS.filter(c => (taking[c] || 0) > 0);
      newState.log.push(`${player.name} took gems: ${colors.map(c => `${taking[c]} ${c}`).join(', ')}`);
      break;
    }

    case 'buy_card': {
      let card: Card | undefined;
      let tierIdx = -1;

      if (action.fromReserved) {
        const idx = player.reserved.findIndex(c => c.id === action.cardId);
        card = player.reserved[idx];
        player.reserved.splice(idx, 1);
      } else {
        for (let t = 0; t < 3; t++) {
          const idx = newState.board[t].findIndex(c => c.id === action.cardId);
          if (idx !== -1) {
            card = newState.board[t][idx];
            tierIdx = t;
            if (newState.tiers[t].length > 0) {
              newState.board[t][idx] = newState.tiers[t].pop()!;
            } else {
              newState.board[t].splice(idx, 1);
            }
            break;
          }
        }
      }

      const payment = getPayment(player, card!);
      for (const color of [...GEM_COLORS, 'gold' as const]) {
        player.tokens[color] -= payment[color];
        newState.tokens[color] += payment[color];
      }

      player.cards.push(card!);

      newState.log.push(
        `${player.name} bought ${card!.gem} card (${card!.points}pts)`
      );
      break;
    }

    case 'reserve_card': {
      let card: Card;

      if (action.fromDeck) {
        const tierIdx = action.fromDeck - 1;
        card = newState.tiers[tierIdx].pop()!;
      } else {
        let tierIdx = -1;
        let cardIdx = -1;
        for (let t = 0; t < 3; t++) {
          cardIdx = newState.board[t].findIndex(c => c.id === action.cardId);
          if (cardIdx !== -1) { tierIdx = t; break; }
        }
        card = newState.board[tierIdx][cardIdx];
        if (newState.tiers[tierIdx].length > 0) {
          newState.board[tierIdx][cardIdx] = newState.tiers[tierIdx].pop()!;
        } else {
          newState.board[tierIdx].splice(cardIdx, 1);
        }
      }

      player.reserved.push(card);

      if (newState.tokens.gold > 0 && totalTokens(player.tokens) < MAX_TOKENS) {
        player.tokens.gold++;
        newState.tokens.gold--;
      }

      newState.log.push(`${player.name} reserved a card`);
      break;
    }
  }

  advanceTurn(newState);
  return newState;
}

export function getTokensToReturn(player: Player): number {
  return Math.max(0, totalTokens(player.tokens) - MAX_TOKENS);
}

export function applyReturnTokens(
  state: GameState,
  playerIndex: number,
  tokensToReturn: Partial<TokenCount>
): GameState {
  const newState: GameState = JSON.parse(JSON.stringify(state));
  const player = newState.players[playerIndex];

  for (const color of [...GEM_COLORS, 'gold' as const]) {
    const amount = tokensToReturn[color] || 0;
    if (amount > 0) {
      player.tokens[color] -= amount;
      newState.tokens[color] += amount;
    }
  }

  return newState;
}

export function getPossibleActions(state: GameState): GameAction[] {
  if (state.winner !== null) return [];
  const actions: GameAction[] = [];
  const player = state.players[state.currentPlayerIndex];

  const availableColors = GEM_COLORS.filter(c => state.tokens[c] > 0);

  // Take 3 different gems
  for (let i = 0; i < availableColors.length; i++) {
    for (let j = i + 1; j < availableColors.length; j++) {
      for (let k = j + 1; k < availableColors.length; k++) {
        actions.push({ type: 'take_gems', gems: { [availableColors[i]]: 1, [availableColors[j]]: 1, [availableColors[k]]: 1 } });
      }
    }
  }

  // Take 2 distinct gems (only when fewer than 3 colors available)
  if (availableColors.length < 3 && availableColors.length >= 2) {
    for (let i = 0; i < availableColors.length; i++) {
      for (let j = i + 1; j < availableColors.length; j++) {
        actions.push({ type: 'take_gems', gems: { [availableColors[i]]: 1, [availableColors[j]]: 1 } });
      }
    }
  }

  // Take 1 gem (only when fewer than 2 colors available)
  if (availableColors.length === 1) {
    actions.push({ type: 'take_gems', gems: { [availableColors[0]]: 1 } });
  }

  // Take 2 same gems
  for (const color of GEM_COLORS) {
    if (state.tokens[color] >= 4) {
      actions.push({ type: 'take_gems', gems: { [color]: 2 } });
    }
  }

  // Buy cards from board
  for (const row of state.board) {
    for (const card of row) {
      if (canAffordCard(player, card)) {
        actions.push({ type: 'buy_card', cardId: card.id, fromReserved: false });
      }
    }
  }

  // Buy reserved cards
  for (const card of player.reserved) {
    if (canAffordCard(player, card)) {
      actions.push({ type: 'buy_card', cardId: card.id, fromReserved: true });
    }
  }

  // Reserve cards from board
  if (player.reserved.length < 3) {
    for (const row of state.board) {
      for (const card of row) {
        actions.push({ type: 'reserve_card', cardId: card.id });
      }
    }
    for (const tier of [1, 2, 3] as const) {
      if (state.tiers[tier - 1].length > 0) {
        actions.push({ type: 'reserve_card', cardId: -1, fromDeck: tier });
      }
    }
  }

  return actions;
}
