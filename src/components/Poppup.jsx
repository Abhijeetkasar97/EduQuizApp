import React, { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, Trash2, Loader2, Sparkles } from 'lucide-react';
import { generateChatReply } from '../services/generateContent';

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  text: "Hi! I'm your EduQuiz AI Study Assistant. Ask me anything about JavaScript, React, Node.js, Python, Linux, DevOps, Cloud, Networking, Databases, or quiz explanations!",
};

function renderMessageText(text) {
  const segments = String(text || '').split(/(```[\s\S]*?```)/g);
  return segments.map((segment, index) => {
    if (segment.startsWith('```') && segment.endsWith('```')) {
      const inner = segment.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
      return (
        <pre
          key={index}
          className="my-2 p-2.5 rounded-lg bg-black/50 border border-white/10 text-xs font-mono text-teal-200 overflow-x-auto"
        >
          <code>{inner.trim()}</code>
        </pre>
      );
    }

    const inlineParts = segment.split(/(`[^`]+`)/g);
    return (
      <span key={index}>
        {inlineParts.map((part, i) =>
          part.startsWith('`') && part.endsWith('`') ? (
            <code
              key={i}
              className="px-1 py-0.5 rounded bg-black/40 text-teal-300 font-mono text-xs"
            >
              {part.slice(1, -1)}
            </code>
          ) : (
            part
          )
        )}
      </span>
    );
  });
}

function formatChatError(error) {
  const code = error?.code;
  if (code === 'GEMINI_KEY_MISSING') {
    return 'AI service is not configured yet: set GEMINI_API_KEY in backend/.env and restart the backend server.';
  }
  if (code === 'GEMINI_AUTH_ERROR') {
    return 'Gemini API authentication failed (401): please verify GEMINI_API_KEY in backend/.env.';
  }
  if (code === 'GEMINI_PERMISSION_DENIED') {
    return 'Gemini API access denied (403): enable generativelanguage.googleapis.com in Google Cloud and check API key restrictions.';
  }
  if (code === 'GEMINI_QUOTA_EXCEEDED' || code === 'RATE_LIMITED') {
    return 'Rate limit or quota exceeded (429). Please wait a moment and try again.';
  }
  if (code === 'BACKEND_UNREACHABLE') {
    return error.message;
  }
  return error?.message || 'Unable to reach the AI assistant right now. Please try again.';
}

const AIInteractionPopup = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [userInput, setUserInput] = useState('');
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const handleSend = async () => {
    const trimmed = userInput.trim();
    if (!trimmed || loading) return;

    const userMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setUserInput('');
    setLoading(true);

    try {
      const replyText = await generateChatReply(nextMessages);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-assistant`,
          role: 'assistant',
          text: replyText || 'I could not generate a response. Please try rephrasing your question.',
        },
      ]);
    } catch (error) {
      console.error('AI Chat Error:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-error`,
          role: 'assistant',
          text: formatChatError(error),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearChat = () => {
    if (loading) return;
    setMessages([INITIAL_MESSAGE]);
  };

  return (
    <div className="fixed bottom-5 right-5 z-[1000]">
      {isOpen && (
        <div className="mb-3 w-[340px] sm:w-[390px] bg-gray-900/95 backdrop-blur-md border border-teal-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-gray-800/90 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-teal-500/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-teal-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white leading-tight">EduQuiz AI Assistant</h3>
                <p className="text-[11px] text-teal-400">Study &amp; Quiz Helper</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearChat}
                disabled={loading}
                title="Clear conversation"
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="p-4 space-y-3 h-[330px] overflow-y-auto">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap break-words leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-teal-500 text-white rounded-br-sm'
                      : msg.isError
                      ? 'bg-red-500/20 border border-red-500/30 text-red-200 rounded-bl-sm'
                      : 'bg-gray-800 border border-white/10 text-gray-100 rounded-bl-sm'
                  }`}
                >
                  {msg.role === 'assistant' && !msg.isError
                    ? renderMessageText(msg.text)
                    : msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-800 border border-white/10 text-gray-300 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-sm flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-400" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 bg-gray-800/80 border-t border-white/10">
            <div className="flex items-end gap-2">
              <textarea
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question... (Enter to send)"
                rows={2}
                className="flex-1 bg-gray-900/90 text-white text-sm placeholder-gray-400 border border-white/15 rounded-xl px-3 py-2 resize-none focus:outline-none focus:border-teal-500"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={loading || !userInput.trim()}
                aria-label="Send message"
                className="p-2.5 rounded-xl bg-teal-500 text-white hover:bg-teal-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toggle Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? 'Close AI Assistant' : 'Open AI Assistant'}
          className="w-14 h-14 rounded-full bg-gradient-to-br from-teal-500 to-blue-600 text-white shadow-lg shadow-teal-500/25 hover:scale-105 active:scale-95 transition-transform flex items-center justify-center border border-white/20"
        >
          {isOpen ? <X className="w-6 h-6" /> : <Bot className="w-7 h-7" />}
        </button>
      </div>
    </div>
  );
};

export default AIInteractionPopup;
