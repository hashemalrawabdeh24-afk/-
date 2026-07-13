/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { LifeFlow, AISuggestion } from '../types';
import { 
  Sparkles, Brain, Compass, HelpCircle, AlertCircle, 
  RefreshCw, Check, ArrowRight, Send, User, Bot, PlusCircle, Trash2, LayoutGrid, Sparkle,
  ArrowUp, ArrowDown, X
} from 'lucide-react';

interface UserProfile {
  name: string;
  avatarUrl?: string;
  provider: 'google' | 'facebook';
}

interface AIAssistantProps {
  onFlowGenerated: (flow: LifeFlow) => void;
  onApplyOptimization: (flowId: string, suggestion: AISuggestion) => void;
  activeFlow: LifeFlow | null;
  language: 'ar' | 'en';
  userProfile?: UserProfile | null;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  parsedFlow: LifeFlow | null;
  cleanText: string;
}

export default function AIAssistant({
  onFlowGenerated,
  onApplyOptimization,
  activeFlow,
  language,
  userProfile = null
}: AIAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  
  // For Optimizations
  const [optimizing, setOptimizing] = useState(false);
  const [optError, setOptError] = useState<string | null>(null);
  const [lastSuggestion, setLastSuggestion] = useState<AISuggestion | null>(null);
  const [applied, setApplied] = useState(false);
  const [showOptimizePanel, setShowOptimizePanel] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);
  const [showScrollBtns, setShowScrollBtns] = useState({ top: false, bottom: false });
  const isAr = language === 'ar';

  const handleScroll = () => {
    const container = chatContainerRef.current;
    if (!container) return;
    
    const { scrollTop, scrollHeight, clientHeight } = container;
    const canScrollTop = scrollTop > 250;
    const canScrollBottom = scrollHeight - scrollTop - clientHeight > 120;
    
    setShowScrollBtns({ top: canScrollTop, bottom: canScrollBottom });
  };

  const scrollToTop = () => {
    chatContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  };

  // Helper to parse flowchart out of AI's text message
  const parseMessageText = (text: string): { cleanText: string; parsedFlow: LifeFlow | null } => {
    const startTag = '[FLOW_JSON_START]';
    const endTag = '[FLOW_JSON_END]';
    
    const startIndex = text.indexOf(startTag);
    const endIndex = text.indexOf(endTag);
    
    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
      const cleanText = (text.substring(0, startIndex) + '\n' + text.substring(endIndex + endTag.length)).trim();
      const jsonStr = text.substring(startIndex + startTag.length, endIndex).trim();
      try {
        const flow = JSON.parse(jsonStr);
        return { cleanText, parsedFlow: flow };
      } catch (e) {
        console.error('Failed to parse flow JSON from message', e);
        return { cleanText: text, parsedFlow: null };
      }
    }
    
    return { cleanText: text, parsedFlow: null };
  };

  // Check Gemini Key and set initial greeting
  useEffect(() => {
    fetch('/api/config')
      .then(res => res.json())
      .then(data => {
        setHasKey(data.hasGeminiKey);
      })
      .catch(() => {
        setHasKey(false);
      });

    // Initial greeting
    const nameStr = userProfile?.name ? (isAr ? ` يا ${userProfile.name}` : `, ${userProfile.name}`) : '';
    const greetingText = isAr 
      ? `أهلاً بك${nameStr}! أنا مساعدك الذكي لعلوم السلوك وهندسة العادات والقرارات اليومية. 🧠✨\n\nيمكنك أن تسألني عن أي شيء تريده! سأجيبك عن الأسئلة العامة والعلمية، تنظيم الوقت، العادات الذرية، أو حتى تصميم مخططات روتينية منطقية ومخصصة لك تماماً.\n\nجرّب سؤالي عن عاداتك أو اطلب روتيناً مخصصاً وسأقوم ببنائه فوراً!`
      : `Hello${nameStr}! I am your behavioral science and habit engineering AI Assistant. 🧠✨\n\nFeel free to ask me anything! I can answer general knowledge questions, discuss atomic habits, help you structure your day, or generate completely customized logical workflows.\n\nAsk me any question or request a custom routine flowchart, and I will draft it instantly!`;

    const parsed = parseMessageText(greetingText);
    setMessages([
      {
        id: 'welcome',
        sender: 'ai',
        text: greetingText,
        cleanText: parsed.cleanText,
        parsedFlow: parsed.parsedFlow,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  }, [isAr, userProfile]);

  // Auto-scroll chat to the bottom
  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSendMessage = async (e?: React.FormEvent, customText?: string) => {
    e?.preventDefault();
    const textToSend = customText || input;
    if (!textToSend.trim() || loading) return;

    // Add user message
    const userMsg: ChatMessage = {
      id: 'msg_' + Date.now() + '_user',
      sender: 'user',
      text: textToSend,
      cleanText: textToSend,
      parsedFlow: null,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    if (!customText) setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: updatedMessages.map(m => ({ sender: m.sender, text: m.text })),
          language,
          userName: userProfile?.name
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch AI response');
      }

      const data = await response.json();
      const rawAiText = data.text || '';
      
      const parsed = parseMessageText(rawAiText);

      const aiMsg: ChatMessage = {
        id: 'msg_' + Date.now() + '_ai',
        sender: 'ai',
        text: rawAiText,
        cleanText: parsed.cleanText,
        parsedFlow: parsed.parsedFlow,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err: any) {
      console.error(err);
      const errMsg: ChatMessage = {
        id: 'msg_' + Date.now() + '_err',
        sender: 'ai',
        text: isAr 
          ? 'عذراً، واجهت مشكلة في الاتصال بالذكاء الاصطناعي حالياً.' 
          : 'Sorry, I encountered an issue communicating with the AI server.',
        cleanText: isAr 
          ? 'عذراً، واجهت مشكلة في الاتصال بالذكاء الاصطناعي حالياً.' 
          : 'Sorry, I encountered an issue communicating with the AI server.',
        parsedFlow: null,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleOptimize = async () => {
    if (!activeFlow) return;

    setOptimizing(true);
    setOptError(null);
    setApplied(false);
    try {
      const response = await fetch('/api/flow/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flow: activeFlow, language }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to optimize flow');
      }

      const suggestion: AISuggestion = await response.json();
      setLastSuggestion(suggestion);
    } catch (err: any) {
      console.error(err);
      setOptError(err.message || (isAr ? 'فشل تحسين المسار حالياً.' : 'Failed to optimize current flow.'));
    } finally {
      setOptimizing(false);
    }
  };

  const handleApplyOpt = () => {
    if (!activeFlow || !lastSuggestion) return;
    onApplyOptimization(activeFlow.id, lastSuggestion);
    setApplied(true);
  };

  // Add parsed flow to user library
  const handleAddFlowToWorkspace = (flow: LifeFlow) => {
    // Assign robust IDs and properties
    const enriched: LifeFlow = {
      ...flow,
      id: 'ai-chat-flow-' + Date.now(),
      isFavorite: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    onFlowGenerated(enriched);
    alert(isAr ? 'تمت إضافة المسار المخطط بنجاح إلى مكتبتك ومساحة التصميم!' : 'Flowchart successfully imported to your library!');
  };

  const quickChatPromptsAr = [
    'كيف أبني عادات صحية ثابتة علمياً؟',
    'صمم لي مساراً روتينياً لزيادة التركيز أثناء العمل المنزلي',
    'ما هي قاعدة الدقيقتين للتخلص من التسويف؟',
    'اكتب لي خطوات روتين مسائي ذكي لتصفية الذهن قبل النوم'
  ];

  const quickChatPromptsEn = [
    'How do I build lasting physical habits scientifically?',
    'Design a custom morning routine flow to beat brain fog',
    'What is the 2-Minute Rule in Atomic Habits?',
    'Write a winding down checklist for stress-free sleep'
  ];

  const quickPrompts = isAr ? quickChatPromptsAr : quickChatPromptsEn;

  return (
    <div className="space-y-4 flex flex-col h-[75vh] min-h-[530px] max-h-[850px] md:h-[680px]" id="ai-chat-assistant">
      
      {/* Top Banner & Tool Accords */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-xs shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <Sparkles size={18} className="animate-pulse" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-sm">
              {isAr ? 'الآلة والمنصة الذكية الشاملة للذكاء الاصطناعي' : 'Comprehensive AI Cognitive Engine'}
            </h3>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {isAr ? 'يجاوب عن كل الأسئلة ويصمم لك مسارات روتينية مبرمجة منطقياً.' : 'Answers general knowledge & builds logically-branched routines.'}
            </p>
          </div>
        </div>

        {/* Action Toggle for Current Flow Optimization */}
        <button
          onClick={() => setShowOptimizePanel(!showOptimizePanel)}
          className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            showOptimizePanel 
              ? 'bg-indigo-600 text-white border-indigo-600' 
              : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-200'
          }`}
        >
          <Compass size={14} />
          {isAr ? 'تحسين مسارك الحالي 🛠️' : 'Optimize Active Flow 🛠️'}
        </button>
      </div>

      {/* Collapsible Flow Optimizer Section */}
      {showOptimizePanel && (
        <div className="bg-gradient-to-br from-indigo-50/40 to-sky-50/20 p-4 rounded-2xl border border-indigo-100/50 shadow-2xs space-y-4 shrink-0 animate-fade-in">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-indigo-950 text-xs flex items-center gap-1.5">
              <Brain size={14} className="text-indigo-600" />
              {isAr ? 'مستشار السلوك لتحسين المسارات' : 'Active Flow Tweak & Optimize Panel'}
            </h4>
            <span className="text-[10px] text-indigo-500 font-medium">
              {isAr ? 'علم النفس السلوكي وعادات الذرة' : 'Circadian & Atomic Habit Logic'}
            </span>
          </div>

          {activeFlow ? (
            <div className="flex flex-col md:flex-row gap-4 items-stretch justify-between">
              <div className="flex-1 space-y-1">
                <span className="text-[9px] text-indigo-400 font-bold block uppercase">{isAr ? 'المسار المحدد للتطوير:' : 'TARGET FLOW FOR OPTIMIZATION:'}</span>
                <span className="font-bold text-xs text-gray-900">{activeFlow.name}</span>
                <span className="block text-[11px] text-gray-500 line-clamp-1">{activeFlow.description}</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleOptimize}
                  disabled={optimizing || hasKey === false}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-200 text-white text-xs font-semibold py-2 px-4 rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  {optimizing ? (
                    <>
                      <RefreshCw size={12} className="animate-spin" />
                      {isAr ? 'جاري التحليل...' : 'Analyzing...'}
                    </>
                  ) : (
                    <>
                      <Compass size={12} />
                      {isAr ? 'تحليل الآن 🧠' : 'Analyze Flow 🧠'}
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-white/70 rounded-xl border border-dashed border-gray-200 text-center text-xs text-gray-400">
              {isAr ? 'يرجى فتح أو تحديد مسار من القائمة الجانبية أولاً لتحليله.' : 'Select a flow from the sidebar first to run behavioural optimizations.'}
            </div>
          )}

          {/* Render optimization result */}
          {lastSuggestion && activeFlow && (
            <div className="bg-white p-4 rounded-xl border border-indigo-100 shadow-xs space-y-3 max-h-48 overflow-y-auto">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <span className="text-[10px] text-indigo-600 font-bold uppercase">{isAr ? 'تقرير الذكاء الاصطناعي:' : 'BEHAVIORAL INSIGHTS REPORT:'}</span>
                {!applied ? (
                  <button
                    onClick={handleApplyOpt}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold px-2 py-1 rounded-md"
                  >
                    {isAr ? 'تطبيق التعديلات' : 'Apply Tweaks'}
                  </button>
                ) : (
                  <span className="text-emerald-600 text-[10px] font-bold">✔️ {isAr ? 'تم التطبيق بنجاح' : 'Successfully Applied'}</span>
                )}
              </div>
              <p className="text-xs text-gray-700 leading-relaxed">{lastSuggestion.feedback}</p>
              
              {lastSuggestion.improvements.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {lastSuggestion.improvements.map((imp, idx) => (
                    <div key={idx} className="bg-gray-50 p-2 rounded-lg text-[11px] border border-gray-100">
                      <span className="font-semibold text-indigo-700 block mb-0.5">{isAr ? 'خطوة:' : 'Step:'} {imp.nodeId}</span>
                      <p className="text-gray-800">{imp.suggestedChange}</p>
                      <p className="text-gray-400 mt-0.5">{imp.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {optError && (
            <div className="p-2 bg-red-50 text-red-600 rounded-lg text-xs flex gap-1.5">
              <AlertCircle size={14} className="shrink-0" />
              <span>{optError}</span>
            </div>
          )}
        </div>
      )}

      {/* Has Key Warnings */}
      {hasKey === false && (
        <div className="bg-amber-50 border border-amber-200/60 rounded-2xl p-3.5 flex gap-2.5 text-amber-900 text-xs shrink-0">
          <AlertCircle className="shrink-0 text-amber-500 mt-0.5" size={16} />
          <div>
            <h5 className="font-bold">{isAr ? 'مساعد الذكاء يتطلب مفتاح API' : 'Gemini API Key is not set'}</h5>
            <p className="mt-0.5 text-[11px] text-amber-800 leading-relaxed">
              {isAr 
                ? 'الرجاء إدخال "GEMINI_API_KEY" في الإعدادات (Settings > Secrets) لتمكين ميزة المحادثة الذكية وتوليد المسارات المنطقية بالذكاء الاصطناعي.'
                : 'Please configure your "GEMINI_API_KEY" in the Settings > Secrets menu to unlock general AI chat and automatic flow generation.'}
            </p>
          </div>
        </div>
      )}

      {/* Main Chat Conversation Stage */}
      <div className="flex-1 bg-white border border-gray-100 rounded-3xl shadow-xs overflow-hidden flex flex-col min-h-0 relative">
        
        {/* Floating Scroll Actions */}
        {showScrollBtns.top && (
          <button
            type="button"
            onClick={scrollToTop}
            className={`absolute top-4 ${isAr ? 'left-4' : 'right-4'} bg-slate-900/90 hover:bg-slate-900 text-white p-2 px-3 rounded-full shadow-lg transition-all hover:scale-105 active:scale-95 z-30 flex items-center gap-1.5 text-[11px] font-bold cursor-pointer`}
            title={isAr ? 'الصعود للأعلى ⬆️' : 'Scroll to top ⬆️'}
          >
            <ArrowUp size={13} />
            <span>{isAr ? 'الأعلى ⬆️' : 'Top ⬆️'}</span>
          </button>
        )}

        {showScrollBtns.bottom && (
          <button
            type="button"
            onClick={scrollToBottom}
            className={`absolute bottom-[75px] ${isAr ? 'left-4' : 'right-4'} bg-indigo-600/95 hover:bg-indigo-600 text-white p-2 px-3 rounded-full shadow-lg transition-all hover:scale-105 active:scale-95 z-30 flex items-center gap-1.5 text-[11px] font-bold cursor-pointer`}
            title={isAr ? 'النزول للأسفل ⬇️' : 'Scroll to bottom ⬇️'}
          >
            <ArrowDown size={13} />
            <span>{isAr ? 'الجديد ⬇️' : 'Recent ⬇️'}</span>
          </button>
        )}

        {/* Messages Stream */}
        <div 
          ref={chatContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 scrollbar-thin"
        >
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div 
                key={msg.id} 
                className={`flex gap-3 max-w-full ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Avatar Icon */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                  isUser 
                    ? 'bg-slate-900 border-slate-950 text-white' 
                    : 'bg-indigo-50 border-indigo-100 text-indigo-600'
                }`}>
                  {isUser ? <User size={14} /> : <Bot size={14} />}
                </div>

                {/* Message Bubble Container */}
                <div className="space-y-2 max-w-[85%] md:max-w-[75%]">
                  <div className={`rounded-2xl p-4 shadow-3xs ${
                    isUser 
                      ? 'bg-slate-900 text-white rounded-tr-none' 
                      : 'bg-gray-50 border border-gray-100 text-gray-800 rounded-tl-none'
                  }`}>
                    {/* Rendered response text */}
                    <div className="text-xs md:text-sm leading-relaxed whitespace-pre-line font-medium">
                      {msg.cleanText}
                    </div>

                    <span className="block text-[9px] text-gray-400 mt-2 text-left font-mono">
                      {msg.timestamp}
                    </span>
                  </div>

                  {/* Render flowchart preview bubble if AI generated a flow inside the tags */}
                  {msg.parsedFlow && (
                    <div className="bg-indigo-50/70 rounded-2xl p-4 border border-indigo-100/80 shadow-2xs space-y-3 animate-fade-in text-right">
                      <div className="flex items-center justify-between pb-2 border-b border-indigo-100/40">
                        <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                          <LayoutGrid size={10} />
                          {isAr ? 'مخطط روتيني مبرمج جاهز' : 'Generated Flowchart'}
                        </span>

                        <button
                          onClick={() => handleAddFlowToWorkspace(msg.parsedFlow!)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold py-1 px-2.5 rounded-lg transition-transform hover:scale-102 flex items-center gap-1 cursor-pointer shadow-xs"
                        >
                          <PlusCircle size={10} />
                          {isAr ? 'إضافة إلى مكتبتي' : 'Add to My Workspace'}
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="font-extrabold text-indigo-950 text-xs sm:text-sm">{msg.parsedFlow.name}</h4>
                        <p className="text-[10px] sm:text-xs text-indigo-900/70 leading-relaxed">{msg.parsedFlow.description}</p>
                      </div>

                      {/* Small inline visual preview of steps */}
                      <div className="bg-white/80 rounded-xl p-2.5 border border-indigo-100/50 flex flex-wrap items-center gap-1 text-[9px] font-mono justify-start">
                        {msg.parsedFlow.nodes.slice(0, 5).map((node, i) => (
                          <React.Fragment key={node.id}>
                            {i > 0 && <span className="text-gray-300">→</span>}
                            <span className={`px-1.5 py-0.5 rounded-sm border font-semibold ${
                              node.type === 'start' ? 'bg-indigo-50 border-indigo-100 text-indigo-600' :
                              node.type === 'condition' ? 'bg-amber-50 border-amber-100 text-amber-700' :
                              node.type === 'end' ? 'bg-rose-50 border-rose-100 text-rose-700' :
                              'bg-emerald-50 border-emerald-100 text-emerald-700'
                            }`}>
                              {node.title}
                            </span>
                          </React.Fragment>
                        ))}
                        {msg.parsedFlow.nodes.length > 5 && (
                          <span className="text-gray-400 font-bold font-sans">+{msg.parsedFlow.nodes.length - 5}</span>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              </div>
            );
          })}

          {/* Loading Indicator */}
          {loading && (
            <div className="flex gap-3 flex-row items-center animate-pulse">
              <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                <RefreshCw size={14} className="animate-spin" />
              </div>
              <div className="bg-gray-50 border border-gray-100 rounded-2xl rounded-tl-none p-3 max-w-sm">
                <span className="text-xs text-gray-400 font-bold uppercase tracking-widest animate-pulse">
                  {isAr ? 'جاري التفكير والصياغة...' : 'AI Engine is processing...'}
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick starter chat suggestions panel inside input zone */}
        {messages.length <= 1 && (
          <div className="px-4 pb-2 pt-1 shrink-0 bg-gray-50/50 border-t border-gray-100">
            <span className="text-[10px] font-bold text-gray-400 block mb-2 tracking-wider">
              {isAr ? 'اقتراحات سريعة للمحادثة والطلب:' : 'QUICK AI STARTERS:'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {quickPrompts.map((qp, index) => (
                <button
                  key={index}
                  type="button"
                  disabled={loading || hasKey === false}
                  onClick={() => handleSendMessage(undefined, qp)}
                  className="text-right text-[10.5px] bg-white hover:bg-gray-50 text-gray-600 p-2 rounded-xl transition-all border border-gray-200/50 block truncate cursor-pointer font-medium"
                >
                  💬 {qp}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Form Bar */}
        <form 
          onSubmit={(e) => handleSendMessage(e)} 
          className="p-3 border-t border-gray-100 bg-white flex items-center gap-2 shrink-0 relative"
        >
          <div className="relative flex-1 flex items-center">
            <input
              id="ai-chat-text-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading || hasKey === false}
              placeholder={
                isAr 
                  ? 'اكتب سؤالك هنا أو اطلب تصميم روتين جديد...' 
                  : 'Type your question here or request a custom routine...'
              }
              className={`w-full text-base md:text-sm py-3 bg-gray-50 hover:bg-gray-100/75 focus:bg-white border border-gray-200 focus:border-indigo-500 rounded-2xl focus:outline-none transition-all disabled:bg-gray-100 disabled:text-gray-400 ${
                isAr ? 'pr-4 pl-10' : 'pl-4 pr-10'
              }`}
            />
            
            {/* Quick Clear Button */}
            {input.trim() && (
              <button
                type="button"
                onClick={() => setInput('')}
                className={`absolute ${isAr ? 'left-3' : 'right-3'} p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-200/60 rounded-full transition-colors cursor-pointer`}
                title={isAr ? 'مسح النص' : 'Clear text'}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <button
            id="send-ai-chat-message"
            type="submit"
            disabled={loading || !input.trim() || hasKey === false}
            className="h-11 w-11 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-200 text-white rounded-2xl shadow-md shadow-indigo-100 transition-all shrink-0 cursor-pointer flex items-center justify-center hover:scale-102 active:scale-98"
            title={isAr ? 'إرسال السؤال 📤' : 'Send message 📤'}
          >
            <Send size={15} className={isAr ? 'rotate-180' : ''} />
          </button>
        </form>

      </div>

    </div>
  );
}
