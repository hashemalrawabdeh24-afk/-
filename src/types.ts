/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type FlowNodeType = 'start' | 'action' | 'condition' | 'end';

export interface FlowNode {
  id: string;
  type: FlowNodeType;
  title: string;
  description: string;
  duration: number; // in minutes (0 for conditions/ends)
  checklist: string[]; // subtasks
  yesNodeId?: string; // only for 'condition'
  noNodeId?: string;  // only for 'condition'
  nextNodeId?: string; // for 'start' or 'action'
  x: number; // visual placement X
  y: number; // visual placement Y
}

export type FlowCategory = 'morning' | 'productivity' | 'wellness' | 'custom';

export interface LifeFlow {
  id: string;
  name: string;
  description: string;
  nodes: FlowNode[];
  category: FlowCategory;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CompletedNodeLog {
  nodeId: string;
  title: string;
  type: FlowNodeType;
  durationSpent: number; // in seconds
  completedChecklist: string[];
  decision?: 'yes' | 'no'; // if type is condition
}

export interface FlowHistoryLog {
  id: string;
  flowId: string;
  flowName: string;
  date: string; // ISO String
  durationSpent: number; // total duration in seconds
  completedNodesCount: number;
  totalNodesCount: number;
  completedNodes: CompletedNodeLog[];
  feedback?: string; // AI feedback on execution if requested
}

export interface AISuggestion {
  feedback: string;
  improvements: {
    nodeId: string;
    suggestedChange: string;
    reason: string;
  }[];
  newHabitStackSuggestions: string[];
}
