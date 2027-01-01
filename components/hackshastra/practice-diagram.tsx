import {
  ArrowRight,
  Compass,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Rocket,
  Sparkles,
  Users,
} from "lucide-react";
import styles from "./practice-diagram.module.css";

type PracticeMode = "build" | "learn" | "lead";

function BuildVisual() {
  return (
    <div className={styles.buildGrid}>
      <div className={styles.inputs}>
        <div className={styles.miniCard} data-tilt="left">
          <span className={styles.miniTag}>
            <Sparkles size={11} strokeWidth={2.4} /> The Spark
          </span>
          <strong className={styles.miniTitle}>An idea.</strong>
          <span className={styles.miniSub}>Starts on a napkin</span>
        </div>

        <span className={styles.plusBadge} aria-hidden="true">
          <Plus size={14} strokeWidth={3} />
        </span>

        <div className={styles.miniCard} data-tilt="right">
          <span className={styles.miniTag}>
            <Users size={11} strokeWidth={2.4} /> The Collective
          </span>
          <strong className={styles.miniTitle}>Your people.</strong>
          <span className={styles.miniSub}>Builders who show up</span>
        </div>
      </div>

      <div className={styles.ticket}>
        <div className={styles.ticketTop}>
          <span className={styles.ticketPill}>Made together</span>
          <Rocket size={15} strokeWidth={2.2} />
        </div>
        <div className={styles.ticketBody}>
          <span className={styles.ticketKicker}>The first</span>
          <strong className={styles.ticketHero}>DEMO.</strong>
        </div>
        <div className={styles.ticketDivider} aria-hidden="true" />
        <p className={styles.ticketFoot}>
          From “what if” to <span>“we made it.”</span>
        </p>
      </div>
    </div>
  );
}

function LearnVisual() {
  return (
    <div className={styles.learnFlow}>
      <div className={styles.flowCard} data-tone="paper">
        <span className={styles.flowBadge}>01 · Start</span>
        <strong className={styles.flowTitle}>Your idea.</strong>
        <span className={styles.flowSub}>Raw, rough &amp; real</span>
      </div>

      <div className={styles.flowConnector} aria-hidden="true">
        <ArrowRight size={15} strokeWidth={2.5} />
      </div>

      <div className={styles.flowCard} data-tone="red">
        <span className={styles.flowIcon}>
          <MessageSquare size={15} strokeWidth={2.2} />
        </span>
        <span className={styles.flowBadgeDark}>02 · Mentor loop</span>
        <strong className={styles.flowTitle}>Feedback.</strong>
        <span className={styles.flowSub}>Fresh eyes, sharp direction</span>
      </div>

      <div className={styles.flowConnector} aria-hidden="true">
        <ArrowRight size={15} strokeWidth={2.5} />
      </div>

      <div className={styles.flowCard} data-tone="dark">
        <span className={styles.flowBadgeCream}>03 · Ship v2</span>
        <strong className={styles.flowTitle}>Next version.</strong>
        <span className={styles.flowSub}>
          <RefreshCw size={11} strokeWidth={2.4} /> Better every time
        </span>
      </div>
    </div>
  );
}

function LeadVisual() {
  return (
    <div className={styles.leadBoard}>
      <div className={styles.chapterRow}>
        <div className={styles.chapterPass} data-tilt="left">
          <div className={styles.passTop}>
            <span className={styles.passDot} />
            <span>Active chapter</span>
          </div>
          <strong className={styles.passName}>IPEC</strong>
          <span className={styles.passCity}>
            <MapPin size={11} strokeWidth={2.3} /> Ghaziabad
          </span>
        </div>

        <div className={styles.chapterPass} data-tilt="right">
          <div className={styles.passTop}>
            <span className={styles.passDot} />
            <span>Active chapter</span>
          </div>
          <strong className={styles.passName}>SRM–AP</strong>
          <span className={styles.passCity}>
            <MapPin size={11} strokeWidth={2.3} /> Amaravati
          </span>
        </div>
      </div>

      <div className={styles.hubStrip}>
        <span className={styles.hubPill}>
          <Compass size={13} strokeWidth={2.4} /> A shared start
        </span>
        <strong className={styles.hubTitle}>MORE PLACES.</strong>
      </div>

      <div className={styles.nextChapter}>
        <div>
          <span className={styles.nextLabel}>The next chapter?</span>
          <strong className={styles.nextTitle}>Your campus.</strong>
        </div>
        <span className={styles.nextStamp}>Bring it home →</span>
      </div>
    </div>
  );
}

export default function PracticeDiagram({ mode }: { mode: PracticeMode }) {
  return (
    <div className={styles.diagram} aria-hidden="true">
      {mode === "build" && <BuildVisual />}
      {mode === "learn" && <LearnVisual />}
      {mode === "lead" && <LeadVisual />}
    </div>
  );
}
