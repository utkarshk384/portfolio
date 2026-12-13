import { useThemeStore } from "@/src/stores";
import styles from "./dive.module.css";

export function Horizon() {
  const { isDark, toggleTheme } = useThemeStore();
  return (
    <div className={styles.horizon}>
      <div className={styles.night} />
      <div className={styles.day} />
      <button
        type="button"
        className={styles.orbit}
        onClick={toggleTheme}
        aria-label={isDark ? "Sunrise" : "Moonrise"}
      />
    </div>
  );
}
