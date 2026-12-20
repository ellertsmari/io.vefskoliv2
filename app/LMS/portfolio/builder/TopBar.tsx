import Image from "next/image";
import Link from "next/link";
import logoFull from "assets/logoFilled.svg";
import logoSymbol from "assets/logoSymbolFilled.svg";
import previewIcon from "public/portfolio/icons/preview.svg";
import publishIcon from "public/portfolio/icons/publish.svg";
import { Avatar } from "UIcomponents/avatar/Avatar";
import type { PortfolioUser } from "serverActions/portfolio/getPortfolioUser";
import styles from "./TopBar.module.css";

export default function TopBar({
  status,
  onPublish,
  isPublishing,
  publishDisabled,
  user,
}: {
  status: string;
  onPublish: () => void;
  isPublishing: boolean;
  publishDisabled: boolean;
  /** The signed-in student; null while loading or if it could not be read. */
  user: PortfolioUser | null;
}) {
  return (
    <header className={styles.topBar}>
      <div className={styles.left}>
        <Link className={styles.brand} href="/LMS/dashboard" aria-label="Back to Vefskólinn">
          <Image className={styles.logoFull} src={logoFull} alt="" width={199} height={56} />
          <Image className={styles.logoSymbol} src={logoSymbol} alt="" width={35} height={56} />
        </Link>
        <Link className={styles.backLink} href="/LMS/dashboard">
          <span aria-hidden="true">←</span> Back to Home
        </Link>
      </div>

      <div className={styles.status}>
        <span
          className={`${styles.statusDot} ${status === "Published" ? styles.published : status === "Unpublished changes" ? styles.unpublished : ""}`}
          aria-hidden="true"
        />
        {status}
      </div>

      <div className={styles.actions}>
        <a
          className={styles.actionButton}
          href="/LMS/portfolio/preview"
          target="_blank"
          rel="noopener"
        >
          <Image src={previewIcon} alt="" width={15} height={15} />
          Preview
        </a>
        <button
          className={styles.publishButton}
          type="button"
          disabled={publishDisabled || isPublishing}
          onClick={onPublish}
        >
          {isPublishing ? "Publishing…" : "Publish portfolio"}
          <Image src={publishIcon} alt="" width={15} height={15} />
        </button>
        <span className={styles.avatar} data-testid="builder-avatar">
          {user && <Avatar name={user.name} url={user.avatarUrl} size={36} />}
        </span>
      </div>
    </header>
  );
}
