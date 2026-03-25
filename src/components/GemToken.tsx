import type { TokenColor } from '../data/types';

import diamondImg from '../assets/gems/diamond.png';
import sapphireImg from '../assets/gems/sapphire.png';
import emeraldImg from '../assets/gems/emerald.png';
import rubyImg from '../assets/gems/ruby.png';
import onyxImg from '../assets/gems/onyx.png';
import goldImg from '../assets/gems/gold.png';

import diamondCut from '../assets/gems-cutout/diamond.png';
import sapphireCut from '../assets/gems-cutout/sapphire.png';
import emeraldCut from '../assets/gems-cutout/emerald.png';
import rubyCut from '../assets/gems-cutout/ruby.png';
import onyxCut from '../assets/gems-cutout/onyx.png';

const GEM_SYMBOLS: Record<TokenColor, {
  emoji: string; color: string; label: string;
  image?: string; cutout?: string;
}> = {
  diamond: { emoji: '💎', color: '#e8e8e8', label: 'Diamond', image: diamondImg, cutout: diamondCut },
  sapphire: { emoji: '🔵', color: '#4169e1', label: 'Sapphire', image: sapphireImg, cutout: sapphireCut },
  emerald: { emoji: '🟢', color: '#2ecc71', label: 'Emerald', image: emeraldImg, cutout: emeraldCut },
  ruby: { emoji: '🔴', color: '#e74c3c', label: 'Ruby', image: rubyImg, cutout: rubyCut },
  onyx: { emoji: '⚫', color: '#2c3e50', label: 'Onyx', image: onyxImg, cutout: onyxCut },
  gold: { emoji: '🟡', color: '#f1c40f', label: 'Gold', image: goldImg },
};

interface GemTokenProps {
  color: TokenColor;
  count: number;
  onClick?: () => void;
  disabled?: boolean;
  small?: boolean;
  selectedCount?: number;
}

export function GemToken({ color, count, onClick, disabled, small, selectedCount = 0 }: GemTokenProps) {
  const gem = GEM_SYMBOLS[color];
  const hasImage = !!gem.image;
  const size = small ? 24 : 58;
  const offset = small ? 3 : 3;

  if (count === 0) return null;

  const totalWidth = size + offset * (count - 1);
  const clamped = Math.min(selectedCount, count);

  return (
    <button
      className={`gem-stack ${small ? 'gem-stack-small' : ''} ${disabled ? 'disabled' : ''}`}
      style={{ width: totalWidth, height: size, '--gem-color': gem.color } as React.CSSProperties}
      onClick={onClick}
      disabled={disabled || !onClick}
      title={`${count} ${gem.label}`}
    >
      {Array.from({ length: count }, (_, i) => {
        const isSelected = i >= count - clamped;
        const selectionIndex = isSelected ? i - (count - clamped) : -1;
        const spreadOffset = clamped === 2 && isSelected
          ? selectionIndex * (size * 0.55)
          : 0;
        const coinLeft = i * offset + spreadOffset;

        return (
          <div
            key={i}
            className={`gem-coin ${hasImage ? 'gem-coin-img' : ''} ${isSelected ? 'gem-coin-selected' : ''}`}
            style={{
              width: size,
              height: size,
              left: coinLeft,
              zIndex: i,
              boxShadow: i === count - 1
                ? `-${8 + count * 3}px ${2 + count}px ${12 + count * 4}px rgba(0,0,0,0.85), 0 0 ${4 + count * 2}px rgba(255,255,255,${Math.min(0.03 + count * 0.01, 0.08)}), inset 0 1px 1px rgba(255,255,255,0.1)`
                : '-4px 1px 6px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.1)',
              ...(hasImage ? { backgroundImage: `url(${gem.image})` } : {}),
            }}
          >
            {!hasImage && i === count - 1 && <span className="gem-emoji">{gem.emoji}</span>}
          </div>
        );
      })}
    </button>
  );
}

export { GEM_SYMBOLS };
