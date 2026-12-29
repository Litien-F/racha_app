import {
  PLAYER_ATTRS,
  formatCardStat,
  playerCardAttributes,
  type Player,
  type PlayerVoteAverage,
} from "@/domain/player";
import styles from "./PlayerCard.module.css";

const SIZE = 168;
const CENTER = SIZE / 2;
const RADIUS = 52;

function axisPoint(index: number, value: number, radius: number): [number, number] {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / PLAYER_ATTRS.length;
  const distance = (Math.min(5, Math.max(0, value)) / 5) * radius;
  return [CENTER + distance * Math.cos(angle), CENTER + distance * Math.sin(angle)];
}

function polygon(values: number[], radius: number): string {
  return values.map((value, index) => axisPoint(index, value, radius).join(",")).join(" ");
}

export function SkillRadar({
  player,
}: {
  player: Pick<Player, "name" | "attributes"> & { voteAverage?: PlayerVoteAverage | null };
}) {
  const attributes = playerCardAttributes(player);
  const values = PLAYER_ATTRS.map((item) => attributes[item.key]);
  const rings = [1, 2, 3, 4, 5];

  return (
    <svg
      className={styles.radar}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={`Gráfico de habilidades de ${player.name}`}
    >
      {rings.map((ring) => (
        <polygon
          key={ring}
          className={styles.radarRing}
          points={polygon(
            PLAYER_ATTRS.map(() => ring),
            RADIUS,
          )}
        />
      ))}
      {PLAYER_ATTRS.map((item, index) => {
        const [x, y] = axisPoint(index, 5, RADIUS);
        return <line key={item.key} className={styles.radarAxis} x1={CENTER} y1={CENTER} x2={x} y2={y} />;
      })}
      <polygon className={styles.radarFill} points={polygon(values, RADIUS)} />
      {PLAYER_ATTRS.map((item, index) => {
        const [x, y] = axisPoint(index, attributes[item.key], RADIUS);
        return <circle key={item.key} className={styles.radarDot} cx={x} cy={y} r="2.4" />;
      })}
      {PLAYER_ATTRS.map((item, index) => {
        const [x, y] = axisPoint(index, 6.35, RADIUS);
        return (
          <text key={item.key} className={styles.radarLabel} x={x} y={y} textAnchor="middle" dominantBaseline="middle">
            {item.short} {formatCardStat(attributes[item.key])}
          </text>
        );
      })}
    </svg>
  );
}
