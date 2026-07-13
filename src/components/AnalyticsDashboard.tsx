/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FlowHistoryLog } from '../types';
import { Calendar, Flame, Clock, CheckCircle, BarChart2, Trash2, Award, Zap } from 'lucide-react';

interface AnalyticsDashboardProps {
  history: FlowHistoryLog[];
  onClearHistory: () => void;
  onDeleteLog: (id: string) => void;
  language: 'ar' | 'en';
}

export default function AnalyticsDashboard({
  history,
  onClearHistory,
  onDeleteLog,
  language
}: AnalyticsDashboardProps) {
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const isAr = language === 'ar';

  // Calculate statistics
  const totalCompleted = history.length;
  
  // Calculate current streak
  const calculateStreak = () => {
    if (history.length === 0) return 0;
    
    // Sort logs by date descending
    const sortedLogs = [...history].sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    
    let streak = 0;
    let lastDate = new Date();
    lastDate.setHours(0, 0, 0, 0);
    
    // Check if most recent log is today or yesterday
    const firstLogDate = new Date(sortedLogs[0].date);
    firstLogDate.setHours(0, 0, 0, 0);
    
    const diffTime = Math.abs(lastDate.getTime() - firstLogDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > 1) return 0; // Streak broken

    let currentDateCheck = firstLogDate;
    streak = 1;
    
    for (let i = 1; i < sortedLogs.length; i++) {
      const nextLogDate = new Date(sortedLogs[i].date);
      nextLogDate.setHours(0, 0, 0, 0);
      
      const diff = currentDateCheck.getTime() - nextLogDate.getTime();
      const diffInDays = Math.round(diff / (1000 * 60 * 60 * 24));
      
      if (diffInDays === 1) {
        streak++;
        currentDateCheck = nextLogDate;
      } else if (diffInDays > 1) {
        break; // Streak ends
      }
    }
    
    return streak;
  };

  const streak = calculateStreak();

  // Total time spent in minutes
  const totalSeconds = history.reduce((acc, curr) => acc + curr.durationSpent, 0);
  const totalMinutes = Math.round(totalSeconds / 60);

  // Average Completion rate (completed nodes vs total nodes)
  const averageCompletionRate = history.length > 0
    ? Math.round((history.reduce((acc, curr) => acc + (curr.completedNodesCount / curr.totalNodesCount), 0) / history.length) * 100)
    : 0;

  // Format date
  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Pre-calculated stats for visual bars
  const dayActivity = Array(7).fill(0).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0,0,0,0);
    const count = history.filter(log => {
      const logDate = new Date(log.date);
      logDate.setHours(0,0,0,0);
      return logDate.getTime() === d.getTime();
    }).length;

    const dayName = d.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', { weekday: 'short' });
    return { dayName, count };
  }).reverse();

  return (
    <div className="space-y-6" id="analytics-section">
      {/* Visual Title Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-gray-900">
            {isAr ? 'لوحة التحليلات والإحصائيات' : 'Insights & Analytics'}
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {isAr ? 'تابع أدائك اليومي وسرعة إنجازك للمسارات المنطقية.' : 'Track your daily performance and flow execution rates.'}
          </p>
        </div>
        {history.length > 0 && (
          <button
            id="clear-all-history"
            onClick={() => {
              if (window.confirm(isAr ? 'هل أنت متأكد من رغبتك في مسح كافة السجلات؟' : 'Are you sure you want to clear all history?')) {
                onClearHistory();
              }
            }}
            className="flex items-center gap-2 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg border border-red-200 transition-colors cursor-pointer"
          >
            <Trash2 size={14} />
            {isAr ? 'مسح كافة السجلات' : 'Clear All History'}
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200 text-center">
          <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-500 mb-4 animate-pulse">
            <Award size={32} />
          </div>
          <h3 className="text-lg font-medium text-gray-900">
            {isAr ? 'لا توجد سجلات حتى الآن' : 'No history recorded yet'}
          </h3>
          <p className="text-sm text-gray-500 mt-2 max-w-sm">
            {isAr 
              ? 'ابدأ روتينك اليوم وقم بتشغيله في "وضع التتبع" لتظهر الإحصائيات هنا وتساعدك في بناء عادات أفضل.'
              : 'Launch and complete any flow in "Live Execution" mode to record your first set of statistics.'}
          </p>
        </div>
      ) : (
        <>
          {/* Key Metric Bento Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-amber-50 text-amber-500 rounded-xl">
                <Flame size={24} className="animate-bounce" />
              </div>
              <div>
                <span className="text-xs text-gray-400 block font-medium">
                  {isAr ? 'السلسلة الحالية' : 'Current Streak'}
                </span>
                <span className="text-2xl font-bold text-gray-900 mt-1 block">
                  {streak} {isAr ? 'يوم' : 'days'}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-emerald-50 text-emerald-500 rounded-xl">
                <CheckCircle size={24} />
              </div>
              <div>
                <span className="text-xs text-gray-400 block font-medium">
                  {isAr ? 'المسارات المنجزة' : 'Flows Completed'}
                </span>
                <span className="text-2xl font-bold text-gray-900 mt-1 block">
                  {totalCompleted} {isAr ? 'مرة' : 'times'}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-indigo-50 text-indigo-500 rounded-xl">
                <Clock size={24} />
              </div>
              <div>
                <span className="text-xs text-gray-400 block font-medium">
                  {isAr ? 'إجمالي وقت العمل' : 'Total Focus Time'}
                </span>
                <span className="text-2xl font-bold text-gray-900 mt-1 block">
                  {totalMinutes} {isAr ? 'دقيقة' : 'mins'}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-sky-50 text-sky-500 rounded-xl">
                <Zap size={24} />
              </div>
              <div>
                <span className="text-xs text-gray-400 block font-medium">
                  {isAr ? 'معدل النجاح' : 'Success Rate'}
                </span>
                <span className="text-2xl font-bold text-gray-900 mt-1 block">
                  {averageCompletionRate}%
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Visual Custom SVG Weekly Activity Chart */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs lg:col-span-2">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-medium text-gray-900 flex items-center gap-2">
                  <BarChart2 size={18} className="text-indigo-500" />
                  {isAr ? 'معدل الأنشطة الأسبوعي' : 'Weekly Activity Levels'}
                </h3>
                <span className="text-xs text-gray-400">
                  {isAr ? 'آخر 7 أيام' : 'Last 7 Days'}
                </span>
              </div>
              
              <div className="h-48 flex items-end justify-between px-2 pt-4 border-b border-gray-100">
                {dayActivity.map((day, index) => {
                  const maxCount = Math.max(...dayActivity.map(d => d.count), 1);
                  const barHeightPercent = (day.count / maxCount) * 80 + 5; // offset for 0
                  
                  return (
                    <div key={index} className="flex flex-col items-center flex-1 gap-2 group">
                      <div className="relative w-full flex justify-center">
                        {day.count > 0 && (
                          <span className="absolute -top-7 text-[10px] font-bold text-white bg-indigo-600 px-1.5 py-0.5 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity">
                            {day.count}
                          </span>
                        )}
                        <div 
                          style={{ height: `${day.count > 0 ? barHeightPercent : 6}%` }}
                          className={`w-8 md:w-12 rounded-t-lg transition-all duration-500 ${
                            day.count > 0 
                              ? 'bg-gradient-to-t from-indigo-500 to-indigo-400 shadow-sm shadow-indigo-100 hover:from-indigo-600 hover:to-indigo-500' 
                              : 'bg-gray-100 hover:bg-gray-200'
                          }`}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-gray-400 mt-2">
                        {day.dayName}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Streak motivator */}
            <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />
              
              <div>
                <span className="bg-indigo-500/20 text-indigo-300 text-[10px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-full border border-indigo-500/30">
                  {isAr ? 'رؤية وتحفيز' : 'STREAK INSIGHT'}
                </span>
                <h3 className="text-xl font-bold mt-4 leading-tight">
                  {isAr ? 'عقلك المنطقي يتطور باستمرار!' : 'Your logic engine is optimizing!'}
                </h3>
                <p className="text-xs text-indigo-200 mt-2 leading-relaxed">
                  {isAr 
                    ? 'بناء عادات من خلال الروتين الشرطي يقلل من "تعب اتخاذ القرار". كلما التزمت بمسارك، وفرت طاقتك الذهنية لمهام أكثر تعقيداً.' 
                    : 'Stacking tasks with logic branches reduces decision fatigue. By executing predefined routines, you free your working memory for creative output.'}
                </p>
              </div>

              <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3 mt-6">
                <Flame size={20} className="text-amber-400 shrink-0" />
                <div className="text-xs">
                  <span className="font-semibold block text-white">
                    {streak} {isAr ? 'أيام متتالية' : 'days streak'}
                  </span>
                  <span className="text-gray-400 text-[11px]">
                    {isAr 
                      ? 'أكمل روتيناً غداً للحفاظ على نشاطك.' 
                      : 'Complete a routine tomorrow to maintain momentum.'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* History log list */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <h3 className="font-medium text-gray-900 flex items-center gap-2 mb-4">
              <Calendar size={18} className="text-indigo-500" />
              {isAr ? 'سجل العمليات الأخير' : 'Recent Completion History'}
            </h3>

            <div className="divide-y divide-gray-100 overflow-hidden">
              {history.map((log) => {
                const completionRate = Math.round((log.completedNodesCount / log.totalNodesCount) * 100);
                
                return (
                  <div key={log.id} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 bg-gray-50 rounded-xl mt-0.5 shrink-0">
                        <CheckCircle size={16} className={completionRate === 100 ? 'text-emerald-500' : 'text-indigo-500'} />
                      </div>
                      <div>
                        <h4 className="font-medium text-sm text-gray-900">{log.flowName}</h4>
                        <div className="flex items-center gap-2 text-xs text-gray-400 mt-1">
                          <span>{formatDate(log.date)}</span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock size={12} />
                            {Math.round(log.durationSpent / 60)} {isAr ? 'دقيقة' : 'mins'}
                          </span>
                        </div>
                        {log.feedback && (
                          <div className="mt-2 text-xs bg-indigo-50/50 border border-indigo-100/50 rounded-lg p-2.5 text-indigo-950">
                            <strong>{isAr ? 'تحليل الذكاء الاصطناعي:' : 'AI Feedback:'}</strong> {log.feedback}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                      <div className="flex flex-col items-end">
                        <span className="text-xs font-semibold text-gray-900 bg-gray-50 px-2.5 py-1 rounded-full border border-gray-100">
                          {log.completedNodesCount} / {log.totalNodesCount} {isAr ? 'خطوة' : 'steps'} ({completionRate}%)
                        </span>
                        {/* Simple progress pill */}
                        <div className="w-24 h-1.5 bg-gray-100 rounded-full mt-1.5 overflow-hidden">
                          <div 
                            className="h-full bg-indigo-500" 
                            style={{ width: `${completionRate}%` }}
                          />
                        </div>
                      </div>

                      <button
                        onClick={() => onDeleteLog(log.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title={isAr ? 'حذف هذا السجل' : 'Delete log'}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
