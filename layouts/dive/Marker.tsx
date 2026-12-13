import styles from "./dive.module.css";

type Props = { depth: number; active: boolean; slide?: boolean };

export function Marker({ depth, active, slide }: Props) {
  return (
    <span
      className={styles.marker}
      data-depth={depth}
      data-slide-stop={slide || undefined}
      data-active={active}
      aria-hidden="true"
    >
      <span>{depth} m</span>
    </span>
  );
}
