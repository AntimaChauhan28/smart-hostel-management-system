import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Sparkles, Send, Bot, User, Wrench, Building, Megaphone, FileText } from 'lucide-react';

export const AiAssistantView: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([
    {
      sender: 'ai',
      text: 'Hello! I am your Smart Hostel AI Assistant powered by Gemini. How can I assist you today? You can ask about maintenance triage, room allocation recommendations, or draft official hostel notice announcements.',
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleSend = async (customPrompt?: string) => {
    const textToSend = customPrompt || inputPrompt;
    if (!textToSend.trim()) return;

    const newMsgs = [...messages, { sender: 'user' as const, text: textToSend }];
    setMessages(newMsgs);
    if (!customPrompt) setInputPrompt('');
    setIsLoading(true);

    try {
      const res = await apiFetch('/api/ai/assistant', {
        method: 'POST',
        body: JSON.stringify({ prompt: textToSend }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages([...newMsgs, { sender: 'ai', text: data.answer }]);
      } else {
        const err = await res.json();
        setMessages([...newMsgs, { sender: 'ai', text: 'Error: ' + (err.error || 'Gemini API call failed') }]);
      }
    } catch (e: any) {
      setMessages([...newMsgs, { sender: 'ai', text: 'Request error: ' + e.message }]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickPrompts = [
    {
      title: 'Draft Hostel Notice',
      text: 'Draft an official hostel notice regarding upcoming water pipeline maintenance on Saturday between 10 AM and 2 PM.',
      icon: Megaphone,
    },
    {
      title: 'Maintenance Advisory',
      text: 'What are standard preventive maintenance steps for Wi-Fi routers experiencing high evening traffic in hostel blocks?',
      icon: Wrench,
    },
    {
      title: 'Room Allocation Policy',
      text: 'Suggest a fair room allocation policy for merging 2nd year and 3rd year CSE students in Block A.',
      icon: Building,
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-gradient-to-r from-indigo-900 via-violet-900 to-slate-900 text-white p-6 rounded-3xl shadow-xl flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <span className="bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full">
              Server-Side Gemini AI
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight mt-1 flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <span>Smart Hostel AI Copilot</span>
          </h1>
          <p className="text-slate-300 text-xs mt-1">
            Automated maintenance triage, policy drafting, and resident query support.
          </p>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {quickPrompts.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={idx}
              onClick={() => handleSend(item.text)}
              className="p-3.5 bg-white rounded-2xl border border-slate-200/80 text-left hover:border-indigo-500 hover:shadow-md transition-all group"
            >
              <div className="flex items-center space-x-2 text-indigo-600 font-bold text-xs group-hover:text-indigo-700">
                <Icon className="w-4 h-4" />
                <span>{item.title}</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{item.text}</p>
            </button>
          );
        })}
      </div>

      {/* Chat Window */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm flex flex-col h-[480px] overflow-hidden">
        {/* Messages */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex items-start space-x-3 ${m.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}
            >
              <div
                className={`p-2 rounded-2xl shrink-0 ${
                  m.sender === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-amber-300'
                }`}
              >
                {m.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`p-3.5 rounded-2xl text-xs max-w-xl leading-relaxed whitespace-pre-line ${
                  m.sender === 'user'
                    ? 'bg-indigo-600 text-white font-medium'
                    : 'bg-slate-50 text-slate-800 border border-slate-200/80'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center space-x-2 text-slate-400 text-xs italic p-2">
              <Sparkles className="w-4 h-4 animate-spin text-amber-400" />
              <span>Gemini AI is generating response...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-slate-50 border-t border-slate-200/80 flex items-center space-x-2">
          <input
            type="text"
            placeholder="Ask AI Assistant anything about hostel operations..."
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1 bg-white border border-slate-200 px-4 py-2.5 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <button
            onClick={() => handleSend()}
            disabled={isLoading || !inputPrompt.trim()}
            className="p-2.5 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 shadow-md shadow-indigo-600/20 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
