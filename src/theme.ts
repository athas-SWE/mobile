export const colors = {
  green: '#0E3B2E',
  greenDark: '#08261E',
  greenMid: '#1F6B4A',
  greenSoft: '#E4F0E8',
  gold: '#C8963E',
  goldSoft: '#F8E7C3',
  cream: '#F4F0E8',
  card: '#FFFFFF',
  ink: '#1C1915',
  muted: '#6F6A62',
  line: '#E7E1D6',
  missed: '#8C4A38',
  missedSoft: '#F6E4DC',
  white: '#FFFFFF',
  shadow: 'rgba(14, 59, 46, 0.08)',
};

export const serif = 'Georgia';

export function completionShade(count: number, future: boolean): { background: string; color: string } {
  if (future) return { background: colors.white, color: colors.muted };
  if (count <= 0) return { background: '#E8E2D8', color: colors.ink };
  if (count === 1) return { background: '#D7E7DC', color: colors.ink };
  if (count === 2) return { background: '#B7D4C4', color: colors.ink };
  if (count === 3) return { background: '#7EAE96', color: colors.white };
  if (count === 4) return { background: '#3E7A5E', color: colors.white };
  return { background: colors.green, color: colors.white };
}
