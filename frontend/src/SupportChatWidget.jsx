import { useEffect, useRef, useState } from 'react';
import { Bot, MessageCircle, Send, X } from 'lucide-react';
import { api, ApiResponseError } from './api';

const WELCOME_MESSAGE = 'سلام! من دستیار پشتیبانی علم‌یار هستم. چطور می‌توانم راهنمایی‌تان کنم؟';

export default function SupportChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: WELCOME_MESSAGE }
  ]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, isOpen]);

  const sendMessage = async () => {
    const content = message.trim();
    if (!content || isTyping) return;

    const userMessage = { role: 'user', content };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setMessage('');
    setIsTyping(true);

    try {
      const response = await api.sendSupportMessage(updatedMessages.slice(-10));
      if (typeof response.reply !== 'string' || !response.reply.trim()) {
        throw new Error('Empty support response');
      }
      setMessages(previous => [...previous, { role: 'assistant', content: response.reply.trim() }]);
    } catch (error) {
      const errorMessage = error instanceof ApiResponseError
        ? error.message
        : 'ارتباط با دستیار برقرار نشد. لطفاً بعداً تلاش کنید یا از بخش ارسال تیکت کمک بگیرید.';
      setMessages(previous => [...previous, { role: 'assistant', content: errorMessage }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  };

  return (
    <div className="fixed bottom-5 right-4 z-50 sm:bottom-6 sm:right-6" dir="rtl">
      {isOpen && (
        <section
          id="support-chat-panel"
          role="dialog"
          aria-label="گفتگو با دستیار پشتیبانی"
          className="mb-3 flex h-[min(34rem,calc(100vh-7rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <header className="flex items-center justify-between bg-indigo-700 px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
                <Bot className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-bold">دستیار پشتیبانی علم‌یار</h2>
                <p className="text-xs text-indigo-100">راهنمایی دربارهٔ امکانات پلتفرم</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="بستن گفتگو"
              className="rounded-lg p-2 text-indigo-100 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
            {messages.map((item, index) => (
              <div
                key={`${item.role}-${index}`}
                className={`flex ${item.role === 'user' ? 'justify-start' : 'justify-end'}`}
              >
                <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm leading-6 ${
                  item.role === 'user'
                    ? 'rounded-br-sm bg-indigo-600 text-white'
                    : 'rounded-bl-sm border border-slate-200 bg-white text-slate-700'
                }`}>
                  {item.content}
                </p>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-end" role="status" aria-label="دستیار در حال تایپ است">
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-slate-200 bg-white p-3">
            <div className="flex items-end gap-2">
              <textarea
                value={message}
                onChange={event => setMessage(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                maxLength={2000}
                placeholder="پیام خود را بنویسید..."
                aria-label="پیام برای دستیار"
                className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="button"
                onClick={() => void sendMessage()}
                disabled={!message.trim() || isTyping}
                aria-label="ارسال پیام"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 px-1 text-[10px] text-slate-400">Enter برای ارسال و Shift+Enter برای خط جدید</p>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen(open => !open)}
        aria-expanded={isOpen}
        aria-controls="support-chat-panel"
        aria-label={isOpen ? 'بستن دستیار پشتیبانی' : 'گفتگو با دستیار پشتیبانی'}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg transition hover:scale-105 hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200"
      >
        {isOpen ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
