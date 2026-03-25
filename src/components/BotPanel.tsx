import type { Player, TokenColor } from '../data/types';
import { GemToken } from './GemToken';
import { CardView } from './CardView';
import { GEM_COLORS, TOKEN_COLORS, getPlayerPoints } from '../game/helpers';

interface BotPanelProps {
  player: Player;
  isActive: boolean;
  isWinner: boolean;
  flyingFromPlayer?: Partial<Record<TokenColor, number>>;
  flyingCardIds?: number[];
}

export function BotPanel({ player, isActive, isWinner, flyingFromPlayer = {}, flyingCardIds = [] }: BotPanelProps) {
  const points = getPlayerPoints(player);

  return (
    <div
      className={`bot-area ${isActive ? 'bot-turn' : ''} ${isWinner ? 'bot-winner' : ''}`}
      data-player-id={player.id}
    >
      <div className="bot-header">
        <span className="bot-name">🤖 {player.name}</span>
        <span className="bot-points">{points} pts</span>
        {player.nobles.length > 0 && (
          <span className="bot-nobles-count">👑 {player.nobles.length}</span>
        )}
      </div>

      <div className="bot-tokens">
        <div className="bot-section-label">Tokens</div>
        <div className="bot-tokens-row">
          {TOKEN_COLORS.map(color => {
            const count = player.tokens[color] - (flyingFromPlayer[color] || 0);
            return (
              <div key={color} className="bot-token-slot" data-gem-color={color}>
                {count > 0 && <GemToken color={color} count={count} small />}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bot-cards">
        <div className="bot-section-label">Cards ({player.cards.length})</div>
        <div className="bot-cards-row">
          {GEM_COLORS.map(color => {
            const colorCards = player.cards.filter(c => c.gem === color);
            if (colorCards.length === 0) return (
              <div key={`ghost-${color}`} className="bot-ghost-card" data-card-color={color} />
            );
            return (
              <div key={color} className="bot-card-stack" data-card-color={color}>
                {colorCards.map((card, i) => (
                  <div key={card.id} className="bot-card-stack-item" style={{ '--stack-index': i } as React.CSSProperties}>
                    <CardView card={card} compact />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bot-reserved">
        <div className="bot-section-label">Reserved ({player.reserved.length}/3)</div>
        <div className="bot-reserved-row">
          {player.reserved.map(card => {
            const isFlyingAway = flyingCardIds.includes(card.id);
            return (
              <div key={card.id} className="card-wrapper" style={isFlyingAway ? { opacity: 0 } : undefined}>
                <CardView card={card} compact />
              </div>
            );
          })}
          {Array.from({ length: 3 - player.reserved.length }, (_, i) => (
            <div key={`ghost-${i}`} className="bot-ghost-card" />
          ))}
        </div>
      </div>
    </div>
  );
}
