// Figma의 낙서 캐릭터 (doodle/재무 · 건강 · 행복)
const SRC = { money: '/figma/doodle-money.svg', health: '/figma/doodle-health.svg', happy: '/figma/doodle-happy.svg' };

export default function Doodle({ kind, size = 36 }: { kind: keyof typeof SRC; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={SRC[kind]} width={size} height={size} alt="" style={{ flex: 'none', display: 'block' }} />;
}
