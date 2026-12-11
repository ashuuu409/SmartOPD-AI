import React, { useState } from 'react';
import { Send, ShieldAlert, RotateCcw, AlertCircle } from 'lucide-react';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  guardrailTriggered?: boolean;
  guardrailType?: string;
}

interface ChatPanelProps {
  role: 'patient' | 'receptionist' | 'admin';
  title: string;
  subtitle: string;
  initialGreeting: string;
  quickPrompts: string[];
  placeholder: string;
  liveSnapshot: unknown;
}

export function ChatPanel({
  role,
  title,
  subtitle,
  initialGreeting,
  quickPrompts,
  placeholder,
  liveSnapshot,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: initialGreeting,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function sendMessage(textToSend: string) {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          role,
          history: nextMessages.slice(-6).map((m) => ({
            sender: m.sender,
            text: m.text,
          })),
          liveSnapshot,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || 'Unable to contact SmartOPD AI right now.');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: data.reply,
          guardrailTriggered: Boolean(data.guardrailTriggered),
          guardrailType: data.guardrailType,
        },
      ]);
    } catch {
      setErrorMsg('Network error reaching the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleResetChat() {
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: initialGreeting,
      },
    ]);
    setErrorMsg(null);
  }

  return (
    <section className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden h-full min-h-[540px]">
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleResetChat}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Clear conversation"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Quick Prompt Chips (Interactive buttons) */}
      <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-2">
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isLoading}
            onClick={() => sendMessage(prompt)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-teal-600 hover:text-teal-700 transition-colors disabled:opacity-50 cursor-pointer text-left"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Message Thread */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-white">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.sender === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <span className="text-[11px] font-medium text-slate-400 mb-1">
              {msg.sender === 'user' ? 'You' : 'SmartOPD AI'}
              {msg.guardrailTriggered ? ' · Safety Guardrail Active' : ''}
            </span>
            <div
              className={`max-w-[88%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                msg.sender === 'user'
                  ? 'bg-teal-700 text-white'
                  : msg.guardrailTriggered
                  ? 'bg-amber-50 text-slate-900 border border-amber-300'
                  : 'bg-slate-50 text-slate-800 border border-slate-200'
              }`}
            >
              {msg.guardrailTriggered && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 mb-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {msg.guardrailType === 'privacy'
                      ? 'Privacy Protection Notice'
                      : 'Non-Clinical Safety Notice'}
                  </span>
                </div>
              )}
              {msg.text}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex flex-col items-start">
            <span className="text-[11px] font-medium text-slate-400 mb-1">
              SmartOPD AI
            </span>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm text-slate-500">
              Checking hospital directory and queue data...
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-4 border-t border-slate-200 bg-slate-50"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={placeholder}
            maxLength={500}
            className="flex-1 min-w-0 bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Send</span>
          </button>
        </div>
        <p className="text-[11px] text-slate-500 mt-2">
          Administrative and OPD navigation support only. Never enter personal phone numbers, Aadhaar IDs, or medical symptoms.
        </p>
      </form>
    </section>
  );
}
