import noble1 from './nobles/noble1.png';
import noble2 from './nobles/noble2.png';
import noble3 from './nobles/noble3.png';
import noble4 from './nobles/noble4.png';
import noble5 from './nobles/noble5.png';
import noble6 from './nobles/noble6.png';
import noble7 from './nobles/noble7.png';
import noble8 from './nobles/noble8.png';
import noble9 from './nobles/noble9.png';
import noble10 from './nobles/noble10.png';

const nobleImages: Record<number, string> = {
  1: noble1,
  2: noble2,
  3: noble3,
  4: noble4,
  5: noble5,
  6: noble6,
  7: noble7,
  8: noble8,
  9: noble9,
  10: noble10,
};

export function getNobleImage(id: number): string | null {
  return nobleImages[id] || null;
}
