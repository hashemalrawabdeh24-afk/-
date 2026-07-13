/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { LifeFlow, FlowNode, FlowNodeType } from '../types';
import { 
  Play, HelpCircle, CheckSquare, Plus, Trash2, Edit2, 
  Settings, Sparkles, Check, RefreshCw, Move, HelpCircle as HelpIcon,
  X, CheckCircle2, ChevronRight, Zap
} from 'lucide-react';

interface FlowDesignerProps {
  flow: LifeFlow;
  onUpdateFlow: (updated: LifeFlow) => void;
  language: 'ar' | 'en';
}

export default function FlowDesigner({
  flow,
  onUpdateFlow,
  language
}: FlowDesignerProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0, nodeX: 0, nodeY: 0 });
  const [aiLoading, setAiLoading] = useState(false);
  const [hasGeminiKey, setHasGeminiKey] = useState<boolean>(true);

  const canvasRef = useRef<HTMLDivElement>(null);

  const isAr = language === 'ar';

  useEffect(() => {
    // Check if Gemini key is available
    fetch('/api/config')
      .then(res => res.json())
      .then(data => setHasGeminiKey(data.hasGeminiKey))
      .catch(() => setHasGeminiKey(false));
  }, []);

  const selectedNode = flow.nodes.find(n => n.id === selectedNodeId);

  // Update a single node property
  const handleUpdateNode = (nodeId: string, updates: Partial<FlowNode>) => {
    const updatedNodes = flow.nodes.map(node => {
      if (node.id === nodeId) {
        return { ...node, ...updates };
      }
      return node;
    });
    onUpdateFlow({ ...flow, nodes: updatedNodes, updatedAt: new Date().toISOString() });
  };

  // Add a new node
  const handleAddNode = (type: FlowNodeType) => {
    const id = `${type}_${Date.now().toString().slice(-4)}`;
    
    // Find canvas center or suitable position
    const x = 300 + (Math.random() * 80 - 40);
    const y = 200 + (Math.random() * 80 - 40);

    const newNode: FlowNode = {
      id,
      type,
      title: type === 'start' ? (isAr ? 'بداية المسار' : 'Start') : 
             type === 'action' ? (isAr ? 'خطوة جديدة' : 'New Action') :
             type === 'condition' ? (isAr ? 'هل الشرط صحيح؟' : 'Is Condition?') : 
             (isAr ? 'نهاية المسار' : 'End'),
      description: type === 'condition' ? (isAr ? 'قم بصياغة سؤال للاختيار المنطقي' : 'Ask a yes/no decision question') : '',
      duration: type === 'action' ? 10 : 0,
      checklist: [],
      x,
      y
    };

    onUpdateFlow({
      ...flow,
      nodes: [...flow.nodes, newNode],
      updatedAt: new Date().toISOString()
    });
    setSelectedNodeId(id);
  };

  // Delete a node and remove any connections pointing to it
  const handleDeleteNode = (nodeId: string) => {
    if (nodeId === 'start') {
      alert(isAr ? 'لا يمكنك حذف عقدة البداية الأساسية.' : 'You cannot delete the primary start node.');
      return;
    }

    const updatedNodes = flow.nodes
      .filter(node => node.id !== nodeId)
      .map(node => {
        const cleaned = { ...node };
        if (cleaned.nextNodeId === nodeId) delete cleaned.nextNodeId;
        if (cleaned.yesNodeId === nodeId) delete cleaned.yesNodeId;
        if (cleaned.noNodeId === nodeId) delete cleaned.noNodeId;
        return cleaned;
      });

    onUpdateFlow({
      ...flow,
      nodes: updatedNodes,
      updatedAt: new Date().toISOString()
    });

    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null);
    }
  };

  // Drag handlers
  const handleNodeMouseDown = (e: React.MouseEvent, node: FlowNode) => {
    // Prevent dragging from input fields or button clicks inside the card
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('select')) {
      return;
    }

    e.preventDefault();
    setDraggedNodeId(node.id);
    setDragStart({
      x: e.clientX,
      y: e.clientY,
      nodeX: node.x,
      nodeY: node.y
    });
    setSelectedNodeId(node.id);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (!draggedNodeId) return;

    const deltaX = e.clientX - dragStart.x;
    const deltaY = e.clientY - dragStart.y;

    // Grid snap size
    const snapSize = 10;
    const rawX = dragStart.nodeX + deltaX;
    const rawY = dragStart.nodeY + deltaY;
    
    const snappedX = Math.round(rawX / snapSize) * snapSize;
    const snappedY = Math.round(rawY / snapSize) * snapSize;

    // Boundary constraints
    const x = Math.max(20, Math.min(2000, snappedX));
    const y = Math.max(20, Math.min(1200, snappedY));

    handleUpdateNode(draggedNodeId, { x, y });
  };

  const handleCanvasMouseUpOrLeave = () => {
    setDraggedNodeId(null);
  };

  // AI Checklist Generation
  const handleAiChecklistSuggest = async () => {
    if (!selectedNode || selectedNode.type !== 'action') return;
    setAiLoading(true);

    try {
      const response = await fetch('/api/flow/suggest-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodeTitle: selectedNode.title,
          nodeDescription: selectedNode.description,
          flowContext: flow.name,
          language
        }),
      });

      if (!response.ok) throw new Error('Failed to fetch AI suggestions');

      const data = await response.json();
      if (data.checklist && data.checklist.length > 0) {
        handleUpdateNode(selectedNode.id, {
          checklist: [...new Set([...selectedNode.checklist, ...data.checklist])]
        });
      }
    } catch (err) {
      console.error(err);
      alert(isAr ? 'عذراً، فشل جلب مهام الذكاء الاصطناعي.' : 'Failed to retrieve suggestions from AI.');
    } finally {
      setAiLoading(false);
    }
  };

  // Checklist item management
  const [newCheckItem, setNewCheckItem] = useState('');
  
  const handleAddCheckItem = () => {
    if (!selectedNode || !newCheckItem.trim()) return;
    const currentList = selectedNode.checklist || [];
    handleUpdateNode(selectedNode.id, {
      checklist: [...currentList, newCheckItem.trim()]
    });
    setNewCheckItem('');
  };

  const handleRemoveCheckItem = (indexToRemove: number) => {
    if (!selectedNode) return;
    handleUpdateNode(selectedNode.id, {
      checklist: (selectedNode.checklist || []).filter((_, idx) => idx !== indexToRemove)
    });
  };

  // Helper to draw connection lines
  const renderConnections = () => {
    return flow.nodes.map(node => {
      const paths: React.ReactNode[] = [];

      const drawArrow = (fromX: number, fromY: number, toX: number, toY: number, color: string, label?: string) => {
        // Adjust coordinate points slightly to match boundary borders
        const dx = toX - fromX;
        const dy = toY - fromY;
        const length = Math.sqrt(dx * dx + dy * dy);
        if (length === 0) return null;

        // Offset positions so arrows connect with card edges cleanly (widths/heights accounted)
        const offsetFromX = fromX + (dx / length) * 80; // approximate half card width
        const offsetFromY = fromY;
        const offsetToX = toX - (dx / length) * 85;
        const offsetToY = toY;

        // Visual curve
        const controlX = (offsetFromX + offsetToX) / 2;
        const pathData = `M ${offsetFromX} ${offsetFromY} C ${controlX} ${offsetFromY}, ${controlX} ${offsetToY}, ${offsetToX} ${offsetToY}`;

        // Text tag for Yes/No decisions
        const textX = (offsetFromX + offsetToX) / 2;
        const textY = (offsetFromY + offsetToY) / 2 - 8;

        return (
          <g key={`${node.id}-to-${fromX}-${toX}`}>
            <path
              d={pathData}
              fill="none"
              stroke={color}
              strokeWidth="2.5"
              strokeDasharray={label ? '4 2' : 'none'}
              className="transition-all duration-300 hover:stroke-indigo-600"
            />
            {/* Arrow Head */}
            <polygon
              points={`${offsetToX},${offsetToY} ${offsetToX - 8},${offsetToY - 5} ${offsetToX - 8},${offsetToY + 5}`}
              transform={`rotate(${(Math.atan2(offsetToY - offsetFromY, offsetToX - offsetFromX) * 180) / Math.PI} ${offsetToX} ${offsetToY})`}
              fill={color}
            />
            {label && (
              <text
                x={textX}
                y={textY}
                textAnchor="middle"
                className="text-[10px] font-bold px-1 py-0.5"
                fill={label === 'Yes' || label === 'نعم' ? '#059669' : '#DC2626'}
              >
                {label}
              </text>
            )}
          </g>
        );
      };

      if (node.nextNodeId) {
        const target = flow.nodes.find(n => n.id === node.nextNodeId);
        if (target) {
          const arrow = drawArrow(node.x + 90, node.y, target.x + 90, target.y, '#94A3B8');
          if (arrow) paths.push(arrow);
        }
      }

      if (node.yesNodeId) {
        const target = flow.nodes.find(n => n.id === node.yesNodeId);
        if (target) {
          const arrow = drawArrow(node.x + 90, node.y, target.x + 90, target.y, '#10B981', isAr ? 'نعم' : 'Yes');
          if (arrow) paths.push(arrow);
        }
      }

      if (node.noNodeId) {
        const target = flow.nodes.find(n => n.id === node.noNodeId);
        if (target) {
          const arrow = drawArrow(node.x + 90, node.y, target.x + 90, target.y, '#EF4444', isAr ? 'لا' : 'No');
          if (arrow) paths.push(arrow);
        }
      }

      return paths;
    });
  };

  const nodeColorClass = (type: FlowNodeType) => {
    switch (type) {
      case 'start': return 'border-indigo-500 bg-indigo-50 text-indigo-900 shadow-indigo-100/50';
      case 'action': return 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-emerald-100/50';
      case 'condition': return 'border-amber-500 bg-amber-50 text-amber-900 shadow-amber-100/50';
      case 'end': return 'border-rose-500 bg-rose-50 text-rose-900 shadow-rose-100/50';
    }
  };

  const nodeIcon = (type: FlowNodeType) => {
    switch (type) {
      case 'start': return <Play size={16} className="text-indigo-600" />;
      case 'action': return <CheckSquare size={16} className="text-emerald-600" />;
      case 'condition': return <HelpCircle size={16} className="text-amber-600" />;
      case 'end': return <CheckCircle2 size={16} className="text-rose-600" />;
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-6" id="designer-canvas-hub">
      {/* Node creation tools and canvas */}
      <div className="xl:col-span-3 space-y-4">
        {/* Designer Tools */}
        <div className="bg-white p-3.5 rounded-2xl border border-gray-100 flex flex-wrap gap-2.5 items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mr-1">
              {isAr ? 'إضافة عقدة:' : 'ADD LOGIC NODE:'}
            </span>
            <button
              id="add-node-action"
              onClick={() => handleAddNode('action')}
              className="flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold py-1.5 px-3 rounded-lg border border-emerald-200/50 transition-colors cursor-pointer"
            >
              <Plus size={14} />
              {isAr ? 'خطوة/مهمة' : 'Action step'}
            </button>
            <button
              id="add-node-condition"
              onClick={() => handleAddNode('condition')}
              className="flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold py-1.5 px-3 rounded-lg border border-amber-200/50 transition-colors cursor-pointer"
            >
              <Plus size={14} />
              {isAr ? 'شرط منطقي (نعم/لا)' : 'Condition gate'}
            </button>
            <button
              id="add-node-end"
              onClick={() => handleAddNode('end')}
              className="flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold py-1.5 px-3 rounded-lg border border-rose-200/50 transition-colors cursor-pointer"
            >
              <Plus size={14} />
              {isAr ? 'حالة نهاية' : 'End point'}
            </button>
          </div>
          
          <span className="text-xs text-gray-400 hidden sm:inline-block">
            {isAr ? '💡 اسحب العقد لترتيب مظهر المخطط الانسيابي.' : '💡 Drag nodes to visually arrange the flowchart.'}
          </span>
        </div>

        {/* 2D Drag-and-Drop Interactive Flow Canvas */}
        <div 
          ref={canvasRef}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUpOrLeave}
          onMouseLeave={handleCanvasMouseUpOrLeave}
          className="relative bg-slate-50 border border-gray-200 rounded-3xl h-[600px] overflow-auto shadow-inner select-none cursor-grab active:cursor-grabbing"
          style={{
            backgroundImage: 'radial-gradient(#e2e8f0 1.5px, transparent 1.5px)',
            backgroundSize: '24px 24px',
          }}
          id="visual-canvas"
        >
          {/* SVG Connection Lines layer */}
          <svg className="absolute top-0 left-0 w-[2400px] h-[1600px] pointer-events-none z-0">
            {renderConnections()}
          </svg>

          {/* Interactive Flow Nodes */}
          {flow.nodes.map((node) => {
            const isSelected = node.id === selectedNodeId;
            return (
              <div
                key={node.id}
                onMouseDown={(e) => handleNodeMouseDown(e, node)}
                style={{ left: node.x, top: node.y }}
                className={`absolute w-44 p-3.5 rounded-2xl border-2 shadow-sm transition-shadow z-10 ${nodeColorClass(node.type)} ${
                  isSelected ? 'ring-2 ring-indigo-500/80 ring-offset-2' : ''
                }`}
                id={`node-card-${node.id}`}
              >
                <div className="flex items-center justify-between gap-1 border-b border-gray-100 pb-1.5 mb-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold truncate">
                    {nodeIcon(node.type)}
                    {node.title}
                  </span>
                  <div className="flex items-center gap-1">
                    <Move size={12} className="text-gray-400" />
                  </div>
                </div>

                <p className="text-[10px] text-gray-500 line-clamp-2 leading-relaxed">
                  {node.description || (node.type === 'start' ? (isAr ? 'البداية المنطقية' : 'Flow starts here') : (isAr ? 'لا يوجد تفاصيل' : 'No description'))}
                </p>

                {node.duration > 0 && (
                  <span className="text-[9px] font-bold bg-white/60 border border-gray-100 rounded-sm py-0.5 px-1.5 mt-2 inline-block">
                    ⏱️ {node.duration} {isAr ? 'دقائق' : 'mins'}
                  </span>
                )}

                {node.checklist && node.checklist.length > 0 && (
                  <span className="text-[9px] font-bold bg-indigo-500/10 text-indigo-700 rounded-sm py-0.5 px-1.5 mt-2 inline-block ml-1">
                    📋 {node.checklist.length} {isAr ? 'مهام فرعية' : 'tasks'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Property Editor Sidebar Panel */}
      <div className="xl:col-span-1 bg-white p-5 rounded-2xl border border-gray-100 shadow-xs space-y-4">
        <h3 className="font-semibold text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-2">
          <Settings size={18} className="text-gray-500" />
          {isAr ? 'لوحة تعديل الخصائص' : 'Property Editor'}
        </h3>

        {selectedNode ? (
          <div className="space-y-4" id="property-editor-panel">
            {/* Type badge */}
            <div className="flex justify-between items-center bg-gray-50 p-2.5 rounded-xl border border-gray-100">
              <span className="text-xs text-gray-400 font-medium">{isAr ? 'نوع العقدة:' : 'Node Type:'}</span>
              <span className="text-xs font-extrabold uppercase bg-white border border-gray-200 px-2.5 py-0.5 rounded-full shadow-2xs">
                {selectedNode.type}
              </span>
            </div>

            {/* Title field */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-500 block">{isAr ? 'عنوان الخطوة:' : 'Step Title:'}</label>
              <input
                id="edit-node-title"
                type="text"
                value={selectedNode.title}
                onChange={(e) => handleUpdateNode(selectedNode.id, { title: e.target.value })}
                className="w-full text-sm p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
              />
            </div>

            {/* Description field */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-500 block">
                {selectedNode.type === 'condition' ? (isAr ? 'سؤال القرار (نعم/لا):' : 'Decision Question:') : (isAr ? 'شرح تفصيلي للخطوة:' : 'Detailed Description:')}
              </label>
              <textarea
                id="edit-node-desc"
                value={selectedNode.description}
                onChange={(e) => handleUpdateNode(selectedNode.id, { description: e.target.value })}
                rows={3}
                className="w-full text-xs p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white resize-none"
              />
            </div>

            {/* Duration (Action only) */}
            {selectedNode.type === 'action' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-500 block">{isAr ? 'المدة الزمنية (بالدقائق):' : 'Duration (Minutes):'}</label>
                <input
                  id="edit-node-duration"
                  type="number"
                  min="1"
                  max="120"
                  value={selectedNode.duration}
                  onChange={(e) => handleUpdateNode(selectedNode.id, { duration: Math.max(1, parseInt(e.target.value) || 0) })}
                  className="w-full text-sm p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                />
              </div>
            )}

            {/* Connection logic inputs */}
            {selectedNode.type !== 'end' && (
              <div className="border-t border-gray-100 pt-3 space-y-3">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  {isAr ? 'الربط والمسارات المنطقية' : 'Routing Logic'}
                </h4>

                {/* NextNode Connection for start & action */}
                {(selectedNode.type === 'start' || selectedNode.type === 'action') && (
                  <div className="space-y-1.5">
                    <label className="text-xs text-gray-500 block">{isAr ? 'الخطوة التالية مباشرة:' : 'Next Step:'}</label>
                    <select
                      id="edit-node-next"
                      value={selectedNode.nextNodeId || ''}
                      onChange={(e) => handleUpdateNode(selectedNode.id, { nextNodeId: e.target.value || undefined })}
                      className="w-full text-xs p-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white cursor-pointer"
                    >
                      <option value="">{isAr ? '— لا توجد (نهاية) —' : '— None (Terminates) —'}</option>
                      {flow.nodes
                        .filter(n => n.id !== selectedNode.id && n.id !== 'start')
                        .map(n => (
                          <option key={n.id} value={n.id}>{n.title} ({n.id})</option>
                        ))
                      }
                    </select>
                  </div>
                )}

                {/* Yes/No Connections for condition */}
                {selectedNode.type === 'condition' && (
                  <div className="grid grid-cols-1 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs text-emerald-700 font-semibold block">{isAr ? 'في حال نعم (Yes):' : 'If Yes:'}</label>
                      <select
                        id="edit-node-yes"
                        value={selectedNode.yesNodeId || ''}
                        onChange={(e) => handleUpdateNode(selectedNode.id, { yesNodeId: e.target.value || undefined })}
                        className="w-full text-xs p-2 bg-emerald-50/50 border border-emerald-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white cursor-pointer"
                      >
                        <option value="">{isAr ? '— تصفية —' : '— Select —'}</option>
                        {flow.nodes
                          .filter(n => n.id !== selectedNode.id && n.id !== 'start')
                          .map(n => (
                            <option key={n.id} value={n.id}>{n.title} ({n.id})</option>
                          ))
                        }
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-red-700 font-semibold block">{isAr ? 'في حال لا (No):' : 'If No:'}</label>
                      <select
                        id="edit-node-no"
                        value={selectedNode.noNodeId || ''}
                        onChange={(e) => handleUpdateNode(selectedNode.id, { noNodeId: e.target.value || undefined })}
                        className="w-full text-xs p-2 bg-red-50/50 border border-red-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 focus:bg-white cursor-pointer"
                      >
                        <option value="">{isAr ? '— تصفية —' : '— Select —'}</option>
                        {flow.nodes
                          .filter(n => n.id !== selectedNode.id && n.id !== 'start')
                          .map(n => (
                            <option key={n.id} value={n.id}>{n.title} ({n.id})</option>
                          ))
                        }
                      </select>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Checklist management (Action type only) */}
            {selectedNode.type === 'action' && (
              <div className="border-t border-gray-100 pt-3 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    {isAr ? 'المهام الفرعية المطلوبة' : 'Subtasks / Checklist'}
                  </h4>
                  {hasGeminiKey && (
                    <button
                      id="suggest-checklist-ai"
                      onClick={handleAiChecklistSuggest}
                      disabled={aiLoading}
                      title={isAr ? 'استعن بالذكاء الاصطناعي لاقتراح خطوات مصغرة' : 'Let AI suggest checklist items'}
                      className="p-1 text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-md transition-colors flex items-center justify-center cursor-pointer"
                    >
                      {aiLoading ? <RefreshCw size={12} className="animate-spin" /> : <Sparkles size={12} />}
                    </button>
                  )}
                </div>

                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {(selectedNode.checklist || []).map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-gray-50 p-2 rounded-lg text-xs text-gray-700 border border-gray-100/50">
                      <span className="truncate">{item}</span>
                      <button
                        onClick={() => handleRemoveCheckItem(idx)}
                        className="text-gray-400 hover:text-red-500 transition-colors p-0.5"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {(selectedNode.checklist || []).length === 0 && (
                    <div className="text-[11px] text-gray-400 text-center py-2 italic">
                      {isAr ? 'لا توجد مهام فرعية مضافة بعد' : 'No subtasks added yet'}
                    </div>
                  )}
                </div>

                <div className="flex gap-1">
                  <input
                    id="new-checklist-item-input"
                    type="text"
                    placeholder={isAr ? 'أضف روتين مصغر...' : 'Add micro-habit...'}
                    value={newCheckItem}
                    onChange={(e) => setNewCheckItem(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddCheckItem()}
                    className="flex-1 text-xs p-1.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none"
                  />
                  <button
                    id="add-checklist-item"
                    onClick={handleAddCheckItem}
                    className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-1.5 px-2.5 rounded-lg cursor-pointer"
                  >
                    {isAr ? 'أضف' : 'Add'}
                  </button>
                </div>
              </div>
            )}

            {/* Delete button */}
            <div className="border-t border-gray-100 pt-3">
              <button
                id="delete-current-node"
                onClick={() => handleDeleteNode(selectedNode.id)}
                className="w-full flex items-center justify-center gap-1.5 text-xs text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100/80 p-2 rounded-lg border border-red-200/20 transition-all cursor-pointer"
              >
                <Trash2 size={12} />
                {isAr ? 'حذف هذه العقدة' : 'Delete Logic Node'}
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 px-4 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mx-auto mb-3">
              <Zap size={18} />
            </div>
            <p className="text-xs text-gray-500 font-medium">
              {isAr ? 'يرجى النقر على أي عقدة في المخطط لعرض وتعديل خصائصها وعلاقاتها المنطقية.' : 'Click on any node in the canvas to configure its title, checklist, and connection logic.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
