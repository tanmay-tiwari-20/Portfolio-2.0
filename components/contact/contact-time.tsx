"use client";

import { Clock3 } from "lucide-react";
import { useEffect, useState } from "react";

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
});

export default function ContactTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    let timer: number;
    function tick() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const now = Date.now();
      setTime(clock.format(now));
      timer = window.setTimeout(tick, 60_000 - (now % 60_000));
    }
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return (
    <span>
      <Clock3 size={15} aria-hidden="true" />
      {time || "--:--"} IST
    </span>
  );
}
