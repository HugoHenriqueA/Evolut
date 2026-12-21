import Image from "next/image";
import styles from "./auth-interlude.module.css";

export function LoadingScreen({ label }: { label: string }) {
  return (
    <main className="evolut-auth-screen">
      <p className={styles.status} role="status">{label}</p>
    </main>
  );
}

export default function AuthInterlude({ label }: { label: string }) {
  return (
    <main className={`evolut-auth-screen ${styles.screen}`}>
      <div className="sr-only" role="status">
        {label}
      </div>
      <div className={styles.stage}>
        <div className={styles.trails} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className={styles.lockup}>
          <Image
            className={styles.logo}
            src="/favicon/evolut.svg"
            alt=""
            width={88}
            height={88}
            unoptimized
            loading="eager"
          />
          <span className={styles.name}>
            Evolut <span>Fit</span>
          </span>
        </div>
      </div>
    </main>
  );
}
