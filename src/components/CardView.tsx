import type { Card } from '../data/types';
import { GEM_SYMBOLS } from './GemToken';
import { GEM_COLORS } from '../game/helpers';
import { getCardImage, getDeckBack } from '../assets/cardImages';

function GemIcon({ gem, className, round }: { gem: string; className?: string; round?: boolean }) {
  const info = GEM_SYMBOLS[gem as keyof typeof GEM_SYMBOLS];
  const src = round ? (info?.image || info?.cutout) : (info?.cutout || info?.image);
  if (src) {
    return <img src={src} alt={info.label} className={`gem-icon ${className ?? ''}`} />;
  }
  return <span className={className}>{info?.emoji}</span>;
}

interface CardViewProps {
  card: Card;
  onClick?: () => void;
  affordable?: boolean;
  compact?: boolean;
}

export function CardView({ card, onClick, affordable, compact }: CardViewProps) {
  const gemInfo = GEM_SYMBOLS[card.gem];
  const bgImage = getCardImage(card.gem, card.tier, card.id);

  const cardDiv = (
    <div
      className={`card tier-${card.tier} ${card.gem}-gem ${affordable ? 'affordable' : ''} ${onClick ? 'clickable' : ''} ${bgImage ? 'card-has-bg' : ''}`}
      onClick={onClick}
      data-card-id={card.id}
      style={{
        '--card-color': gemInfo.color,
        ...(bgImage ? { backgroundImage: `url(${bgImage})` } : {}),
      } as React.CSSProperties}
    >
      <div className="card-header">
        <span className="card-points">{card.points > 0 ? card.points : ''}</span>
        <GemIcon gem={card.gem} className="card-gem" round />
      </div>
      <div className="card-cost">
        {GEM_COLORS.map(color => {
          const cost = card.cost[color];
          if (!cost) return null;
          const info = GEM_SYMBOLS[color];
          return (
            <div key={color} className="cost-item">
              <div className="cost-badge" style={{ '--cost-color': info.color } as React.CSSProperties}>
                <span className="cost-num">{cost}</span>
                {info.image && (
                  <img src={info.image} alt={info.label} className="cost-gem-overlap" />
                )}
                {!info.image && (
                  <span className="cost-gem-overlap-emoji">{info.emoji}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (compact) {
    return <div className="card-compact-wrapper">{cardDiv}</div>;
  }
  return cardDiv;
}

interface DeckProps {
  tier: 1 | 2 | 3;
  count: number;
  onClick?: () => void;
}

export function DeckView({ tier, count, onClick }: DeckProps) {
  const bgImage = getDeckBack(tier);
  const shadowDepth = Math.min(count, 20);
  const spread = Math.round(shadowDepth * 0.8);
  const blur = Math.round(shadowDepth * 1.5);

  if (count === 0) {
    return (
      <div
        className="deck-stack deck-empty"
        data-deck-tier={tier}
        style={{ width: 135, height: 175 }}
      />
    );
  }

  return (
    <div
      className={`deck-stack ${onClick ? 'clickable' : ''}`}
      data-deck-tier={tier}
      onClick={onClick}
      style={{ width: 135, height: 175 }}
    >
      <div
        className={`card deck deck-card tier-${tier}`}
        style={{
          backgroundImage: `url(${bgImage})`,
          left: 0,
          top: 0,
          zIndex: 0,
          boxShadow: `-${spread}px ${spread}px ${blur}px rgba(0,0,0,0.5)`,
        }}
      >
        <span className="deck-title">Splendor</span>
      </div>
    </div>
  );
}
