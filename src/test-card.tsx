import { createRoot } from 'react-dom/client';
import { CardView } from './components/CardView';
import { NobleView } from './components/NobleView';
import type { Card, Noble } from './data/types';
import './index.css';

const sampleCards: Card[] = [
  { id: 1, tier: 1, gem: 'diamond', points: 0, cost: { sapphire: 3, diamond: 0, emerald: 0, ruby: 0, onyx: 0 } },
  { id: 2, tier: 1, gem: 'ruby', points: 1, cost: { diamond: 2, sapphire: 1, emerald: 1, ruby: 0, onyx: 1 } },
  { id: 3, tier: 2, gem: 'sapphire', points: 2, cost: { diamond: 3, emerald: 2, ruby: 0, onyx: 2, sapphire: 0 } },
  { id: 4, tier: 3, gem: 'emerald', points: 4, cost: { diamond: 3, sapphire: 3, ruby: 3, onyx: 0, emerald: 0 } },
  { id: 5, tier: 2, gem: 'onyx', points: 3, cost: { diamond: 0, sapphire: 5, emerald: 3, ruby: 0, onyx: 0 } },
  { id: 6, tier: 1, gem: 'emerald', points: 0, cost: { ruby: 2, onyx: 1, diamond: 0, sapphire: 0, emerald: 0 } },
];

const sampleNoble: Noble = {
  id: 1, points: 3,
  requirements: { diamond: 3, sapphire: 3, emerald: 0, ruby: 0, onyx: 0 },
};

function TestCard() {
  return (
    <div style={{
      minHeight: '100vh',
      background: '#0d1117',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '40px',
      gap: '40px',
    }}>
      <h1 style={{
        fontFamily: "'Cinzel Decorative', serif",
        color: '#c0c0c0',
        fontSize: '1.5rem',
        letterSpacing: '0.1em',
      }}>
        Card Styling Test
      </h1>

      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: '#7d8590', fontSize: '0.75rem', marginBottom: '8px' }}>Normal (1x)</div>
          <CardView card={sampleCards[1]} affordable />
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: '#7d8590', fontSize: '0.75rem', marginBottom: '8px' }}>Normal (1x)</div>
          <CardView card={sampleCards[2]} />
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: '#7d8590', fontSize: '0.75rem', marginBottom: '8px' }}>Normal (1x)</div>
          <CardView card={sampleCards[3]} />
        </div>
      </div>

      <div style={{
        display: 'flex',
        gap: '32px',
        alignItems: 'flex-start',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: '#7d8590', fontSize: '0.75rem', marginBottom: '8px' }}>Scaled 2x</div>
          <div style={{ transform: 'scale(2)', transformOrigin: 'top center', marginBottom: '180px' }}>
            <CardView card={sampleCards[1]} affordable />
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: '#7d8590', fontSize: '0.75rem', marginBottom: '8px' }}>Scaled 2x</div>
          <div style={{ transform: 'scale(2)', transformOrigin: 'top center', marginBottom: '180px' }}>
            <CardView card={sampleCards[2]} />
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: '#7d8590', fontSize: '0.75rem', marginBottom: '8px' }}>Scaled 2x</div>
          <div style={{ transform: 'scale(2)', transformOrigin: 'top center', marginBottom: '180px' }}>
            <CardView card={sampleCards[3]} />
          </div>
        </div>
      </div>

      <h2 style={{ color: '#7d8590', fontSize: '0.9rem', letterSpacing: '0.08em' }}>ALL GEM TYPES</h2>
      <div style={{ display: 'flex', gap: '32px', alignItems: 'flex-start' }}>
        {sampleCards.map(card => (
          <div key={card.id} style={{ transform: 'scale(1.8)', transformOrigin: 'top center', marginBottom: '140px' }}>
            <CardView card={card} />
          </div>
        ))}
      </div>

      <h2 style={{ color: '#7d8590', fontSize: '0.9rem', letterSpacing: '0.08em' }}>COMPACT</h2>
      <div style={{ display: 'flex', gap: '16px' }}>
        {sampleCards.map(card => (
          <CardView key={card.id} card={card} compact />
        ))}
      </div>

      <h2 style={{ color: '#7d8590', fontSize: '0.9rem', letterSpacing: '0.08em' }}>NOBLE</h2>
      <div style={{ transform: 'scale(2)', transformOrigin: 'top center', marginBottom: '100px' }}>
        <NobleView noble={sampleNoble} />
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<TestCard />);
