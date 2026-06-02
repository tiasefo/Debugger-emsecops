import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Bot, Send, X, MessageCircle, Maximize2, Minimize2, GripVertical, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

type Pos = { x: number; y: number };
type Size = { w: number; h: number };

const DEFAULT_SIZE: Size = { w: 380, h: 500 };
const EXPANDED_SIZE: Size = { w: 620, h: 720 };
const MIN_SIZE: Size = { w: 320, h: 360 };

export default function AssistantBot() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const loc = useLocation();

  const [pos, setPos] = useState<Pos>(() => ({
    x: window.innerWidth - DEFAULT_SIZE.w - 24,
    y: window.innerHeight - DEFAULT_SIZE.h - 24,
  }));
  const [fabPos, setFabPos] = useState<Pos>(() => ({
    x: window.innerWidth - 80,
    y: window.innerHeight - 80,
  }));
  const [size, setSize] = useState<Size>(DEFAULT_SIZE);

  const [messages, setMessages] = useState<{ role: "user" | "bot"; text: string }[]>([
    { role: "bot", text: "Hi! I'm Sentinel AI. Ask me about scans, compliance frameworks or troubleshooting." },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);

  const ctx = loc.pathname.replace("/", "") || "console-home";
  const scrollRef = useRef<HTMLDivElement>(null);

  // Drag state lives in a ref — no re-renders during mouse move.
  const dragRef = useRef<{
    kind: "window" | "fab" | "resize";
    offX: number; offY: number;
    startW?: number; startH?: number; startX?: number; startY?: number;
  } | null>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current; if (!d) return;
      if (d.kind === "window") {
        const nx = Math.min(Math.max(0, e.clientX - d.offX), window.innerWidth - size.w);
        const ny = Math.min(Math.max(0, e.clientY - d.offY), window.innerHeight - size.h);
        setPos({ x: nx, y: ny });
      } else if (d.kind === "fab") {
        const nx = Math.min(Math.max(0, e.clientX - d.offX), window.innerWidth - 56);
        const ny = Math.min(Math.max(0, e.clientY - d.offY), window.innerHeight - 56);
        setFabPos({ x: nx, y: ny });
      } else if (d.kind === "resize") {
        const dx = e.clientX - (d.startX || 0);
        const dy = e.clientY - (d.startY || 0);
        const nw = Math.max(MIN_SIZE.w, Math.min((d.startW || size.w) + dx, window.innerWidth - pos.x));
        const nh = Math.max(MIN_SIZE.h, Math.min((d.startH || size.h) + dy, window.innerHeight - pos.y));
        setSize({ w: nw, h: nh });
      }
    };
    const onUp = () => { dragRef.current = null; document.body.style.userSelect = ""; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [size.w, size.h, pos.x, pos.y]);

  const startWindowDrag = (e: React.MouseEvent) => {
    dragRef.current = { kind: "window", offX: e.clientX - pos.x, offY: e.clientY - pos.y };
    document.body.style.userSelect = "none";
  };
  const startFabDrag = (e: React.MouseEvent) => {
    dragRef.current = { kind: "fab", offX: e.clientX - fabPos.x, offY: e.clientY - fabPos.y };
    document.body.style.userSelect = "none";
  };
  const startResize = (e: React.MouseEvent) => {
    e.stopPropagation();
    dragRef.current = { kind: "resize", offX: 0, offY: 0, startW: size.w, startH: size.h, startX: e.clientX, startY: e.clientY };
    document.body.style.userSelect = "none";
  };

  const fabDownAt = useRef<{ x: number; y: number; time: number } | null>(null);
  const onFabMouseDown = (e: React.MouseEvent) => {
    fabDownAt.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    startFabDrag(e);
  };
  const onFabMouseUp = (e: React.MouseEvent) => {
    const d = fabDownAt.current; fabDownAt.current = null;
    if (!d) return;
    if (Math.abs(e.clientX - d.x) < 4 && Math.abs(e.clientY - d.y) < 4) {
      let nx = fabPos.x + 56 - size.w;
      let ny = fabPos.y - size.h - 8;
      nx = Math.min(Math.max(0, nx), window.innerWidth - size.w);
      ny = Math.min(Math.max(0, ny), window.innerHeight - size.h);
      setPos({ x: nx, y: ny });
      setOpen(true);
    }
  };

  const toggleExpand = () => {
    if (expanded) { setSize(DEFAULT_SIZE); setExpanded(false); }
    else {
      const w = Math.min(EXPANDED_SIZE.w, window.innerWidth - 32);
      const h = Math.min(EXPANDED_SIZE.h, window.innerHeight - 32);
      setSize({ w, h });
      setPos((p) => ({ x: Math.min(p.x, window.innerWidth - w), y: Math.min(p.y, window.innerHeight - h) }));
      setExpanded(true);
    }
  };

  const send = async () => {
    const t = input.trim(); if (!t) return;
    const history = messages.map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text }));
    setMessages((m) => [...m, { role: "user", text: t }]);
    setInput("");
    setThinking(true);
    try {
      const r: any = await api.chat(`[Context: /${ctx}] ${t}`, history);
      const reply = r?.message || r?.content || r?.response || "I couldn't get a response. Please try again.";
      setMessages((m) => [...m, { role: "bot", text: reply }]);
    } catch {
      setMessages((m) => [...m, { role: "bot", text: "Connection error. Check that the API is reachable." }]);
    } finally {
      setThinking(false);
    }
  };

  if (!open) {
    return (
      <button
        onMouseDown={onFabMouseDown}
        onMouseUp={onFabMouseUp}
        style={{ left: fabPos.x, top: fabPos.y }}
        className="fixed z-50 size-14 rounded-full bg-[var(--aws-orange)] hover:bg-[var(--aws-orange-hover)] text-[var(--aws-navy)] shadow-lg flex items-center justify-center transition-colors cursor-grab active:cursor-grabbing ring-4 ring-[var(--aws-orange)]/20"
        aria-label="Open Sentinel AI assistant — drag to move"
        title="Sentinel AI (drag to move, click to open)"
      >
        <MessageCircle className="size-7" />
      </button>
    );
  }

  return (
    <div style={{ left: pos.x, top: pos.y, width: size.w, height: size.h }}
         className="fixed z-50 bg-white rounded-2xl shadow-2xl border border-[var(--aws-border)] flex flex-col overflow-hidden">
      <div onMouseDown={startWindowDrag}
           className="bg-[var(--aws-navy)] text-white px-3 py-2.5 flex items-center gap-2 cursor-grab active:cursor-grabbing select-none">
        <GripVertical className="size-4 text-white/40" />
        <div className="size-8 rounded-full bg-[var(--aws-orange)] flex items-center justify-center shrink-0">
          <Bot className="size-4 text-[var(--aws-navy)]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm leading-tight">Sentinel AI</div>
          <div className="text-[10px] text-white/60 truncate">Context: /{ctx}</div>
        </div>
        <button onClick={toggleExpand} onMouseDown={(e)=>e.stopPropagation()}
                className="text-white/70 hover:text-white p-1 rounded hover:bg-white/10"
                aria-label={expanded ? "Restore size" : "Expand"}>
          {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </button>
        <button onClick={() => setOpen(false)} onMouseDown={(e)=>e.stopPropagation()}
                className="text-white/70 hover:text-white p-1 rounded hover:bg-white/10" aria-label="Close">
          <X className="size-4" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2 bg-[var(--aws-surface-alt)]">
        {messages.map((m, i) => (
          <div key={i}
               className={m.role === "user"
                 ? "ml-auto max-w-[80%] bg-[var(--aws-blue)] text-white text-sm rounded-lg rounded-br-sm px-3 py-2"
                 : "mr-auto max-w-[85%] bg-white text-[var(--aws-navy)] text-sm rounded-lg rounded-bl-sm px-3 py-2 border border-[var(--aws-border)]"}>
            {m.text}
          </div>
        ))}
        {thinking && (
          <div className="mr-auto max-w-[85%] bg-white text-[var(--aws-text-muted)] text-sm rounded-lg rounded-bl-sm px-3 py-2 border border-[var(--aws-border)] inline-flex items-center gap-2">
            <Loader2 className="size-3.5 animate-spin" /> Thinking…
          </div>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(); }}
            className="border-t border-[var(--aws-border)] p-2 flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)}
               disabled={thinking}
               placeholder="Ask about scans, ISO 27001, incidents..."
               className="flex-1 text-sm px-3 py-2 rounded border border-[var(--aws-border)] focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] disabled:opacity-50" />
        <button type="submit" disabled={thinking || !input.trim()} aria-label="Send"
                className="size-9 rounded bg-[var(--aws-orange)] hover:bg-[var(--aws-orange-hover)] text-[var(--aws-navy)] flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed">
          {thinking ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        </button>
      </form>

      <div onMouseDown={startResize}
           className="absolute bottom-0 right-0 size-4 cursor-nwse-resize z-10"
           title="Drag to resize"
           style={{ background: "linear-gradient(135deg, transparent 0 50%, var(--aws-border) 50% 60%, transparent 60% 70%, var(--aws-border) 70% 80%, transparent 80% 90%, var(--aws-border) 90% 100%)" }} />
    </div>
  );
}