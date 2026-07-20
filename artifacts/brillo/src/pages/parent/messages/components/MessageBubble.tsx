import { fmtTimestamp } from "@/lib/fmt";
import type { ConversationMessage } from "@workspace/api-client-react";

export function MessageBubble({ message, isMe }: { message: ConversationMessage; isMe: boolean }) {
  return (
    <div className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
      {!isMe && (
        <span className="text-[10px] text-muted-foreground font-medium mb-0.5 px-1">{message.senderName}</span>
      )}
      <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
        isMe
          ? "bg-primary text-primary-foreground rounded-br-sm"
          : "bg-muted text-foreground rounded-bl-sm"
      }`}>
        {message.content}
        <div className={`text-xs mt-1 ${isMe ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
          {fmtTimestamp(message.sentAt)}
        </div>
      </div>
    </div>
  );
}
