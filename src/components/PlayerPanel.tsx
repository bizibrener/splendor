import type { Player } from '../data/types';
import { GemToken } from './GemToken';
import { CardView } from './CardView';
import { NobleView } from './NobleView';
import { GEM_COLORS, TOKEN_COLORS, getPlayerPoints, getPlayerBonuses } from '../game/helpers';

interface PlayerPanelProps {
  player: Player;
  isActive: boolean;
  isWinner: boolean;
  compact?: boolean;
}

export function PlayerPanel({ player, isActive, isWinner, compact }: PlayerPanelProps) {
  const points = getPlayerPoints(player);
  const bonuses = getPlayerBonuses(player);

  return (
    <div className={`player-panel ${isActive ? 'active' : ''} ${isWinner ? 'winner' : ''} ${compact ? 'compact' : ''}`}>
      <div className="player-header">
        <span className="player-name">
          {player.isHuman ? '👤' : '🤖'} {player.name}
        </span>
        <span className="player-points">{points} pts</span>
      </div>

      <div className="player-tokens">
        {TOKEN_COLORS.map(color => (
          player.tokens[color] > 0 && (
            <GemToken key={color} color={color} count={player.tokens[color]} small />
          )
        ))}
        {TOKEN_COLORS.every(c => player.tokens[c] === 0) && <span className="dim">no tokens</span>}
      </div>

      <div className="player-bonuses">
        <span className="section-label">Cards:</span>
        <div className="bonus-gems">
          {GEM_COLORS.map(color => (
            bonuses[color] > 0 && (
              <GemToken key={color} color={color} count={bonuses[color]} small />
            )
          ))}
          {GEM_COLORS.every(c => bonuses[c] === 0) && <span className="dim">none</span>}
        </div>
      </div>

      {player.reserved.length > 0 && (
        <div className="player-reserved">
          <span className="section-label">Reserved ({player.reserved.length}):</span>
          <div className="reserved-cards">
            {player.reserved.map(card => (
              <CardView key={card.id} card={card} compact />
            ))}
          </div>
        </div>
      )}

      {player.nobles.length > 0 && (
        <div className="player-nobles">
          {player.nobles.map(noble => (
            <NobleView key={noble.id} noble={noble} />
          ))}
        </div>
      )}
    </div>
  );
}
