import styles from "./dive.module.css";

type Props = { depth: number; active: boolean };

export function Marker({ depth, active }: Props) {
  return (
    <span
      className={styles.marker}
      data-depth={depth}
      data-active={active}
      aria-hidden="true"
    >
      <span>{depth} m</span>
    </span>
  );
}
