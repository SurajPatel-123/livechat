"use client";

import { useCallback, useRef } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

/**
 * Returns an onType() function to call on every keypress.
 * Sends a "typing" event immediately, and clears it after 2s of inactivity.
 */
export function useTyping(conversationId: Id<"conversations">) {
  const setTyping = useMutation(api.messages.setTyping);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onType = useCallback(() => {
    setTyping({ conversationId, isTyping: true });

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setTyping({ conversationId, isTyping: false });
    }, 2000);
  }, [conversationId, setTyping]);

  const onSend = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setTyping({ conversationId, isTyping: false });
  }, [conversationId, setTyping]);

  return { onType, onSend };
}
