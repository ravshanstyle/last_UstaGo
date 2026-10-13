"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { createClient } from "@/lib/supabase/client";
import { cn, formatDateTime, initials } from "@/lib/utils";
import type { AppUser, Message } from "@/types/database";

interface ChatParticipant {
  id: string;
  name: string;
  surname: string;
  avatar: string | null;
}

/** TZ 3.6: buyurtma kontekstiga bog'langan realtime chat. */
export function OrderChat({
  orderId,
  currentUser,
  participants,
  initialMessages,
  locked,
}: {
  orderId: string;
  currentUser: AppUser;
  participants: ChatParticipant[];
  initialMessages: Message[];
  locked: boolean;
}) {
  const { t, lang } = useI18n();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, []);

  useEffect(scrollToBottom, [messages, scrollToBottom]);

  // Supabase Realtime — yangi xabarlar darhol ko'rinadi.
  useEffect(() => {
    if (locked) return;
    const supabase = createClient();

    const channel = supabase
      .channel(`order-messages-${orderId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `order_id=eq.${orderId}` },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) =>
            prev.some((item) => item.id === incoming.id) ? prev : [...prev, incoming],
          );
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId, locked]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;

    setSending(true);
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_id: orderId, message: value }),
    });
    setSending(false);

    if (response.ok) {
      const result = await response.json();
      setText("");
      setMessages((prev) =>
        prev.some((item) => item.id === result.message.id) ? prev : [...prev, result.message],
      );
    }
  }

  function participantOf(senderId: string): ChatParticipant | undefined {
    return participants.find((person) => person.id === senderId);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("chat.title")}</CardTitle>
      </CardHeader>

      {locked ? (
        <CardBody>
          <p className="muted">{t("chat.locked")}</p>
        </CardBody>
      ) : (
        <>
          <div ref={listRef} className="scroll-thin max-h-96 space-y-3 overflow-y-auto px-5 py-4">
            {messages.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-muted">{t("chat.empty")}</p>
            ) : (
              messages.map((message) => {
                const mine = message.sender_id === currentUser.id;
                const person = participantOf(message.sender_id);

                return (
                  <div
                    key={message.id}
                    className={cn("flex items-end gap-2", mine && "flex-row-reverse")}
                  >
                    <Avatar
                      src={person?.avatar}
                      fallback={initials(person?.name, person?.surname)}
                      size={30}
                    />
                    <div className={cn("max-w-[75%]", mine && "text-right")}>
                      <div
                        className={cn(
                          "inline-block rounded-2xl px-3.5 py-2 text-sm",
                          mine
                            ? "rounded-br-md bg-brand-600 text-white"
                            : "rounded-bl-md bg-slate-100 text-ink",
                        )}
                      >
                        {message.message}
                      </div>
                      <p className="mt-1 text-[11px] text-ink-light">
                        {mine ? t("chat.you") : (person?.name ?? "")} ·{" "}
                        {formatDateTime(message.created_at, lang)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={send} className="flex gap-2 border-t border-slate-100 p-4">
            <Input
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={t("chat.placeholder")}
              maxLength={2000}
              aria-label={t("chat.placeholder")}
            />
            <Button type="submit" size="icon" loading={sending} disabled={!text.trim()}>
              {!sending && <Send className="h-4 w-4" />}
            </Button>
          </form>
        </>
      )}
    </Card>
  );
}
