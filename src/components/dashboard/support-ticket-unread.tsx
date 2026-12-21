"use client";

import { useEffect, useRef, useState } from "react";

import { getSupportTicketSummary } from "@/lib/api-client";

export function SupportTicketUnread({
  role,
}: {
  role: "USER" | "OPERATOR" | "ADMIN";
}) {
  const [count, setCount] = useState(0);
  const inFlightRef = useRef(false);

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      if (inFlightRef.current) {
        return;
      }
      inFlightRef.current = true;
      try {
        const result = await getSupportTicketSummary();
        if (active) setCount(result.unreadCount);
      } catch {
        // Keep the last known count.
      } finally {
        inFlightRef.current = false;
      }
    };

    void refresh();
    const intervalId = window.setInterval(() => {
      void refresh();
    }, 7_000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [role]);

  if (count <= 0) return null;
  return (
    <span className="bg-primary text-primary-foreground flex size-5 items-center justify-center rounded-full text-[10px] font-bold">
      {count > 99 ? "99+" : count}
    </span>
  );
}
