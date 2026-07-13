/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { LifeFlow, FlowHistoryLog, AISuggestion, FlowCategory } from './types';
import { predefinedTemplatesAr, predefinedTemplatesEn } from './utils/flowTemplates';
import FlowDesigner from './components/FlowDesigner';
import FlowPlayer from './components/FlowPlayer';
import AIAssistant from './components/AIAssistant';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import NetworkGateway from './components/NetworkGateway';
import { 
  Sparkles, Compass, BarChart2, Library, PlusCircle, 
  Trash2, Heart, Play, Globe, HelpCircle, LayoutGrid, Info, Check, RotateCcw,
  ArrowUp, LogOut
} from 'lucide-react';

export default function App() {
  const [flows, setFlows] = useState<LifeFlow[]>([]);
  const [activeFlowId, setActiveFlowId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'designer' | 'assistant' | 'templates' | 'analytics'>('templates');
  const [activeExecutionFlowId, setActiveExecutionFlowId] = useState<string | null>(null);
  const [historyLogs, setHistoryLogs] = useState<FlowHistoryLog[]>([]);
  const [language, setLanguage] = useState<'ar' | 'en'>('ar');
  const [userProfile, setUserProfile] = useState<{ name: string; avatarUrl: string; provider: 'google' | 'facebook' } | null>(null);
  const [showScrollToTop, setShowScrollToTop] = useState(false);

  const isAr = language === 'ar';

  // Synchronize document direction with active language
  useEffect(() => {
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language, isAr]);

  // Load profile on mount
  useEffect(() => {
    const storedProfile = localStorage.getItem('user_profile_v1');
    if (storedProfile) {
      try {
        setUserProfile(JSON.parse(storedProfile));
      } catch (e) {
        console.error('Failed to load user profile', e);
      }
    }
  }, []);

  // Listen to window scroll events for floating scroll to top
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollToTop(true);
      } else {
        setShowScrollToTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Load initial data from localStorage
  useEffect(() => {
    const storedFlows = localStorage.getItem('life_flows_v1');
    const storedHistory = localStorage.getItem('life_flows_history_v1');
    const storedLang = localStorage.getItem('life_flows_lang_v1');

    if (storedLang === 'ar' || storedLang === 'en') {
      setLanguage(storedLang);
    }

    if (storedHistory) {
      try {
        setHistoryLogs(JSON.parse(storedHistory));
      } catch (e) {
        console.error(e);
      }
    }

    if (storedFlows) {
      try {
        const parsed = JSON.parse(storedFlows);
        setFlows(parsed);
        if (parsed.length > 0) {
          setActiveFlowId(parsed[0].id);
        }
      } catch (e) {
        console.error(e);
        loadDefaultTemplates();
      }
    } else {
      loadDefaultTemplates();
    }
  }, []);

  const loadDefaultTemplates = () => {
    const defaults = language === 'ar' ? predefinedTemplatesAr : predefinedTemplatesEn;
    setFlows(defaults);
    if (defaults.length > 0) {
      setActiveFlowId(defaults[0].id);
    }
    localStorage.setItem('life_flows_v1', JSON.stringify(defaults));
  };

  // Save flows to localStorage
  const saveFlowsToStorage = (updatedFlows: LifeFlow[]) => {
    setFlows(updatedFlows);
    localStorage.setItem('life_flows_v1', JSON.stringify(updatedFlows));
  };

  // Save history to localStorage
  const saveHistoryToStorage = (updatedHistory: FlowHistoryLog[]) => {
    setHistoryLogs(updatedHistory);
    localStorage.setItem('life_flows_history_v1', JSON.stringify(updatedHistory));
  };

  // Update language toggler
  const handleToggleLanguage = () => {
    const nextLang = language === 'ar' ? 'en' : 'ar';
    setLanguage(nextLang);
    localStorage.setItem('life_flows_lang_v1', nextLang);
    
    // Refresh flow templates for the selected language if they only have default presets
    const defaults = nextLang === 'ar' ? predefinedTemplatesAr : predefinedTemplatesEn;
    setFlows(defaults);
    if (defaults.length > 0) {
      setActiveFlowId(defaults[0].id);
    }
    localStorage.setItem('life_flows_v1', JSON.stringify(defaults));
  };

  const activeFlow = flows.find(f => f.id === activeFlowId) || null;

  // Flow Workspace updates
  const handleUpdateFlow = (updated: LifeFlow) => {
    const updatedFlows = flows.map(f => f.id === updated.id ? updated : f);
    saveFlowsToStorage(updatedFlows);
  };

  // Create a brand new blank flow
  const handleCreateNewFlow = () => {
    const id = 'custom_flow_' + Date.now();
    const newFlow: LifeFlow = {
      id,
      name: isAr ? 'مسار روتيني مخصص' : 'Custom Life Routine',
      description: isAr ? 'صمم روتينك المنطقي الجديد هنا.' : 'Design your new logical routine process.',
      category: 'custom',
      isFavorite: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      nodes: [
        {
          id: 'start',
          type: 'start',
          title: isAr ? 'البداية' : 'Start',
          description: isAr ? 'نقطة الانطلاق لروتينك' : 'Starting point of your routine',
          duration: 0,
          checklist: [],
          x: 100,
          y: 200
        }
      ]
    };

    const updated = [...flows, newFlow];
    saveFlowsToStorage(updated);
    setActiveFlowId(id);
    setActiveTab('designer');
  };

  // AI-generated flow integration
  const handleFlowGeneratedByAI = (newFlow: LifeFlow) => {
    const updated = [...flows, newFlow];
    saveFlowsToStorage(updated);
    setActiveFlowId(newFlow.id);
    setActiveTab('designer');
  };

  // AI Optimization direct application to flow nodes
  const handleApplyAIOptimizations = (flowId: string, suggestion: AISuggestion) => {
    const flowToModify = flows.find(f => f.id === flowId);
    if (!flowToModify) return;

    // Map suggestions to node properties
    const updatedNodes = flowToModify.nodes.map(node => {
      const match = suggestion.improvements.find(imp => imp.nodeId === node.id);
      if (match) {
        // AI suggestions can suggest changes in a text-based form, let's append to descriptions or alter durations if we extract numbers
        const durationMatch = match.suggestedChange.match(/\b\d+\b/);
        const duration = durationMatch ? parseInt(durationMatch[0]) : node.duration;

        return {
          ...node,
          description: `${node.description}\n(AI: ${match.suggestedChange})`,
          duration: node.type === 'action' ? duration : 0
        };
      }
      return node;
    });

    const updatedFlow = {
      ...flowToModify,
      nodes: updatedNodes,
      updatedAt: new Date().toISOString()
    };

    handleUpdateFlow(updatedFlow);
  };

  // Delete an entire flow
  const handleDeleteFlow = (id: string) => {
    if (flows.length <= 1) {
      alert(isAr ? 'يجب أن تحتفظ بمسار روتيني واحد على الأقل.' : 'You must keep at least one routine flow in your library.');
      return;
    }
    const filtered = flows.filter(f => f.id !== id);
    saveFlowsToStorage(filtered);
    setActiveFlowId(filtered[0].id);
  };

  // Clone template
  const handleCloneTemplate = (template: LifeFlow) => {
    const cloned: LifeFlow = {
      ...template,
      id: 'clone_' + Date.now(),
      name: `${template.name} (${isAr ? 'نسخة' : 'Copy'})`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const updated = [...flows, cloned];
    saveFlowsToStorage(updated);
    setActiveFlowId(cloned.id);
    setActiveTab('designer');
  };

  // Delete execution logs
  const handleDeleteLog = (id: string) => {
    const filtered = historyLogs.filter(log => log.id !== id);
    saveHistoryToStorage(filtered);
  };

  const handleClearAllHistory = () => {
    saveHistoryToStorage([]);
  };

  // Toggle Favorite
  const handleToggleFavorite = (id: string) => {
    const updated = flows.map(f => {
      if (f.id === id) {
        return { ...f, isFavorite: !f.isFavorite };
      }
      return f;
    });
    saveFlowsToStorage(updated);
  };

  // Trigger flow execution player mode
  const handleStartExecution = (id: string) => {
    setActiveExecutionFlowId(id);
  };

  const handleFinishExecution = (log: FlowHistoryLog) => {
    // Save history log
    const updated = [log, ...historyLogs];
    saveHistoryToStorage(updated);
    
    // Return to dashboard analytics
    setActiveExecutionFlowId(null);
    setActiveTab('analytics');
  };

  if (!userProfile) {
    return (
      <NetworkGateway
        onLoginSuccess={(profile) => {
          setUserProfile(profile);
          localStorage.setItem('user_profile_v1', JSON.stringify(profile));
        }}
        language={language}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Immersive Playback Mode Container */}
      {activeExecutionFlowId ? (
        <div className="flex-1 flex flex-col justify-center py-10 px-4 md:px-8">
          {(() => {
            const flowToPlay = flows.find(f => f.id === activeExecutionFlowId);
            if (flowToPlay) {
              return (
                <FlowPlayer
                  flow={flowToPlay}
                  onFinish={handleFinishExecution}
                  onCancel={() => setActiveExecutionFlowId(null)}
                  language={language}
                />
              );
            }
            return null;
          })()}
        </div>
      ) : (
        <>
          {/* Main Workspace Header */}
          <header className="bg-white border-b border-gray-200/80 shadow-xs sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
              
              {/* App Identity Title */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-500 to-sky-400 flex items-center justify-center text-white shadow-md shadow-indigo-100">
                  <Sparkles size={20} className="animate-pulse" />
                </div>
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-gray-900 leading-tight">
                    {isAr ? 'مسار الحياة الذكي' : 'Logical Smart Life Flow'}
                  </h1>
                  <span className="text-[10px] text-gray-400 block font-medium uppercase tracking-wider">
                    {isAr ? 'هندسة العادات والمنطق اليومي' : 'Logic-Driven Habit Engineering'}
                  </span>
                </div>
              </div>

              {/* Central Navigation Tabs */}
              <nav className="hidden md:flex items-center gap-1 bg-gray-100/80 p-1 rounded-xl border border-gray-200/50">
                <button
                  id="tab-templates"
                  onClick={() => setActiveTab('templates')}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'templates' 
                      ? 'bg-white text-indigo-700 shadow-2xs border border-gray-200/10' 
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <Library size={14} />
                  {isAr ? 'المكتبة والجاهز' : 'Templates'}
                </button>

                <button
                  id="tab-designer"
                  onClick={() => setActiveTab('designer')}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'designer' 
                      ? 'bg-white text-indigo-700 shadow-2xs border border-gray-200/10' 
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <LayoutGrid size={14} />
                  {isAr ? 'مساحة التصميم' : 'Flowchart Designer'}
                </button>

                <button
                  id="tab-assistant"
                  onClick={() => setActiveTab('assistant')}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'assistant' 
                      ? 'bg-white text-indigo-700 shadow-2xs border border-gray-200/10' 
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <Sparkles size={14} />
                  {isAr ? 'المساعد الذكي' : 'AI Assistant'}
                </button>

                <button
                  id="tab-analytics"
                  onClick={() => setActiveTab('analytics')}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'analytics' 
                      ? 'bg-white text-indigo-700 shadow-2xs border border-gray-200/10' 
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <BarChart2 size={14} />
                  {isAr ? 'لوحة الإحصائيات' : 'Insights & Logs'}
                </button>
              </nav>

              {/* Quick Actions & Languages */}
              <div className="flex items-center gap-2.5">
                {userProfile && (
                  <div className="flex items-center gap-2 bg-gray-50 border border-gray-100/60 p-1.5 pr-2.5 pl-1.5 rounded-xl shrink-0">
                    <div className="relative shrink-0">
                      <img 
                        src={userProfile.avatarUrl} 
                        alt={userProfile.name} 
                        className="w-8 h-8 rounded-lg object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 block h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
                    </div>
                    <div className="hidden sm:block text-right">
                      <span className="block text-[11px] font-bold text-gray-800 leading-tight">{userProfile.name}</span>
                      <span className="text-[9px] text-gray-400 capitalize font-medium block leading-none">{userProfile.provider}</span>
                    </div>
                    <button
                      onClick={() => {
                        if (window.confirm(isAr ? 'هل تود تسجيل الخروج والعودة لبوابة التحقق؟' : 'Do you want to log out and return to the secure gateway?')) {
                          localStorage.removeItem('user_profile_v1');
                          setUserProfile(null);
                        }
                      }}
                      className="p-1 text-gray-400 hover:text-red-650 hover:bg-red-55/10 rounded-lg transition-colors cursor-pointer"
                      title={isAr ? 'تسجيل الخروج' : 'Log out'}
                    >
                      <LogOut size={13} />
                    </button>
                  </div>
                )}

                <button
                  id="toggle-language-button"
                  onClick={handleToggleLanguage}
                  className="p-2 text-gray-500 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors border border-gray-200/30 cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                  title={isAr ? 'تغيير اللغة إلى الإنجليزية' : 'Change language to Arabic'}
                >
                  <Globe size={15} />
                  <span>{isAr ? 'English' : 'العربية'}</span>
                </button>

                <button
                  id="create-blank-flow"
                  onClick={handleCreateNewFlow}
                  className="hidden sm:flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2 px-3.5 rounded-xl transition-all hover:scale-101 cursor-pointer shadow-sm"
                >
                  <PlusCircle size={14} />
                  {isAr ? 'مسار جديد' : 'New Flow'}
                </button>
              </div>

            </div>
          </header>

          {/* Mobile Bottom Navigation Bar */}
          <div className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 shadow-lg z-50 py-2 flex justify-around">
            <button 
              id="mobile-tab-templates"
              onClick={() => setActiveTab('templates')}
              className={`flex flex-col items-center gap-1 text-[10px] font-bold ${activeTab === 'templates' ? 'text-indigo-600' : 'text-gray-400'}`}
            >
              <Library size={18} />
              <span>{isAr ? 'المكتبة' : 'Library'}</span>
            </button>
            <button 
              id="mobile-tab-designer"
              onClick={() => setActiveTab('designer')}
              className={`flex flex-col items-center gap-1 text-[10px] font-bold ${activeTab === 'designer' ? 'text-indigo-600' : 'text-gray-400'}`}
            >
              <LayoutGrid size={18} />
              <span>{isAr ? 'التصميم' : 'Designer'}</span>
            </button>
            <button 
              id="mobile-tab-assistant"
              onClick={() => setActiveTab('assistant')}
              className={`flex flex-col items-center gap-1 text-[10px] font-bold ${activeTab === 'assistant' ? 'text-indigo-600' : 'text-gray-400'}`}
            >
              <Sparkles size={18} />
              <span>{isAr ? 'مساعد الذكاء' : 'AI Helper'}</span>
            </button>
            <button 
              id="mobile-tab-analytics"
              onClick={() => setActiveTab('analytics')}
              className={`flex flex-col items-center gap-1 text-[10px] font-bold ${activeTab === 'analytics' ? 'text-indigo-600' : 'text-gray-400'}`}
            >
              <BarChart2 size={18} />
              <span>{isAr ? 'التحليلات' : 'Insights'}</span>
            </button>
          </div>

          {/* Main Content Layout container */}
          <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8">
            
            {/* Split layout: Sidebar of active flows selection + Core Content panel */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
              
              {/* Routine Flow Library sidebar */}
              <div className="lg:col-span-1 space-y-4">
                <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-gray-50">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      {isAr ? 'مساراتك الحالية' : 'YOUR ROUTINES'}
                    </span>
                    <button
                      id="reset-flows-trigger"
                      onClick={() => {
                        if (window.confirm(isAr ? 'هل تود استعادة المسارات الافتراضية؟ سيتم مسح التعديلات المخصصة.' : 'Restore default templates? This resets custom changes.')) {
                          loadDefaultTemplates();
                        }
                      }}
                      title={isAr ? 'إعادة تعيين للمسارات الافتراضية' : 'Reset to default templates'}
                      className="p-1 text-gray-400 hover:text-gray-600 rounded-lg transition-colors cursor-pointer"
                    >
                      <RotateCcw size={14} />
                    </button>
                  </div>

                  <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
                    {flows.map((flow) => {
                      const isActive = flow.id === activeFlowId;
                      return (
                        <div 
                          key={flow.id}
                          className={`group w-full flex items-center justify-between p-2.5 rounded-xl transition-all border text-right cursor-pointer ${
                            isActive 
                              ? 'bg-indigo-50/70 border-indigo-100 text-indigo-950 font-medium' 
                              : 'bg-white border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                          }`}
                          onClick={() => setActiveFlowId(flow.id)}
                          id={`sidebar-flow-item-${flow.id}`}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="block text-xs truncate font-semibold">{flow.name}</span>
                            <span className="block text-[10px] text-gray-400 mt-0.5 truncate">{flow.nodes.length} {isAr ? 'خطوات' : 'steps'}</span>
                          </div>

                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                            <button
                              id={`favorite-trigger-${flow.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleFavorite(flow.id);
                              }}
                              className={`p-1.5 rounded-md transition-colors ${flow.isFavorite ? 'text-red-500 hover:bg-red-50' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'}`}
                            >
                              <Heart size={12} fill={flow.isFavorite ? 'currentColor' : 'none'} />
                            </button>
                            <button
                              id={`delete-flow-trigger-${flow.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm(isAr ? 'هل أنت متأكد من حذف هذا المسار؟' : 'Are you sure you want to delete this flow?')) {
                                  handleDeleteFlow(flow.id);
                                }
                              }}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    id="sidebar-create-new-flow"
                    onClick={handleCreateNewFlow}
                    className="w-full flex items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold py-2.5 rounded-xl border border-indigo-100/50 transition-colors cursor-pointer"
                  >
                    <PlusCircle size={14} />
                    {isAr ? 'إنشاء مسار فارغ' : 'Create Blank Flow'}
                  </button>
                </div>

                {/* Info Card Box */}
                <div className="bg-gradient-to-br from-indigo-50 to-sky-50/50 p-4 rounded-2xl border border-indigo-100/30 shadow-2xs space-y-2">
                  <h4 className="font-bold text-indigo-950 text-xs flex items-center gap-1.5">
                    <Info size={14} className="text-indigo-600" />
                    {isAr ? 'لماذا الروتين المنطقي؟' : 'Why Logical Flows?'}
                  </h4>
                  <p className="text-[11px] text-indigo-900/80 leading-relaxed">
                    {isAr 
                      ? 'العادات ليست خطوطاً مستقيمة دائماً! من خلال وضع شروط منطقية (مثل: هل أشعر بالتعب؟ نعم/لا)، يمكنك تكييف روتينك اليومي مع ظروفك وطاقتك دون الشعور بالإحباط والانسحاب.' 
                      : 'Habits are not always linear. By creating decision branches (e.g. Is weather clear? Yes/No), you adapt your day dynamically to real conditions without breaking your consistency streak.'}
                  </p>
                </div>
              </div>

              {/* Primary Content Panel */}
              <div className="lg:col-span-3">
                
                {/* Active Flow details bar */}
                {activeFlow && activeTab !== 'analytics' && (
                  <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-bold text-gray-900 tracking-tight">{activeFlow.name}</h2>
                        {activeFlow.isFavorite && (
                          <span className="text-red-500 text-xs">❤️</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 max-w-xl leading-relaxed">{activeFlow.description}</p>
                    </div>

                    <button
                      id="launch-flow-execution"
                      onClick={() => handleStartExecution(activeFlow.id)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold py-2.5 px-5 rounded-xl shadow-md shadow-emerald-100 flex items-center justify-center gap-2 transition-all hover:scale-101 cursor-pointer"
                    >
                      <Play size={14} fill="currentColor" />
                      {isAr ? 'تتبع وتشغيل المسار' : 'Launch Live Tracker'}
                    </button>
                  </div>
                )}

                {/* Rendering components based on Active Tab */}
                {activeTab === 'templates' && (
                  <div className="space-y-6" id="templates-tab-panel">
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">{isAr ? 'استكشف مسارات جاهزة ومجربة' : 'Explore Scientific Routine Templates'}</h2>
                      <p className="text-xs text-gray-500 mt-1">
                        {isAr ? 'اختر مساراً يناسب غايتك، قم بنسخه لتبدأ فوراً بتعديله وتنفيذه يومياً.' : 'Pre-loaded routines designed using behavioral neuroscience. Clone one to fit your needs.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {predefinedTemplatesAr.map((tmpl) => (
                        <div key={tmpl.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex flex-col justify-between space-y-4">
                          <div>
                            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100/10 w-fit mb-3">
                              {tmpl.category}
                            </span>
                            <h3 className="font-bold text-gray-900 text-md">{tmpl.name}</h3>
                            <p className="text-xs text-gray-500 mt-1 leading-relaxed">{tmpl.description}</p>
                            
                            {/* Steps visual preview bullet nodes */}
                            <div className="flex flex-wrap items-center gap-1.5 mt-4">
                              {tmpl.nodes.slice(0, 5).map((node, index) => (
                                <React.Fragment key={node.id}>
                                  {index > 0 && <span className="text-gray-300">→</span>}
                                  <span className={`text-[9px] font-bold py-0.5 px-2 rounded-sm border ${
                                    node.type === 'start' ? 'bg-indigo-50 border-indigo-100 text-indigo-700' :
                                    node.type === 'condition' ? 'bg-amber-50 border-amber-100 text-amber-700' :
                                    'bg-emerald-50 border-emerald-100 text-emerald-700'
                                  }`}>
                                    {node.title}
                                  </span>
                                </React.Fragment>
                              ))}
                              {tmpl.nodes.length > 5 && (
                                <span className="text-[9px] text-gray-400 ml-1">+{tmpl.nodes.length - 5}</span>
                              )}
                            </div>
                          </div>

                          <button
                            id={`clone-template-${tmpl.id}`}
                            onClick={() => handleCloneTemplate(tmpl)}
                            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs py-2 px-4 rounded-xl transition-colors cursor-pointer"
                          >
                            {isAr ? 'نسخ وتعديل هذا الروتين' : 'Clone & Customize'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'designer' && activeFlow && (
                  <FlowDesigner
                    flow={activeFlow}
                    onUpdateFlow={handleUpdateFlow}
                    language={language}
                  />
                )}

                {activeTab === 'assistant' && (
                  <AIAssistant
                    onFlowGenerated={handleFlowGeneratedByAI}
                    onApplyOptimization={handleApplyAIOptimizations}
                    activeFlow={activeFlow}
                    language={language}
                    userProfile={userProfile}
                  />
                )}

                {activeTab === 'analytics' && (
                  <AnalyticsDashboard
                    history={historyLogs}
                    onClearHistory={handleClearAllHistory}
                    onDeleteLog={handleDeleteLog}
                    language={language}
                  />
                )}

              </div>

            </div>
          </main>
        </>
      )}

      {/* Global Scroll to Top Button */}
      {showScrollToTop && (
        <button
          onClick={handleScrollToTop}
          className="fixed bottom-20 right-6 md:bottom-8 md:right-8 bg-indigo-600 hover:bg-indigo-700 text-white p-3.5 rounded-full shadow-xl hover:shadow-indigo-500/20 transition-all hover:scale-110 active:scale-95 z-50 flex items-center justify-center cursor-pointer border border-white/10"
          title={isAr ? 'الصعود للأعلى ⬆️' : 'Scroll to top ⬆️'}
        >
          <ArrowUp size={18} />
        </button>
      )}
    </div>
  );
}
