import { useState, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { GameState, GemColor, TokenColor, Card } from '../data/types';
import { createGame, applyAction, validate, getTokensToReturn, applyReturnTokens } from '../game/engine';
import { GEM_COLORS, TOKEN_COLORS, canAffordCard, getPlayerPoints, getPayment } from '../game/helpers';
import { chooseAction, chooseTokensToReturn } from '../ai/heuristic';
import { GemToken, GEM_SYMBOLS } from './GemToken';
import { CardView, DeckView } from './CardView';
import { NobleView } from './NobleView';
import { BotPanel } from './BotPanel';
import { getCardImage, getDeckBack } from '../assets/cardImages';

type Phase = 'action' | 'return_tokens' | 'ai_thinking' | 'game_over';

interface FlyingCoin {
  id: number;
  color: TokenColor;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  from: 'bank' | 'player';
  playerId?: number;
  startScale?: number;
  endScale?: number;
}

interface FlyingCard {
  id: number;
  card: Card;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  endScale: number;
  flip?: boolean;
  deckTier?: 1 | 2 | 3;
}

let flyIdCounter = 0;

function absRect(elem: Element) {
  const r = elem.getBoundingClientRect();
  return {
    left: r.left + window.scrollX,
    top: r.top + window.scrollY,
    right: r.right + window.scrollX,
    bottom: r.bottom + window.scrollY,
    width: r.width,
    height: r.height,
  };
}

export function Game() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [phase, setPhase] = useState<Phase>('action');
  const [selectedGems, setSelectedGems] = useState<Partial<Record<GemColor, number>>>({});
  const [message, setMessage] = useState('');
  const [actionMode, setActionMode] = useState<'none' | 'take_gems' | 'reserve'>('none');
  const [returnTokens, setReturnTokens] = useState<Partial<Record<TokenColor, number>>>({});
  const [flyingCoins, setFlyingCoins] = useState<FlyingCoin[]>([]);
  const [flyingCards, setFlyingCards] = useState<FlyingCard[]>([]);
  const [revealState, setRevealState] = useState<{
    cardId: number;
    tier: 1 | 2 | 3;
    deckX: number;
    deckY: number;
    phase: 'waiting' | 'flying' | 'flipping';
    endX: number;
    endY: number;
  } | null>(null);
  const bankRef = useRef<HTMLDivElement>(null);
  const myTokensRef = useRef<HTMLDivElement>(null);
  const myCardsRef = useRef<HTMLDivElement>(null);
  const myReservedRef = useRef<HTMLDivElement>(null);

  const startGame = useCallback(() => {
    const state = createGame([
      { name: 'You', isHuman: true },
      { name: 'Bot Alpha', isHuman: false },
      { name: 'Bot Beta', isHuman: false },
    ]);
    setGameState(state);
    setPhase('action');
    setMessage('Your turn! Buy a card, take gems, or reserve a card.');
    setSelectedGems({});
    setActionMode('none');
  }, []);

  useEffect(() => { startGame(); }, [startGame]);

  useLayoutEffect(() => {
    if (revealState?.phase === 'waiting') {
      const el = document.querySelector(`[data-card-id="${revealState.cardId}"]`);
      if (el) {
        const rect = absRect(el);
        setRevealState(prev => prev ? { ...prev, phase: 'flying', endX: rect.left, endY: rect.top } : null);
      }
    }
  }, [revealState?.phase, revealState?.cardId]);

  useEffect(() => {
    if (!revealState) return;
    if (revealState.phase === 'flying') {
      const t = setTimeout(() => {
        setRevealState(prev => prev ? { ...prev, phase: 'flipping' } : null);
      }, 1000);
      return () => clearTimeout(t);
    }
    if (revealState.phase === 'flipping') {
      const t = setTimeout(() => setRevealState(null), 1000);
      return () => clearTimeout(t);
    }
  }, [revealState?.phase]);

  const runAiTurn = useCallback((state: GameState) => {
    const player = state.players[state.currentPlayerIndex];
    if (player.isHuman || state.winner !== null) {
      setPhase(state.winner !== null ? 'game_over' : 'action');
      setMessage(state.winner !== null
        ? `Game over! ${state.players[state.winner].name} wins!`
        : 'Your turn! Buy a card, take gems, or reserve a card.'
      );
      return;
    }

    setPhase('ai_thinking');
    setMessage(`${player.name} is thinking...`);

    setTimeout(() => {
      const action = chooseAction(state);
      const playerId = state.currentPlayerIndex;

      const coinAnims: FlyingCoin[] = [];
      const cardAnims: FlyingCard[] = [];
      let replacementCardId: number | null = null;
      let deckStartX = 0, deckStartY = 0;
      let replacementTier: 1 | 2 | 3 = 1;

      const bankEl = bankRef.current;
      const botPanel = document.querySelector(`[data-player-id="${playerId}"]`);

      if (action.type === 'take_gems' && bankEl && botPanel) {
        GEM_COLORS.forEach(color => {
          const count = action.gems[color] || 0;
          if (count <= 0) return;
          const stackEl = bankEl.querySelector(`[data-bank-gem="${color}"]`);
          const slotEl = botPanel.querySelector(`[data-gem-color="${color}"]`);
          if (!stackEl || !slotEl) return;
          const srcRect = absRect(stackEl);
          const destRect = absRect(slotEl);
          for (let i = 0; i < count; i++) {
            coinAnims.push({
              id: flyIdCounter++,
              color,
              startX: srcRect.left + srcRect.width / 2 - 29,
              startY: srcRect.top + srcRect.height / 2 - 29,
              endX: destRect.left + destRect.width / 2 - 29,
              endY: destRect.top + destRect.height / 2 - 29,
              from: 'bank',
              playerId,
              endScale: 0.41,
            });
          }
        });
      } else if (action.type === 'buy_card') {
        let card: Card | undefined;
        const fromReserved = !!(action as any).fromReserved;

        if (fromReserved) {
          card = player.reserved.find(c => c.id === action.cardId);
        } else {
          for (let t = 0; t < 3; t++) {
            card = state.board[t].find(c => c.id === action.cardId);
            if (card) {
              replacementTier = (t + 1) as 1 | 2 | 3;
              if (state.tiers[t].length > 0) {
                replacementCardId = state.tiers[t][state.tiers[t].length - 1].id;
                const deckEl = document.querySelector(`[data-deck-tier="${t + 1}"]`);
                if (deckEl) {
                  const r = absRect(deckEl);
                  deckStartX = r.left;
                  deckStartY = r.top;
                }
              }
              break;
            }
          }
        }

        if (card && bankEl && botPanel) {
          const payment = getPayment(player, card);
          for (const color of [...GEM_COLORS, 'gold' as const]) {
            const count = payment[color];
            if (count <= 0) continue;
            const slotEl = botPanel.querySelector(`[data-gem-color="${color}"]`);
            const bankStack = bankEl.querySelector(`[data-bank-gem="${color}"]`);
            if (!slotEl || !bankStack) continue;
            const srcRect = absRect(slotEl);
            const destRect = absRect(bankStack);
            for (let i = 0; i < count; i++) {
              coinAnims.push({
                id: flyIdCounter++,
                color,
                startX: srcRect.left + srcRect.width / 2 - 29,
                startY: srcRect.top + srcRect.height / 2 - 29,
                endX: destRect.left + destRect.width / 2 - 29,
                endY: destRect.top + destRect.height / 2 - 29,
                from: 'player',
                playerId,
                startScale: 0.41,
                endScale: 1,
              });
            }
          }

          const cardEl = document.querySelector(`[data-card-id="${card.id}"]`);
          const botCardsRow = botPanel.querySelector('.bot-cards-row');
          if (cardEl && botCardsRow) {
            const srcRect = absRect(cardEl);
            const colorSlot = botCardsRow.querySelector(`[data-card-color="${card.gem}"]`);
            const existingInColor = player.cards.filter(c => c.gem === card.gem).length;
            let endX: number, endY: number;
            if (colorSlot) {
              const slotRect = absRect(colorSlot);
              endX = slotRect.left;
              endY = slotRect.top + (existingInColor * 8);
            } else {
              const rowRect = absRect(botCardsRow);
              endX = rowRect.left;
              endY = rowRect.top;
            }
            cardAnims.push({
              id: flyIdCounter++,
              card,
              startX: srcRect.left,
              startY: srcRect.top,
              endX,
              endY,
              endScale: 0.326,
            });
          }
        }
      } else if (action.type === 'reserve_card') {
        if (action.fromDeck) {
          const tierIdx = action.fromDeck - 1;
          const drawnCard = state.tiers[tierIdx][state.tiers[tierIdx].length - 1];
          const deckEl = document.querySelector(`[data-deck-tier="${action.fromDeck}"]`);
          const botReservedRow = botPanel?.querySelector('.bot-reserved-row');
          if (deckEl && botReservedRow) {
            const srcRect = absRect(deckEl);
            const existingCards = botReservedRow.querySelectorAll('.card-compact-wrapper');
            let endX: number, endY: number;
            if (existingCards.length > 0) {
              const lastCard = absRect(existingCards[existingCards.length - 1]);
              endX = lastCard.right + 4;
              endY = lastCard.top;
            } else {
              const rowRect = absRect(botReservedRow);
              endX = rowRect.left;
              endY = rowRect.top;
            }
            cardAnims.push({
              id: flyIdCounter++,
              card: drawnCard,
              startX: srcRect.left,
              startY: srcRect.top,
              endX,
              endY,
              endScale: 0.35,
              flip: true,
              deckTier: action.fromDeck,
            });
          }
        } else {
          let card: Card | undefined;
          for (let t = 0; t < 3; t++) {
            card = state.board[t].find(c => c.id === action.cardId);
            if (card) {
              replacementTier = (t + 1) as 1 | 2 | 3;
              if (state.tiers[t].length > 0) {
                replacementCardId = state.tiers[t][state.tiers[t].length - 1].id;
                const deckEl = document.querySelector(`[data-deck-tier="${t + 1}"]`);
                if (deckEl) {
                  const r = absRect(deckEl);
                  deckStartX = r.left;
                  deckStartY = r.top;
                }
              }
              break;
            }
          }

          if (card) {
            const cardEl = document.querySelector(`[data-card-id="${card.id}"]`);
            const botReservedRow = botPanel?.querySelector('.bot-reserved-row');
            if (cardEl && botReservedRow) {
              const srcRect = absRect(cardEl);
              const existingCards = botReservedRow.querySelectorAll('.card-compact-wrapper');
              let endX: number, endY: number;
              if (existingCards.length > 0) {
                const lastCard = absRect(existingCards[existingCards.length - 1]);
                endX = lastCard.right + 4;
                endY = lastCard.top;
              } else {
                const rowRect = absRect(botReservedRow);
                endX = rowRect.left;
                endY = rowRect.top;
              }
              cardAnims.push({
                id: flyIdCounter++,
                card,
                startX: srcRect.left,
                startY: srcRect.top,
                endX,
                endY,
                endScale: 0.35,
              });
            }
          }
        }

        if (state.tokens.gold > 0 && bankEl && botPanel) {
          const goldStackEl = bankEl.querySelector(`[data-bank-gem="gold"]`);
          const goldSlotEl = botPanel.querySelector(`[data-gem-color="gold"]`);
          if (goldStackEl && goldSlotEl) {
            const srcRect = absRect(goldStackEl);
            const destRect = absRect(goldSlotEl);
            coinAnims.push({
              id: flyIdCounter++,
              color: 'gold',
              startX: srcRect.left + srcRect.width / 2 - 29,
              startY: srcRect.top + srcRect.height / 2 - 29,
              endX: destRect.left + destRect.width / 2 - 29,
              endY: destRect.top + destRect.height / 2 - 29,
              from: 'bank',
              playerId,
              endScale: 0.41,
            });
          }
        }
      }

      const hasAnimations = coinAnims.length > 0 || cardAnims.length > 0;
      if (hasAnimations) {
        setFlyingCoins(coinAnims);
        setFlyingCards(cardAnims);
      }

      const animDelay = hasAnimations ? 1600 : 0;

      setTimeout(() => {
        let newState = applyAction(state, action);
        const aiPlayer = newState.players[playerId];
        const excess = getTokensToReturn(aiPlayer);
        if (excess > 0) {
          const toReturn = chooseTokensToReturn(newState, playerId, excess);
          newState = applyReturnTokens(newState, playerId, toReturn);
        }

        setGameState(newState);

        if (replacementCardId !== null) {
          setRevealState({
            cardId: replacementCardId,
            tier: replacementTier,
            deckX: deckStartX,
            deckY: deckStartY,
            phase: 'waiting',
            endX: 0,
            endY: 0,
          });
        }

        requestAnimationFrame(() => setFlyingCards([]));
        setTimeout(() => setFlyingCoins([]), 10000);

        const revealDelay = replacementCardId !== null ? 2200 : 200;
        setTimeout(() => runAiTurn(newState), revealDelay);
      }, animDelay);
    }, 800);
  }, []);

  if (!gameState) return <div className="loading">Loading...</div>;

  const humanPlayer = gameState.players[0];
  const botPlayers = gameState.players.filter(p => !p.isHuman);
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const isHumanTurn = currentPlayer.isHuman && phase === 'action';
  const selectedGemCount = GEM_COLORS.reduce((s, c) => s + (selectedGems[c] || 0), 0);

  const flyingFromBank: Partial<Record<TokenColor, number>> = {};
  const flyingPerPlayer: Record<number, Partial<Record<TokenColor, number>>> = {};
  for (const coin of flyingCoins) {
    if (coin.from === 'bank') {
      flyingFromBank[coin.color] = (flyingFromBank[coin.color] || 0) + 1;
    } else {
      const pid = coin.playerId ?? 0;
      if (!flyingPerPlayer[pid]) flyingPerPlayer[pid] = {};
      flyingPerPlayer[pid][coin.color] = (flyingPerPlayer[pid][coin.color] || 0) + 1;
    }
  }
  const flyingFromHuman = flyingPerPlayer[0] || {};
  const flyingCardIds = flyingCards.map(fc => fc.card.id);

  const handleGemClick = (color: GemColor) => {
    if (!isHumanTurn) return;
    if (actionMode !== 'none' && actionMode !== 'take_gems') return;

    setActionMode('take_gems');

    const current = selectedGems[color] || 0;
    const distinctColors = GEM_COLORS.filter(c => (selectedGems[c] || 0) > 0);
    const isDouble = distinctColors.length === 1 && (selectedGems[distinctColors[0]] || 0) === 2;

    if (current > 0) {
      if (current === 1 && distinctColors.length === 1) {
        if (gameState.tokens[color] >= 4) {
          setSelectedGems({ [color]: 2 });
          setMessage('');
        } else {
          setMessage(`Need 4+ ${color} in bank to take 2`);
        }
        return;
      }
      if (current === 2) {
        setSelectedGems({});
        setActionMode('none');
        setMessage('');
        return;
      }
      const newGems = { ...selectedGems };
      delete newGems[color];
      const remaining = GEM_COLORS.reduce((s, c) => s + (newGems[c] || 0), 0);
      if (remaining === 0) setActionMode('none');
      setSelectedGems(newGems);
      setMessage('');
      return;
    }

    if (gameState.tokens[color] === 0) return;

    if (isDouble) {
      setMessage('Taking 2 of same color — confirm or cancel');
      return;
    }

    if (selectedGemCount >= 3) {
      setMessage('Already selected 3 gems — confirm or cancel');
      return;
    }

    setSelectedGems({ ...selectedGems, [color]: 1 });
    setMessage('');
  };

  const confirmTakeGems = () => {
    if (!isHumanTurn) return;
    const error = validate(gameState, { type: 'take_gems', gems: selectedGems });
    if (error) { setMessage(error); return; }

    const bankEl = bankRef.current;
    const destEl = myTokensRef.current;

    if (bankEl && destEl) {
      const coins: FlyingCoin[] = [];

      GEM_COLORS.forEach(color => {
        const count = selectedGems[color] || 0;
        if (count <= 0) return;
        const stackEl = bankEl.querySelector(`[data-bank-gem="${color}"]`);
        const slotEl = destEl.querySelector(`[data-gem-color="${color}"]`);
        if (!stackEl || !slotEl) return;
        const srcRect = absRect(stackEl);
        const destRect = absRect(slotEl);
        for (let i = 0; i < count; i++) {
          coins.push({
            id: flyIdCounter++,
            color,
            startX: srcRect.left + srcRect.width / 2 - 29,
            startY: srcRect.top + srcRect.height / 2 - 29,
            endX: destRect.left + destRect.width / 2 - 29,
            endY: destRect.top + destRect.height / 2 - 29,
            from: 'bank',
          });
        }
      });

      setFlyingCoins(coins);
      setPhase('ai_thinking');
      setMessage('');

      const gemsSnapshot = { ...selectedGems };
      setSelectedGems({});
      setActionMode('none');

      setTimeout(() => {
        let newState = applyAction(gameState, { type: 'take_gems', gems: gemsSnapshot });

        const hp = newState.players[0];
        const excess = getTokensToReturn(hp);
        if (excess > 0) {
          setGameState(newState);
          setTimeout(() => setFlyingCoins([]), 10000);
          setPhase('return_tokens');
          setMessage(`You have too many tokens! Return ${excess} token(s).`);
          return;
        }
        setGameState(newState);
        setTimeout(() => setFlyingCoins([]), 10000);
        runAiTurn(newState);
      }, 1600);
    } else {
      let newState = applyAction(gameState, { type: 'take_gems', gems: selectedGems });
      setSelectedGems({});
      setActionMode('none');

      const hp = newState.players[0];
      const excess = getTokensToReturn(hp);
      if (excess > 0) {
        setGameState(newState);
        setPhase('return_tokens');
        setMessage(`You have too many tokens! Return ${excess} token(s).`);
        return;
      }
      setGameState(newState);
      runAiTurn(newState);
    }
  };

  const handleBuyCard = (card: Card, fromReserved: boolean) => {
    if (!isHumanTurn) return;
    const action = { type: 'buy_card' as const, cardId: card.id, fromReserved };
    const error = validate(gameState, action);
    if (error) { setMessage(error); return; }

    let replacementCardId: number | null = null;
    let deckStartX = 0, deckStartY = 0;
    let replacementTier: 1 | 2 | 3 = 1;
    if (!fromReserved) {
      for (let t = 0; t < 3; t++) {
        if (gameState.board[t].find(c => c.id === card.id)) {
          replacementTier = (t + 1) as 1 | 2 | 3;
          if (gameState.tiers[t].length > 0) {
            replacementCardId = gameState.tiers[t][gameState.tiers[t].length - 1].id;
            const deckEl = document.querySelector(`[data-deck-tier="${t + 1}"]`);
            if (deckEl) {
              const r = absRect(deckEl);
              deckStartX = r.left;
              deckStartY = r.top;
            }
          }
          break;
        }
      }
    }

    const cardEl = document.querySelector(`[data-card-id="${card.id}"]`);
    const destRow = myCardsRef.current?.querySelector('.my-cards-row');
    const bankEl = bankRef.current;
    const tokensEl = myTokensRef.current;

    const payment = getPayment(humanPlayer, card);
    const coinAnimations: FlyingCoin[] = [];
    if (bankEl && tokensEl) {
      for (const color of [...GEM_COLORS, 'gold' as const]) {
        const count = payment[color];
        if (count <= 0) continue;
        const slotEl = tokensEl.querySelector(`[data-gem-color="${color}"]`);
        const bankStack = bankEl.querySelector(`[data-bank-gem="${color}"]`);
        if (!slotEl || !bankStack) continue;
        const srcRect = absRect(slotEl);
        const destRect = absRect(bankStack);
        for (let i = 0; i < count; i++) {
          coinAnimations.push({
            id: flyIdCounter++,
            color,
            startX: srcRect.left + srcRect.width / 2 - 29,
            startY: srcRect.top + srcRect.height / 2 - 29,
            endX: destRect.left + destRect.width / 2 - 29,
            endY: destRect.top + destRect.height / 2 - 29,
            from: 'player',
          });
        }
      }
    }

    if (cardEl && destRow) {
      const srcRect = absRect(cardEl);
      const endScale = 0.326;
      const colorSlot = destRow.querySelector(`[data-card-color="${card.gem}"]`);
      const existingInColor = humanPlayer.cards.filter(c => c.gem === card.gem).length;
      let endX: number, endY: number;
      if (colorSlot) {
        const slotRect = absRect(colorSlot);
        endX = slotRect.left;
        endY = slotRect.top + (existingInColor * 12);
      } else {
        const rowRect = absRect(destRow);
        endX = rowRect.left;
        endY = rowRect.top;
      }
      const fc: FlyingCard = {
        id: flyIdCounter++,
        card,
        startX: srcRect.left,
        startY: srcRect.top,
        endX,
        endY,
        endScale,
      };
      setFlyingCards([fc]);
      setFlyingCoins(coinAnimations);
      setPhase('ai_thinking');
      setMessage('');
      setSelectedGems({});
      setActionMode('none');

      setTimeout(() => {
        const newState = applyAction(gameState, action);
        setGameState(newState);
        if (replacementCardId !== null) {
          setRevealState({ cardId: replacementCardId, tier: replacementTier, deckX: deckStartX, deckY: deckStartY, phase: 'waiting', endX: 0, endY: 0 });
        }
        requestAnimationFrame(() => setFlyingCards([]));
        setTimeout(() => setFlyingCoins([]), 10000);
        runAiTurn(newState);
      }, 1600);
    } else {
      const newState = applyAction(gameState, action);
      setSelectedGems({});
      setActionMode('none');
      setGameState(newState);
      if (replacementCardId !== null) {
        setRevealState({ cardId: replacementCardId, tier: replacementTier, deckX: deckStartX, deckY: deckStartY, phase: 'waiting', endX: 0, endY: 0 });
      }
      runAiTurn(newState);
    }
  };

  const handleReserveCard = (card: Card) => {
    if (!isHumanTurn) return;
    const action = { type: 'reserve_card' as const, cardId: card.id };
    const error = validate(gameState, action);
    if (error) { setMessage(error); return; }

    let replacementCardId: number | null = null;
    let deckStartX = 0, deckStartY = 0;
    let replacementTier: 1 | 2 | 3 = 1;
    for (let t = 0; t < 3; t++) {
      if (gameState.board[t].find(c => c.id === card.id)) {
        replacementTier = (t + 1) as 1 | 2 | 3;
        if (gameState.tiers[t].length > 0) {
          replacementCardId = gameState.tiers[t][gameState.tiers[t].length - 1].id;
          const deckEl = document.querySelector(`[data-deck-tier="${t + 1}"]`);
          if (deckEl) {
            const r = absRect(deckEl);
            deckStartX = r.left;
            deckStartY = r.top;
          }
        }
        break;
      }
    }

    const cardEl = document.querySelector(`[data-card-id="${card.id}"]`);
    const reservedDest = myReservedRef.current;
    const bankEl = bankRef.current;
    const tokensEl = myTokensRef.current;

    const animations: FlyingCard[] = [];
    const coinAnimations: FlyingCoin[] = [];

    if (cardEl && reservedDest) {
      const srcRect = absRect(cardEl);
      const destRow = reservedDest.querySelector('.my-cards-row');
      if (destRow) {
        const existingCards = destRow.querySelectorAll('.card');
        let endX: number, endY: number;
        if (existingCards.length > 0) {
          const lastCard = absRect(existingCards[existingCards.length - 1]);
          endX = lastCard.right + 4;
          endY = lastCard.top;
        } else {
          const rowRect = absRect(destRow);
          endX = rowRect.left;
          endY = rowRect.top;
        }
        animations.push({
          id: flyIdCounter++,
          card,
          startX: srcRect.left,
          startY: srcRect.top,
          endX,
          endY,
          endScale: 0.35,
        });
      }
    }

    if (gameState.tokens.gold > 0 && bankEl && tokensEl) {
      const goldStackEl = bankEl.querySelector(`[data-bank-gem="gold"]`);
      const goldSlotEl = tokensEl.querySelector(`[data-gem-color="gold"]`);
      if (goldStackEl && goldSlotEl) {
        const srcRect = absRect(goldStackEl);
        const destRect = absRect(goldSlotEl);
        coinAnimations.push({
          id: flyIdCounter++,
          color: 'gold',
          startX: srcRect.left + srcRect.width / 2 - 29,
          startY: srcRect.top + srcRect.height / 2 - 29,
          endX: destRect.left + destRect.width / 2 - 29,
          endY: destRect.top + destRect.height / 2 - 29,
          from: 'bank',
        });
      }
    }

    if (animations.length > 0 || coinAnimations.length > 0) {
      setFlyingCards(animations);
      setFlyingCoins(coinAnimations);
      setPhase('ai_thinking');
      setMessage('');
      setSelectedGems({});
      setActionMode('none');

      setTimeout(() => {
        let newState = applyAction(gameState, action);
        const hp = newState.players[0];
        const excess = getTokensToReturn(hp);
        if (excess > 0) {
          setGameState(newState);
          requestAnimationFrame(() => setFlyingCards([]));
          setTimeout(() => setFlyingCoins([]), 10000);
          setPhase('return_tokens');
          setMessage(`You have too many tokens! Return ${excess} token(s).`);
          if (replacementCardId !== null) {
            setRevealState({ cardId: replacementCardId, tier: replacementTier, deckX: deckStartX, deckY: deckStartY, phase: 'waiting', endX: 0, endY: 0 });
          }
          return;
        }
        setGameState(newState);
        if (replacementCardId !== null) {
          setRevealState({ cardId: replacementCardId, tier: replacementTier, deckX: deckStartX, deckY: deckStartY, phase: 'waiting', endX: 0, endY: 0 });
        }
        requestAnimationFrame(() => setFlyingCards([]));
        setTimeout(() => setFlyingCoins([]), 10000);
        runAiTurn(newState);
      }, 1400);
    } else {
      let newState = applyAction(gameState, action);
      setSelectedGems({});
      setActionMode('none');
      const hp = newState.players[0];
      const excess = getTokensToReturn(hp);
      if (excess > 0) {
        setGameState(newState);
        setPhase('return_tokens');
        setMessage(`You have too many tokens! Return ${excess} token(s).`);
        if (replacementCardId !== null) {
          setRevealState({ cardId: replacementCardId, tier: replacementTier, deckX: deckStartX, deckY: deckStartY, phase: 'waiting', endX: 0, endY: 0 });
        }
        return;
      }
      setGameState(newState);
      if (replacementCardId !== null) {
        setRevealState({ cardId: replacementCardId, tier: replacementTier, deckX: deckStartX, deckY: deckStartY, phase: 'waiting', endX: 0, endY: 0 });
      }
      runAiTurn(newState);
    }
  };

  const handleReserveDeck = (tier: 1 | 2 | 3) => {
    if (!isHumanTurn) return;
    const action = { type: 'reserve_card' as const, cardId: -1, fromDeck: tier };
    const error = validate(gameState, action);
    if (error) { setMessage(error); return; }

    const tierIdx = tier - 1;
    const drawnCard = gameState.tiers[tierIdx][gameState.tiers[tierIdx].length - 1];

    const coinAnimations: FlyingCoin[] = [];
    const cardAnimations: FlyingCard[] = [];
    const bankEl = bankRef.current;
    const tokensEl = myTokensRef.current;
    const reservedDest = myReservedRef.current;

    const deckEl = document.querySelector(`[data-deck-tier="${tier}"]`);
    if (deckEl && reservedDest) {
      const srcRect = absRect(deckEl);
      const destRow = reservedDest.querySelector('.my-cards-row');
      if (destRow) {
        const existingCards = destRow.querySelectorAll('.card');
        let endX: number, endY: number;
        if (existingCards.length > 0) {
          const lastCard = absRect(existingCards[existingCards.length - 1]);
          endX = lastCard.right + 4;
          endY = lastCard.top;
        } else {
          const rowRect = absRect(destRow);
          endX = rowRect.left;
          endY = rowRect.top;
        }
        cardAnimations.push({
          id: flyIdCounter++,
          card: drawnCard,
          startX: srcRect.left,
          startY: srcRect.top,
          endX,
          endY,
          endScale: 0.35,
          flip: true,
          deckTier: tier,
        });
      }
    }

    if (gameState.tokens.gold > 0 && bankEl && tokensEl) {
      const goldStackEl = bankEl.querySelector(`[data-bank-gem="gold"]`);
      const goldSlotEl = tokensEl.querySelector(`[data-gem-color="gold"]`);
      if (goldStackEl && goldSlotEl) {
        const srcRect = absRect(goldStackEl);
        const destRect = absRect(goldSlotEl);
        coinAnimations.push({
          id: flyIdCounter++,
          color: 'gold',
          startX: srcRect.left + srcRect.width / 2 - 29,
          startY: srcRect.top + srcRect.height / 2 - 29,
          endX: destRect.left + destRect.width / 2 - 29,
          endY: destRect.top + destRect.height / 2 - 29,
          from: 'bank',
        });
      }
    }

    if (cardAnimations.length > 0 || coinAnimations.length > 0) {
      setFlyingCards(cardAnimations);
      setFlyingCoins(coinAnimations);
      setPhase('ai_thinking');
      setMessage('');
      setSelectedGems({});
      setActionMode('none');

      setTimeout(() => {
        let newState = applyAction(gameState, action);
        const hp = newState.players[0];
        const excess = getTokensToReturn(hp);
        if (excess > 0) {
          setGameState(newState);
          requestAnimationFrame(() => setFlyingCards([]));
          setTimeout(() => setFlyingCoins([]), 10000);
          setPhase('return_tokens');
          setMessage(`You have too many tokens! Return ${excess} token(s).`);
          return;
        }
        setGameState(newState);
        requestAnimationFrame(() => setFlyingCards([]));
        setTimeout(() => setFlyingCoins([]), 10000);
        runAiTurn(newState);
      }, 2000);
    } else {
      let newState = applyAction(gameState, action);
      setSelectedGems({});
      setActionMode('none');
      const hp = newState.players[0];
      const excess = getTokensToReturn(hp);
      if (excess > 0) {
        setGameState(newState);
        setPhase('return_tokens');
        setMessage(`You have too many tokens! Return ${excess} token(s).`);
        return;
      }
      setGameState(newState);
      runAiTurn(newState);
    }
  };

  const handleReturnToken = (color: TokenColor) => {
    const player = gameState.players[0];
    const current = returnTokens[color] || 0;
    if (current < player.tokens[color]) {
      setReturnTokens({ ...returnTokens, [color]: current + 1 });
    }
  };

  const confirmReturnTokens = () => {
    const excess = getTokensToReturn(gameState.players[0]);
    const returning = TOKEN_COLORS.reduce((s, c) => s + (returnTokens[c] || 0), 0);
    if (returning !== excess) {
      setMessage(`Must return exactly ${excess} token(s). Selected: ${returning}`);
      return;
    }
    const newState = applyReturnTokens(gameState, 0, returnTokens);
    setReturnTokens({});
    setGameState(newState);
    setPhase('action');
    runAiTurn(newState);
  };

  const cancelSelection = () => {
    setSelectedGems({});
    setActionMode('none');
    setMessage('Your turn! Buy a card, take gems, or reserve a card.');
  };

  const handleBackgroundClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('.gem-stack') || target.closest('.btn-confirm') || target.closest('.card') || target.closest('.deck-stack')) return;
    if (selectedGemCount > 0 || actionMode === 'reserve') {
      cancelSelection();
    }
  };

  return (
    <div className="game" onClick={handleBackgroundClick}>
      <header className="game-header">
        <h1>Splendor</h1>
        <div className="message-bar">{message}</div>
        <button className="new-game-btn" onClick={startGame}>New Game</button>
      </header>

      {/* Main area: bot left | table | bot right */}
      <div className="main-area">
        {/* Left opponent */}
        <div className="side-player side-left">
          <BotPanel
            player={botPlayers[0]}
            isActive={botPlayers[0].id === gameState.currentPlayerIndex}
            isWinner={botPlayers[0].id === gameState.winner}
            flyingFromPlayer={flyingPerPlayer[botPlayers[0].id] || {}}
            flyingCardIds={flyingCardIds}
          />
        </div>

        {/* The Table: cards + bank + nobles */}
        <div className="table-area">
          <div className="table-frame">
          <div className="table-felt">
          <div className="table-center">
          {/* Nobles row */}
          <div className="nobles-row">
            {gameState.nobles.map(noble => (
              <NobleView key={noble.id} noble={noble} />
            ))}
          </div>

          {/* Card tiers 3 → 1 */}
          {([2, 1, 0] as const).map(tierIdx => (
            <div key={tierIdx} className="tier-row">
              <DeckView
                tier={(tierIdx + 1) as 1 | 2 | 3}
                count={gameState.tiers[tierIdx].length}
                onClick={isHumanTurn && actionMode === 'reserve' && gameState.tiers[tierIdx].length > 0
                  ? () => handleReserveDeck((tierIdx + 1) as 1 | 2 | 3)
                  : undefined}
              />
              {gameState.board[tierIdx].map(card => {
                const affordable = canAffordCard(humanPlayer, card);
                const cardClick = isHumanTurn
                  ? actionMode === 'reserve'
                    ? () => handleReserveCard(card)
                    : actionMode !== 'take_gems'
                      ? () => handleBuyCard(card, false)
                      : undefined
                  : undefined;
                const rPhase = revealState?.cardId === card.id ? revealState.phase : null;
                const isFlyingAway = flyingCards.some(fc => fc.card.id === card.id);
                return (
                  <div key={card.id} className={`card-wrapper ${actionMode === 'reserve' ? 'reserve-mode' : ''}`} style={isFlyingAway ? { opacity: 0 } : undefined}>
                    {rPhase === 'flipping' ? (
                      <div className="card-reveal-container">
                        <div className="card-reveal-inner">
                          <div
                            className="card-reveal-front"
                            style={{ backgroundImage: `url(${getDeckBack(card.tier as 1 | 2 | 3)})` }}
                          >
                            <span className="deck-title">Splendor</span>
                          </div>
                          <div className="card-reveal-back">
                            <CardView card={card} affordable={affordable} />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div style={rPhase === 'waiting' || rPhase === 'flying' ? { opacity: 0 } : undefined}>
                        <CardView
                          card={card}
                          affordable={affordable}
                          onClick={!rPhase ? cardClick : undefined}
                        />
                      </div>
                    )}
                    {!rPhase && isHumanTurn && actionMode !== 'take_gems' && actionMode !== 'reserve' && affordable && (
                      <div className="card-actions">
                        <button className="btn-buy"
                          onClick={e => { e.stopPropagation(); handleBuyCard(card, false); }}>
                          Buy
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Gem bank on the right side of table */}
        <div className="gem-bank" ref={bankRef}>
          <div className="bank-label">Bank</div>
          <div className="bank-gems">
            {GEM_COLORS.map(color => {
              const adjustedCount = gameState.tokens[color] - (flyingFromBank[color] || 0);
              return (
              <div key={color} className="bank-slot" data-bank-gem={color}>
                <GemToken
                  color={color}
                  count={adjustedCount}
                  onClick={isHumanTurn ? () => handleGemClick(color) : undefined}
                  disabled={!isHumanTurn || gameState.tokens[color] === 0}
                  selectedCount={selectedGems[color] || 0}
                />
              </div>
              );
            })}
            <div className="bank-slot" data-bank-gem="gold">
              <GemToken
                color="gold"
                count={gameState.tokens.gold - (flyingFromBank.gold || 0)}
                onClick={isHumanTurn && humanPlayer.reserved.length < 3 ? () => {
                  if (actionMode === 'reserve') {
                    setActionMode('none');
                    setSelectedGems({});
                    setMessage('Your turn! Buy a card, take gems, or reserve a card.');
                  } else {
                    setActionMode('reserve');
                    setSelectedGems({});
                    setMessage('Reserve mode — click a card to reserve it');
                  }
                } : undefined}
                disabled={!isHumanTurn || humanPlayer.reserved.length >= 3}
                selectedCount={actionMode === 'reserve' ? 1 : 0}
              />
            </div>
          </div>
          <div className="bank-actions">
            {selectedGemCount > 0 && (
              <button className="btn-confirm" onClick={confirmTakeGems}>Take</button>
            )}
          </div>
        </div>

          </div>
          </div>
        </div>

        {/* Right opponent */}
        <div className="side-player side-right">
          <BotPanel
            player={botPlayers[1]}
            isActive={botPlayers[1].id === gameState.currentPlayerIndex}
            isWinner={botPlayers[1].id === gameState.winner}
            flyingFromPlayer={flyingPerPlayer[botPlayers[1].id] || {}}
            flyingCardIds={flyingCardIds}
          />
        </div>
      </div>

      {/* Human player area at the bottom — spread across the full width */}
      <div className={`my-area ${humanPlayer.id === gameState.currentPlayerIndex ? 'my-turn' : ''} ${humanPlayer.id === gameState.winner ? 'my-winner' : ''}`}>
        {/* Identity + points */}
        <div className="my-header">
          <span className="my-name">👤 You</span>
          <span className="my-points">{getPlayerPoints(humanPlayer)} pts</span>
          {humanPlayer.nobles.length > 0 && (
            <span className="my-nobles-count">👑 {humanPlayer.nobles.length}</span>
          )}
        </div>

        {/* Tokens spread out — fixed slots for each color */}
        <div className="my-tokens" ref={myTokensRef}>
          <div className="my-section-label">Tokens</div>
          <div className="my-tokens-row">
            {TOKEN_COLORS.map(color => {
              const adjustedCount = humanPlayer.tokens[color] - (flyingFromHuman[color] || 0);
              return (
              <div key={color} className="my-token-slot" data-gem-color={color}>
                {adjustedCount > 0 && (
                  <GemToken color={color} count={adjustedCount} />
                )}
              </div>
              );
            })}
          </div>
        </div>

        {/* Purchased cards collection */}
        <div className="my-cards" ref={myCardsRef}>
          <div className="my-section-label">Cards ({humanPlayer.cards.length})</div>
          <div className="my-cards-row">
            {GEM_COLORS.map(color => {
              const colorCards = humanPlayer.cards.filter(c => c.gem === color);
              if (colorCards.length === 0) return (
                <div key={`ghost-${color}`} className="ghost-card" data-card-color={color} />
              );
              return (
                <div key={color} className="card-stack" data-card-color={color} style={{ '--stack-count': colorCards.length } as React.CSSProperties}>
                  {colorCards.map((card, i) => (
                    <div key={card.id} className="card-stack-item" style={{ '--stack-index': i } as React.CSSProperties}>
                      <CardView card={card} compact />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Reserved cards */}
        <div className="my-reserved" ref={myReservedRef}>
          <div className="my-section-label">Reserved ({humanPlayer.reserved.length}/3)</div>
          <div className="my-cards-row">
            {humanPlayer.reserved.map(card => {
              const isFlyingAway = flyingCards.some(fc => fc.card.id === card.id);
              return (
              <div key={card.id} className="card-wrapper" style={isFlyingAway ? { opacity: 0 } : undefined}>
                <CardView
                  card={card}
                  affordable={canAffordCard(humanPlayer, card)}
                  compact
                  onClick={isHumanTurn && canAffordCard(humanPlayer, card)
                    ? () => handleBuyCard(card, true) : undefined}
                />
              </div>
              );
            })}
            {Array.from({ length: 3 - humanPlayer.reserved.length }, (_, i) => (
              <div key={`ghost-res-${i}`} className="ghost-card" />
            ))}
          </div>
        </div>
      </div>

      {/* Flying coins animation */}
      {flyingCoins.map(coin => {
        const gem = GEM_SYMBOLS[coin.color];
        return (
          <div
            key={coin.id}
            className="flying-coin"
            style={{
              '--start-x': `${coin.startX}px`,
              '--start-y': `${coin.startY}px`,
              '--end-x': `${coin.endX}px`,
              '--end-y': `${coin.endY}px`,
              '--start-scale': coin.startScale ?? 1.2,
              '--end-scale': coin.endScale ?? 1,
              backgroundImage: gem.image ? `url(${gem.image})` : undefined,
              borderColor: gem.color,
            } as React.CSSProperties}
          />
        );
      })}

      {/* Flying deck-back to board slot */}
      {revealState?.phase === 'flying' && (
        <div
          className="flying-reveal"
          style={{
            '--start-x': `${revealState.deckX}px`,
            '--start-y': `${revealState.deckY}px`,
            '--end-x': `${revealState.endX}px`,
            '--end-y': `${revealState.endY}px`,
            backgroundImage: `url(${getDeckBack(revealState.tier)})`,
          } as React.CSSProperties}
        >
          <span className="deck-title">Splendor</span>
        </div>
      )}

      {/* Flying cards animation */}
      {flyingCards.map(fc => {
        const gemInfo = GEM_SYMBOLS[fc.card.gem];
        const bgImage = getCardImage(fc.card.gem, fc.card.tier, fc.card.id);

        if (fc.flip) {
          return (
            <div
              key={fc.id}
              className="flying-card-flip"
              style={{
                '--start-x': `${fc.startX}px`,
                '--start-y': `${fc.startY}px`,
                '--end-x': `${fc.endX}px`,
                '--end-y': `${fc.endY}px`,
                '--end-scale': fc.endScale,
              } as React.CSSProperties}
            >
              <div className="flip-inner">
                <div
                  className="flip-front"
                  style={{
                    backgroundImage: `url(${getDeckBack(fc.deckTier || fc.card.tier as 1 | 2 | 3)})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  <span className="deck-title">Splendor</span>
                </div>
                <div className="flip-back">
                  <CardView card={fc.card} />
                </div>
              </div>
            </div>
          );
        }

        return (
          <div
            key={fc.id}
            className="flying-card"
            style={{
              '--start-x': `${fc.startX}px`,
              '--start-y': `${fc.startY}px`,
              '--end-x': `${fc.endX}px`,
              '--end-y': `${fc.endY}px`,
              '--end-scale': fc.endScale,
            } as React.CSSProperties}
          >
            <CardView card={fc.card} />
          </div>
        );
      })}

      {/* Return tokens modal */}
      {phase === 'game_over' && gameState.winner !== null && (
        <div className="winner-overlay">
          <div className="winner-modal">
            <div className="winner-crown">👑</div>
            <h2 className="winner-title">
              {gameState.players[gameState.winner].isHuman ? 'You Win!' : `${gameState.players[gameState.winner].name} Wins!`}
            </h2>
            <p className="winner-score">{getPlayerPoints(gameState.players[gameState.winner])} points</p>
            <button className="new-game-btn" onClick={startGame}>Play Again</button>
          </div>
        </div>
      )}

      {phase === 'return_tokens' && (
        <div className="return-overlay">
          <div className="return-modal">
            <h3>Return Tokens</h3>
            <p>{message}</p>
            <div className="return-gems">
              {TOKEN_COLORS.map(color => {
                const count = gameState.players[0].tokens[color];
                if (count === 0) return null;
                return (
                  <div key={color} className="return-gem-row">
                    <GemToken color={color} count={count} small />
                    <button onClick={() => handleReturnToken(color)}>
                      Return ({returnTokens[color] || 0})
                    </button>
                  </div>
                );
              })}
            </div>
            <button className="btn-confirm" onClick={confirmReturnTokens}>
              Confirm Return
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
