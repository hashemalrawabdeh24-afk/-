/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { LifeFlow, FlowNode, CompletedNodeLog, FlowHistoryLog } from '../types';
import { 
  Play, Pause, RotateCcw, Check, CheckSquare, AlertCircle, 
  ChevronRight, ArrowLeft, Award, Clock, ArrowRight, PlayCircle,
  HelpCircle, X
} from 'lucide-react';

interface FlowPlayerProps {
  flow: LifeFlow;
  onFinish: (log: FlowHistoryLog) => void;
  onCancel: () => void;
  language: 'ar' | 'en';
}

export default function FlowPlayer({
  flow,
  onFinish,
  onCancel,
  language
}: FlowPlayerProps) {
  const [currentNodeId, setCurrentNodeId] = useState<string>('start');
  const [completedSteps, setCompletedSteps] = useState<CompletedNodeLog[]>([]);
  const [startTime] = useState<number>(Date.now());
  const [stepStartTime, setStepStartTime] = useState<number>(Date.now());
  
  // Timer State (for action nodes)
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const isAr = language === 'ar';

  const currentNode = flow.nodes.find(n => n.id === currentNodeId);

  // Initialize timer when step changes
  useEffect(() => {
    setStepStartTime(Date.now());
    
    if (currentNode && currentNode.type === 'action') {
      setTimeLeft(currentNode.duration * 60);
      setTimerActive(true);
      
      // Clear checked items for this step
      const initialChecked: Record<string, boolean> = {};
      if (currentNode.checklist) {
        currentNode.checklist.forEach(item => {
          initialChecked[item] = false;
        });
      }
      setCheckedItems(initialChecked);
    } else {
      setTimeLeft(0);
      setTimerActive(false);
    }
  }, [currentNodeId, currentNode]);

  // Handle active countdown timer
  useEffect(() => {
    if (timerActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setTimerActive(false);
            if (timerRef.current) clearInterval(timerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerActive, timeLeft]);

  if (!currentNode) {
    return (
      <div className="p-6 bg-red-50 text-red-600 rounded-2xl flex items-center gap-3">
        <AlertCircle />
        <span>{isAr ? 'عذراً، لم يتم العثور على الخطوة التالية في هذا المسار.' : 'Error: Next logical step not found in this flow.'}</span>
      </div>
    );
  }

  // Format countdown string
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleToggleChecklist = (item: string) => {
    setCheckedItems(prev => ({
      ...prev,
      [item]: !prev[item]
    }));
  };

  // Move from current step to next step
  const handleNextStep = (nextNodeIdOption?: string, decision?: 'yes' | 'no') => {
    const durationSpent = Math.round((Date.now() - stepStartTime) / 1000);
    
    // Log currently completed step
    const completedChecklist = Object.keys(checkedItems).filter(k => checkedItems[k]);
    
    const nodeLog: CompletedNodeLog = {
      nodeId: currentNode.id,
      title: currentNode.title,
      type: currentNode.type,
      durationSpent,
      completedChecklist,
      decision
    };

    setCompletedSteps(prev => [...prev, nodeLog]);

    // Go to next
    const targetNodeId = nextNodeIdOption || currentNode.nextNodeId;
    if (targetNodeId) {
      setCurrentNodeId(targetNodeId);
    } else {
      // If no next step, we must find an end node or create a default endpoint
      const endNode = flow.nodes.find(n => n.type === 'end');
      if (endNode) {
        setCurrentNodeId(endNode.id);
      } else {
        // Fallback to finish if no end node is present
        handleFinishSession([...completedSteps, nodeLog]);
      }
    }
  };

  const handleFinishSession = (finalSteps = completedSteps) => {
    const totalDurationSpent = Math.round((Date.now() - startTime) / 1000);
    
    const finalLog: FlowHistoryLog = {
      id: 'log_' + Date.now(),
      flowId: flow.id,
      flowName: flow.name,
      date: new Date().toISOString(),
      durationSpent: totalDurationSpent,
      completedNodesCount: finalSteps.length,
      totalNodesCount: flow.nodes.length,
      completedNodes: finalSteps
    };

    onFinish(finalLog);
  };

  // Node circular progress percentage
  const totalDurationSeconds = currentNode.duration * 60;
  const progressPercent = totalDurationSeconds > 0 
    ? ((totalDurationSeconds - timeLeft) / totalDurationSeconds) * 100 
    : 0;

  return (
    <div className="max-w-3xl mx-auto space-y-6" id="flow-execution-player">
      
      {/* Player Header / Nav */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-100">
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} className={isAr ? 'rotate-180' : ''} />
          {isAr ? 'الخروج من المسار' : 'Exit Active Flow'}
        </button>

        <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full border border-indigo-100">
          {flow.name}
        </span>
      </div>

      {/* Main Focus Stage Screen */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-md p-6 md:p-8 space-y-6 text-center relative overflow-hidden">
        {/* Visual progress bar at very top of card */}
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gray-50">
          <div 
            className="h-full bg-indigo-600 transition-all duration-500" 
            style={{ 
              width: `${Math.round(
                (flow.nodes.findIndex(n => n.id === currentNode.id) / flow.nodes.length) * 100
              )}%` 
            }} 
          />
        </div>

        {/* Start Node layout */}
        {currentNode.type === 'start' && (
          <div className="py-8 space-y-6 animate-fade-in" id="play-start-step">
            <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-2 shadow-xs border border-indigo-100">
              <PlayCircle size={44} className="animate-pulse" />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">
                {currentNode.title}
              </h1>
              <p className="text-gray-500 text-sm max-w-md mx-auto leading-relaxed">
                {currentNode.description || (isAr ? 'روتين مبرمج ومنظم منطقياً لتوفير وقتك وجهدك اليومي.' : 'A structured, logically routed process to save your mental energy.')}
              </p>
            </div>

            <button
              id="start-flow-trigger"
              onClick={() => handleNextStep()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-md py-3 px-8 rounded-2xl shadow-md shadow-indigo-100 hover:shadow-indigo-200 hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              {isAr ? 'ابدأ تتبع المسار الآن 🚀' : 'Begin Routine Track 🚀'}
            </button>
          </div>
        )}

        {/* Action Node layout */}
        {currentNode.type === 'action' && (
          <div className="space-y-6 py-4" id="play-action-step">
            {/* Visual Circular/Linear Timer */}
            <div className="relative flex items-center justify-center">
              <div className="w-36 h-36 rounded-full border-4 border-gray-100 flex flex-col items-center justify-center bg-gray-50/50 shadow-inner relative overflow-hidden">
                {/* SVG Ring Background for circular visual progress */}
                <svg className="absolute top-0 left-0 w-full h-full transform -rotate-90">
                  <circle
                    cx="72"
                    cy="72"
                    r="68"
                    stroke="#4F46E5"
                    strokeWidth="4"
                    fill="transparent"
                    strokeDasharray="427"
                    strokeDashoffset={427 - (427 * progressPercent) / 100}
                    className="transition-all duration-1000"
                  />
                </svg>

                <Clock size={20} className="text-indigo-400 mb-1" />
                <span className="text-2xl font-black text-gray-900 tracking-tight font-mono">
                  {formatTime(timeLeft)}
                </span>
                <span className="text-[10px] text-gray-400 font-bold uppercase mt-0.5">
                  {timeLeft === 0 ? (isAr ? 'انتهى الوقت' : 'Time Up') : (isAr ? 'متبقي' : 'remaining')}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 tracking-tight">
                {currentNode.title}
              </h2>
              <p className="text-gray-500 text-xs md:text-sm max-w-lg mx-auto leading-relaxed">
                {currentNode.description}
              </p>
            </div>

            {/* Checklist items to tick off */}
            {currentNode.checklist && currentNode.checklist.length > 0 && (
              <div className="max-w-md mx-auto bg-gray-50 p-4 rounded-2xl border border-gray-100 text-right">
                <span className="text-[10px] font-bold text-gray-400 block mb-3 uppercase tracking-wider text-center">
                  {isAr ? 'المهام الفرعية المطلوبة (تأكيد الإنجاز):' : 'MICRO-ROUTINE CHECKLIST:'}
                </span>
                <div className="space-y-2">
                  {currentNode.checklist.map((item, idx) => (
                    <label 
                      key={idx}
                      className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                        checkedItems[item] 
                          ? 'bg-emerald-50/60 border-emerald-100 text-emerald-950' 
                          : 'bg-white border-gray-200/60 text-gray-700 hover:bg-gray-100/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checkedItems[item] || false}
                        onChange={() => handleToggleChecklist(item)}
                        className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                      />
                      <span className={`text-xs font-medium truncate ${checkedItems[item] ? 'line-through opacity-70' : ''}`}>
                        {item}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Step execution buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-sm mx-auto pt-4">
              {/* Play/Pause control */}
              {timeLeft > 0 && (
                <button
                  id="toggle-timer"
                  onClick={() => setTimerActive(!timerActive)}
                  className={`w-full sm:w-auto flex items-center justify-center gap-1.5 text-xs font-semibold py-2 px-4 rounded-xl border cursor-pointer transition-colors ${
                    timerActive 
                      ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100' 
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  {timerActive ? <Pause size={14} /> : <Play size={14} />}
                  {timerActive ? (isAr ? 'إيقاف مؤقت' : 'Pause Timer') : (isAr ? 'استئناف' : 'Resume Timer')}
                </button>
              )}

              {/* Complete Step */}
              <button
                id="complete-step-trigger"
                onClick={() => handleNextStep()}
                className="w-full flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-2.5 px-6 rounded-xl shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-transform hover:-translate-y-0.5"
              >
                <Check size={16} />
                {isAr ? 'أكملت هذه الخطوة' : 'I Finished This Step'}
              </button>
            </div>
          </div>
        )}

        {/* Condition Node layout */}
        {currentNode.type === 'condition' && (
          <div className="py-6 space-y-6 animate-fade-in" id="play-condition-step">
            <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto shadow-2xs">
              <HelpCircle size={32} className="animate-pulse" />
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest bg-amber-50 px-2.5 py-1 rounded-full border border-amber-100 inline-block">
                {isAr ? 'قرار منطقي مبرمج' : 'DECISION BRANCH'}
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 tracking-tight max-w-md mx-auto">
                {currentNode.title}
              </h2>
              <p className="text-gray-500 text-xs md:text-sm max-w-md mx-auto leading-relaxed">
                {currentNode.description}
              </p>
            </div>

            {/* Yes / No Choices */}
            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto pt-4">
              <button
                id="condition-yes-trigger"
                onClick={() => handleNextStep(currentNode.yesNodeId, 'yes')}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-4 px-6 rounded-2xl shadow-md shadow-emerald-100 flex flex-col items-center gap-1.5 transition-transform hover:-translate-y-1 cursor-pointer"
              >
                <Check size={20} />
                <span className="text-sm">{isAr ? 'نعم (Yes)' : 'Yes'}</span>
              </button>

              <button
                id="condition-no-trigger"
                onClick={() => handleNextStep(currentNode.noNodeId, 'no')}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold py-4 px-6 rounded-2xl shadow-md shadow-red-100 flex flex-col items-center gap-1.5 transition-transform hover:-translate-y-1 cursor-pointer"
              >
                <X size={20} />
                <span className="text-sm">{isAr ? 'لا (No)' : 'No'}</span>
              </button>
            </div>
          </div>
        )}

        {/* End Node layout */}
        {currentNode.type === 'end' && (
          <div className="py-8 space-y-6 animate-fade-in" id="play-end-step">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2 shadow-sm border border-emerald-100">
              <Award size={44} className="animate-bounce" />
            </div>

            <div className="space-y-2">
              <span className="text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100 text-[10px] font-bold tracking-widest uppercase">
                {isAr ? 'تم إنجاز المسار بنجاح' : 'ROUTINE ACCOMPLISHED'}
              </span>
              <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">
                {currentNode.title}
              </h1>
              <p className="text-gray-500 text-xs md:text-sm max-w-md mx-auto leading-relaxed">
                {currentNode.description || (isAr ? 'لقد سرت عبر قرارات روتينك المنطقي بامتياز ووفرت طاقتك العقلية.' : 'You have navigated your logical decisions perfectly and saved mental power.')}
              </p>
            </div>

            {/* List log items completed */}
            {completedSteps.length > 0 && (
              <div className="max-w-md mx-auto border border-gray-100 rounded-2xl p-4 bg-gray-50/50 text-right">
                <span className="text-[10px] font-bold text-gray-400 block mb-3 uppercase tracking-wider text-center">
                  {isAr ? 'ملخص مسارك المنفذ:' : 'YOUR EXECUTED PATH SUMMARY:'}
                </span>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {completedSteps.map((log, idx) => (
                    <div key={idx} className="bg-white p-2.5 rounded-xl border border-gray-100 flex items-center justify-between text-xs text-gray-700">
                      <span className="font-semibold truncate max-w-xs">{log.title}</span>
                      <span className="text-[10px] text-gray-400 shrink-0 font-mono">
                        {log.decision ? (log.decision === 'yes' ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No')) : `${Math.round(log.durationSpent / 60)}m ${log.durationSpent % 60}s`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              id="finish-and-log"
              onClick={() => handleFinishSession()}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-md py-3.5 px-8 rounded-2xl shadow-lg shadow-emerald-100 hover:shadow-emerald-200 hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              {isAr ? 'حفظ وتوثيق الدورة في السجلات 💾' : 'Save Session & Log History 💾'}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
