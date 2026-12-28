"use client";

import { useText } from "./site-language";
import styles from "./home-hero.module.css";

export function HeroTitle({ title }: { title?: string }) {
  const t = useText();
  const Heading = title ? "h1" : "h2";
  const source = title?.split(/\s+/) ?? [];
  const split = Math.ceil(source.length / 2);
  const lines = title
    ? [source.slice(0, split).join(" "), source.slice(split).join(" ")]
    : ["That’s me.", "Here’s how I work."];
  return (
    <Heading className={styles.title}>
      {lines.filter(Boolean).map((line, i) => {
        const words = t(line).split(/\s+/);
        return (
          <span key={i}>
            {i === 1 && <br />}
            {words.map((word, j) => (
              <span key={j}>
                {j > 0 && " "}
                <span
                  data-play-word
                  data-hero-word={title ? true : undefined}
                  className={
                    j === words.length - 1 ? styles.emphasis : undefined
                  }
                >
                  {word}
                </span>
              </span>
            ))}
          </span>
        );
      })}
    </Heading>
  );
}
