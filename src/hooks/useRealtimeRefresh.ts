import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Subscribe to postgres changes on one or more tables and call `onChange`
 * when any of them update. Debounced so a burst of changes triggers one refresh.
 */
export const useRealtimeRefresh = (
  tables: string[],
  onChange: () => void,
  channelName = "realtime-refresh"
) => {
  const cbRef = useRef(onChange);
  cbRef.current = onChange;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ping = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => cbRef.current(), 150);
    };

    const channel = supabase.channel(`${channelName}-${tables.join("-")}`);
    tables.forEach((table) => {
      channel.on(
        // @ts-ignore - postgres_changes typing
        "postgres_changes",
        { event: "*", schema: "public", table },
        ping
      );
    });
    channel.subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tables.join("|"), channelName]);
};
