import { ChatMessage } from "@/lib/types";

export default function ChatBubble({ message }: { message: ChatMessage }) {
  const isAi = message.role === "ai";
  return (
    <div className={`flex ${isAi ? "justify-start" : "justify-end"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isAi
            ? "rounded-tl-sm bg-white border border-line text-ink"
            : "rounded-tr-sm bg-signal text-paper"
        }`}
      >
        {message.content}
      </div>
    </div>
  );
}
