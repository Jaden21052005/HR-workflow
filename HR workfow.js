import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Play, Trash2, Download, Upload, ZoomIn, ZoomOut, Maximize2, Plus } from 'lucide-react';

// Mock API Layer
const mockAPI = {
  getAutomations: async () => {
    return [
      { id: 'send_email', label: 'Send Email', params: ['to', 'subject', 'body'] },
      { id: 'generate_doc', label: 'Generate Document', params: ['template', 'recipient'] },
      { id: 'send_notification', label: 'Send Notification', params: ['user', 'message'] },
      { id: 'update_record', label: 'Update Record', params: ['recordId', 'fields'] },
    ];
  },
  simulate: async (workflow) => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const steps = [];
    const { nodes, edges } = workflow;
    
    const startNode = nodes.find(n => n.type === 'startNode');
    if (!startNode) {
      return { success: false, error: 'No start node found', steps: [] };
    }
    
    let currentNodeId = startNode.id;
    const visited = new Set();
    
    while (currentNodeId && !visited.has(currentNodeId)) {
      visited.add(currentNodeId);
      const node = nodes.find(n => n.id === currentNodeId);
      
      if (!node) break;
      
      steps.push({
        nodeId: node.id,
        type: node.type,
        label: node.data.label,
        status: 'completed',
        timestamp: new Date().toISOString(),
        details: `Executed ${node.type}: ${node.data.label || 'Untitled'}`,
      });
      
      if (node.type === 'endNode') break;
      
      const nextEdge = edges.find(e => e.source === currentNodeId);
      currentNodeId = nextEdge?.target;
    }
    
    return { success: true, steps };
  },
};

// Custom Node Component
const NodeComponent = ({ node, isSelected, onClick, onDragStart, onHandleMouseDown, connectingFrom }) => {
  const getNodeStyle = () => {
    const baseStyle = 'absolute cursor-move rounded-xl border-2 shadow-lg transition-all';
    const selectedBorder = isSelected ? 'ring-4 ring-blue-400 ring-opacity-50 shadow-xl' : '';
    
    const typeStyles = {
      startNode: `bg-gradient-to-br from-green-50 to-green-100 ${isSelected ? 'border-green-500' : 'border-green-400'}`,
      taskNode: `bg-gradient-to-br from-blue-50 to-blue-100 ${isSelected ? 'border-blue-500' : 'border-blue-400'}`,
      approvalNode: `bg-gradient-to-br from-purple-50 to-purple-100 ${isSelected ? 'border-purple-500' : 'border-purple-400'}`,
      automatedNode: `bg-gradient-to-br from-orange-50 to-orange-100 ${isSelected ? 'border-orange-500' : 'border-orange-400'}`,
      endNode: `bg-gradient-to-br from-red-50 to-red-100 ${isSelected ? 'border-red-500' : 'border-red-400'}`,
    };
    
    return `${baseStyle} ${typeStyles[node.type] || ''} ${selectedBorder}`;
  };

  const getIconColor = () => {
    const colors = {
      startNode: 'bg-green-500',
      taskNode: 'bg-blue-500',
      approvalNode: 'bg-purple-500',
      automatedNode: 'bg-orange-500',
      endNode: 'bg-red-500',
    };
    return colors[node.type] || 'bg-gray-500';
  };

  const getTextColor = () => {
    const colors = {
      startNode: 'text-green-900',
      taskNode: 'text-blue-900',
      approvalNode: 'text-purple-900',
      automatedNode: 'text-orange-900',
      endNode: 'text-red-900',
    };
    return colors[node.type] || 'text-gray-900';
  };

  return (
    <div
      className={getNodeStyle()}
      style={{ 
        left: node.position.x, 
        top: node.position.y,
        minWidth: '200px',
        padding: '16px',
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick(node);
      }}
      onMouseDown={(e) => {
        if (e.button === 0 && e.target === e.currentTarget) {
          e.stopPropagation();
          onDragStart(node, e);
        }
      }}
    >
      <div className="flex items-start gap-3 mb-2">
        <div className={`w-10 h-10 rounded-lg ${getIconColor()} flex items-center justify-center text-white font-bold flex-shrink-0`}>
          {node.type === 'startNode' && '▶'}
          {node.type === 'taskNode' && '✓'}
          {node.type === 'approvalNode' && '👤'}
          {node.type === 'automatedNode' && '⚡'}
          {node.type === 'endNode' && '⬛'}
        </div>
        <div className="flex-1 min-w-0">
          <div className={`font-bold text-sm ${getTextColor()} mb-1`}>
            {node.data.label || 'Untitled'}
          </div>
          {node.type === 'taskNode' && node.data.assignee && (
            <div className="text-xs text-blue-600 truncate">👤 {node.data.assignee}</div>
          )}
          {node.type === 'approvalNode' && node.data.approverRole && (
            <div className="text-xs text-purple-600 truncate">Approver: {node.data.approverRole}</div>
          )}
          {node.type === 'automatedNode' && node.data.action && (
            <div className="text-xs text-orange-600 truncate">⚡ {node.data.action}</div>
          )}
        </div>
      </div>
      
      {/* Output Connection Handle (Right) - Drag to connect */}
      <div
        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-white border-3 border-gray-400 rounded-full cursor-crosshair hover:bg-blue-100 hover:border-blue-500 hover:scale-125 transition-all shadow-md z-10 flex items-center justify-center"
        onMouseDown={(e) => {
          e.stopPropagation();
          onHandleMouseDown(node.id, 'output', e);
        }}
        title="Drag to connect"
      >
        <Plus size={12} className="text-gray-600" />
      </div>
      
      {/* Input Connection Handle (Left) */}
      <div
        className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-white border-3 border-gray-400 rounded-full hover:bg-green-100 hover:border-green-500 hover:scale-125 transition-all shadow-md z-10"
        title="Connection target"
      />
      
      {connectingFrom === node.id && (
        <div className="absolute inset-0 border-3 border-blue-500 rounded-xl pointer-events-none animate-pulse" />
      )}
    </div>
  );
};

// Edge Component with curved paths
const EdgeComponent = ({ edge, nodes }) => {
  const sourceNode = nodes.find(n => n.id === edge.source);
  const targetNode = nodes.find(n => n.id === edge.target);
  
  if (!sourceNode || !targetNode) return null;
  
  const x1 = sourceNode.position.x + 200;
  const y1 = sourceNode.position.y + 40;
  const x2 = targetNode.position.x;
  const y2 = targetNode.position.y + 40;
  
  const dx = x2 - x1;
  const dy = y2 - y1;
  
  // Create curved path
  const curvature = 0.3;
  const cx1 = x1 + dx * curvature;
  const cx2 = x2 - dx * curvature;
  
  const path = `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
  
  return (
    <g>
      <path
        d={path}
        stroke="#94a3b8"
        strokeWidth="3"
        fill="none"
        markerEnd="url(#arrowhead)"
      />
    </g>
  );
};

// Temporary connection line while dragging
const TempConnectionLine = ({ from, to }) => {
  if (!from || !to) return null;
  
  const dx = to.x - from.x;
  const curvature = 0.3;
  const cx1 = from.x + dx * curvature;
  const cx2 = to.x - dx * curvature;
  
  const path = `M ${from.x} ${from.y} C ${cx1} ${from.y}, ${cx2} ${to.y}, ${to.x} ${to.y}`;
  
  return (
    <path
      d={path}
      stroke="#3b82f6"
      strokeWidth="3"
      fill="none"
      strokeDasharray="8 4"
      className="pointer-events-none"
    />
  );
};

// Node Configuration Forms
const StartNodeForm = ({ data, onChange }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-sm font-medium mb-1">Start Title</label>
      <input
        type="text"
        value={data.label || ''}
        onChange={(e) => onChange({ ...data, label: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
        placeholder="Workflow Start"
      />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Metadata (Key-Value)</label>
      <textarea
        value={data.metadata || ''}
        onChange={(e) => onChange({ ...data, metadata: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
        rows="3"
        placeholder="key1: value1&#10;key2: value2"
      />
    </div>
  </div>
);

const TaskNodeForm = ({ data, onChange }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-sm font-medium mb-1">Title *</label>
      <input
        type="text"
        value={data.label || ''}
        onChange={(e) => onChange({ ...data, label: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        placeholder="Task name"
        required
      />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Description</label>
      <textarea
        value={data.description || ''}
        onChange={(e) => onChange({ ...data, description: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        rows="2"
        placeholder="Task description"
      />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Assignee</label>
      <input
        type="text"
        value={data.assignee || ''}
        onChange={(e) => onChange({ ...data, assignee: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        placeholder="john.doe@company.com"
      />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Due Date</label>
      <input
        type="date"
        value={data.dueDate || ''}
        onChange={(e) => onChange({ ...data, dueDate: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Custom Fields</label>
      <textarea
        value={data.customFields || ''}
        onChange={(e) => onChange({ ...data, customFields: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        rows="2"
        placeholder="field1: value1&#10;field2: value2"
      />
    </div>
  </div>
);

const ApprovalNodeForm = ({ data, onChange }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-sm font-medium mb-1">Title</label>
      <input
        type="text"
        value={data.label || ''}
        onChange={(e) => onChange({ ...data, label: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        placeholder="Approval step"
      />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Approver Role</label>
      <select
        value={data.approverRole || ''}
        onChange={(e) => onChange({ ...data, approverRole: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
      >
        <option value="">Select role</option>
        <option value="Manager">Manager</option>
        <option value="HRBP">HRBP</option>
        <option value="Director">Director</option>
        <option value="VP">VP</option>
      </select>
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Auto-approve Threshold</label>
      <input
        type="number"
        value={data.autoApproveThreshold || ''}
        onChange={(e) => onChange({ ...data, autoApproveThreshold: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        placeholder="0"
      />
    </div>
  </div>
);

const AutomatedNodeForm = ({ data, onChange, automations }) => {
  const selectedAutomation = automations.find(a => a.id === data.actionId);
  
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Title</label>
        <input
          type="text"
          value={data.label || ''}
          onChange={(e) => onChange({ ...data, label: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          placeholder="Automated step"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Action</label>
        <select
          value={data.actionId || ''}
          onChange={(e) => {
            const automation = automations.find(a => a.id === e.target.value);
            onChange({ ...data, actionId: e.target.value, action: automation?.label, actionParams: {} });
          }}
          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
        >
          <option value="">Select action</option>
          {automations.map(auto => (
            <option key={auto.id} value={auto.id}>{auto.label}</option>
          ))}
        </select>
      </div>
      {selectedAutomation && (
        <div className="space-y-3">
          <label className="block text-sm font-medium">Action Parameters</label>
          {selectedAutomation.params.map(param => (
            <div key={param}>
              <label className="block text-xs text-gray-600 mb-1">{param}</label>
              <input
                type="text"
                value={data.actionParams?.[param] || ''}
                onChange={(e) => onChange({
                  ...data,
                  actionParams: { ...data.actionParams, [param]: e.target.value }
                })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                placeholder={`Enter ${param}`}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const EndNodeForm = ({ data, onChange }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-sm font-medium mb-1">End Message</label>
      <textarea
        value={data.endMessage || ''}
        onChange={(e) => onChange({ ...data, endMessage: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
        rows="2"
        placeholder="Workflow completed successfully"
      />
    </div>
    <div className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={data.showSummary || false}
        onChange={(e) => onChange({ ...data, showSummary: e.target.checked })}
        className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
      />
      <label className="text-sm font-medium">Show Summary</label>
    </div>
  </div>
);

// Main Application
export default function HRWorkflowDesigner() {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [automations, setAutomations] = useState([]);
  const [showSimulation, setShowSimulation] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [draggingNode, setDraggingNode] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [connectingFrom, setConnectingFrom] = useState(null);
  const [tempConnection, setTempConnection] = useState(null);
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef(null);

  useEffect(() => {
    mockAPI.getAutomations().then(setAutomations);
  }, []);

  useEffect(() => {
    if (!draggingNode) return;

    const handleMouseMove = (e) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left - dragOffset.x) / zoom;
      const y = (e.clientY - rect.top - dragOffset.y) / zoom;

      setNodes(prev => prev.map(node =>
        node.id === draggingNode.id
          ? { ...node, position: { x, y } }
          : node
      ));
    };

    const handleMouseUp = () => {
      setDraggingNode(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingNode, dragOffset, zoom]);

  // Handle connection dragging
  useEffect(() => {
    if (!connectingFrom) return;

    const handleMouseMove = (e) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / zoom;
      const y = (e.clientY - rect.top) / zoom;
      
      const sourceNode = nodes.find(n => n.id === connectingFrom);
      if (sourceNode) {
        setTempConnection({
          from: { x: sourceNode.position.x + 200, y: sourceNode.position.y + 40 },
          to: { x, y }
        });
      }
    };

    const handleMouseUp = (e) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        setConnectingFrom(null);
        setTempConnection(null);
        return;
      }
      
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / zoom;
      const y = (e.clientY - rect.top) / zoom;
      
      // Find if mouse is over a node's input handle
      const targetNode = nodes.find(n => {
        const nodeX = n.position.x;
        const nodeY = n.position.y + 40;
        const distance = Math.sqrt(Math.pow(x - nodeX, 2) + Math.pow(y - nodeY, 2));
        return distance < 30 && n.id !== connectingFrom;
      });
      
      if (targetNode) {
        const newEdge = {
          id: `edge-${connectingFrom}-${targetNode.id}`,
          source: connectingFrom,
          target: targetNode.id,
        };
        setEdges(prev => [...prev, newEdge]);
      }
      
      setConnectingFrom(null);
      setTempConnection(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [connectingFrom, nodes, zoom]);

  const addNode = (type) => {
    const id = `${type}-${Date.now()}`;
    const newNode = {
      id,
      type,
      position: { x: 100 + nodes.length * 30, y: 100 + nodes.length * 30 },
      data: { label: type.replace('Node', '').replace(/([A-Z])/g, ' $1').trim() },
    };
    setNodes(prev => [...prev, newNode]);
  };

  const updateNodeData = (nodeId, newData) => {
    setNodes(prev => prev.map(node =>
      node.id === nodeId ? { ...node, data: newData } : node
    ));
    if (selectedNode?.id === nodeId) {
      setSelectedNode(prev => ({ ...prev, data: newData }));
    }
  };

  const deleteSelected = () => {
    if (selectedNode) {
      setNodes(prev => prev.filter(n => n.id !== selectedNode.id));
      setEdges(prev => prev.filter(e => e.source !== selectedNode.id && e.target !== selectedNode.id));
      setSelectedNode(null);
    }
  };

  const handleNodeClick = (node) => {
    setSelectedNode(node);
  };

  const handleNodeDragStart = (node, e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const offsetX = (e.clientX - rect.left) / zoom - node.position.x;
    const offsetY = (e.clientY - rect.top) / zoom - node.position.y;
    
    setDraggingNode(node);
    setDragOffset({ x: offsetX, y: offsetY });
  };

  const handleHandleMouseDown = (nodeId, type, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (type === 'output') {
      setConnectingFrom(nodeId);
    }
  };

  const runSimulation = async () => {
    setIsSimulating(true);
    setShowSimulation(true);
    
    const workflow = { nodes, edges };
    const result = await mockAPI.simulate(workflow);
    
    setSimulationResult(result);
    setIsSimulating(false);
  };

  const exportWorkflow = () => {
    const workflow = { nodes, edges };
    const blob = new Blob([JSON.stringify(workflow, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workflow.json';
    a.click();
  };

  const importWorkflow = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const workflow = JSON.parse(e.target.result);
          setNodes(workflow.nodes || []);
          setEdges(workflow.edges || []);
          setSelectedNode(null);
        } catch (error) {
          alert('Invalid workflow file');
        }
      };
      reader.readAsText(file);
    }
  };

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.1, 2));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.1, 0.5));
  const handleFitView = () => setZoom(1);

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Sidebar */}
      <div className="w-72 bg-white border-r shadow-lg overflow-y-auto flex flex-col">
        <div className="p-6 border-b bg-gradient-to-r from-indigo-600 to-purple-600">
          <h2 className="text-xl font-bold text-white">HR Workflow Designer</h2>
          <p className="text-indigo-100 text-sm mt-1">Build & Test Workflows</p>
        </div>
        
        <div className="p-4 flex-1 overflow-y-auto">
          <div className="space-y-2 mb-6">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Node Types</h3>
            <button
              onClick={() => addNode('startNode')}
              className="w-full px-4 py-3 bg-gradient-to-r from-green-100 to-green-200 hover:from-green-200 hover:to-green-300 rounded-lg text-sm font-semibold text-green-900 flex items-center gap-2 transition-all shadow-sm hover:shadow"
            >
              <span className="w-6 h-6 rounded bg-green-500 flex items-center justify-center text-white text-xs">▶</span>
              Start Node
            </button>
            <button
              onClick={() => addNode('taskNode')}
              className="w-full px-4 py-3 bg-gradient-to-r from-blue-100 to-blue-200 hover:from-blue-200 hover:to-blue-300 rounded-lg text-sm font-semibold text-blue-900 flex items-center gap-2 transition-all shadow-sm hover:shadow"
            >
              <span className="w-6 h-6 rounded bg-blue-500 flex items-center justify-center text-white text-xs">✓</span>
              Task Node
            </button>
            <button
              onClick={() => addNode('approvalNode')}
              className="w-full px-4 py-3 bg-gradient-to-r from-purple-100 to-purple-200 hover:from-purple-200 hover:to-purple-300 rounded-lg text-sm font-semibold text-purple-900 flex items-center gap-2 transition-all shadow-sm hover:shadow"
            >
              <span className="w-6 h-6 rounded bg-purple-500 flex items-center justify-center text-white text-xs">👤</span>
              Approval Node
            </button>
            <button
              onClick={() => addNode('automatedNode')}
              className="w-full px-4 py-3 bg-gradient-to-r from-orange-100 to-orange-200 hover:from-orange-200 hover:to-orange-300 rounded-lg text-sm font-semibold text-orange-900 flex items-center gap-2 transition-all shadow-sm hover:shadow"
            >
              <span className="w-6 h-6 rounded bg-orange-500 flex items-center justify-center text-white text-xs">⚡</span>
              Automated Step
            </button>
            <button
              onClick={() => addNode('endNode')}
              className="w-full px-4 py-3 bg-gradient-to-r from-red-100 to-red-200 hover:from-red-200 hover:to-red-300 rounded-lg text-sm font-semibold text-red-900 flex items-center gap-2 transition-all shadow-sm hover:shadow"
            >
              <span className="w-6 h-6 rounded bg-red-500 flex items-center justify-center text-white text-xs">⬛</span>
              End Node
            </button>
          </div>

          <div className="space-y-2 mb-6">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Actions</h3>
            <button
              onClick={runSimulation}
              disabled={nodes.length === 0}
              className="w-full px-4 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg"
            >
              <Play size={16} /> Test Workflow
            </button>
            <button
              onClick={deleteSelected}
              disabled={!selectedNode}
              className="w-full px-4 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg"
            >
              <Trash2 size={16} /> Delete Selected
            </button>
            <button
              onClick={exportWorkflow}
              disabled={nodes.length === 0}
              className="w-full px-4 py-3 bg-gray-700 hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg"
            >
              <Download size={16} /> Export JSON
            </button>
            <label className="w-full px-4 py-3 bg-gray-700 hover:bg-gray-800 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md hover:shadow-lg">
              <Upload size={16} /> Import JSON
              <input type="file" accept=".json" onChange={importWorkflow} className="hidden" />
            </label>
          </div>

          {connectingFrom && (
            <div className="mb-6 p-4 bg-blue-50 border-2 border-blue-300 rounded-lg animate-pulse">
              <div className="text-sm font-bold text-blue-900 mb-1">🔗 Connection Mode</div>
              <div className="text-xs text-blue-700">Drag to another node's left handle to connect</div>
              <button
                onClick={() => {
                  setConnectingFrom(null);
                  setTempConnection(null);
                }}
                className="mt-3 text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-all"
              >
                Cancel Connection
              </button>
            </div>
          )}

          {selectedNode && (
            <div className="border-t pt-4">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Node Configuration</h3>
              <div className="text-xs text-gray-500 mb-4 p-2 bg-gray-50 rounded font-mono">
                {selectedNode.id}
              </div>
              {selectedNode.type === 'startNode' && (
                <StartNodeForm
                  data={selectedNode.data}
                  onChange={(newData) => updateNodeData(selectedNode.id, newData)}
                />
              )}
              {selectedNode.type === 'taskNode' && (
                <TaskNodeForm
                  data={selectedNode.data}
                  onChange={(newData) => updateNodeData(selectedNode.id, newData)}
                />
              )}
              {selectedNode.type === 'approvalNode' && (
                <ApprovalNodeForm
                  data={selectedNode.data}
                  onChange={(newData) => updateNodeData(selectedNode.id, newData)}
                />
              )}
              {selectedNode.type === 'automatedNode' && (
                <AutomatedNodeForm
                  data={selectedNode.data}
                  onChange={(newData) => updateNodeData(selectedNode.id, newData)}
                  automations={automations}
                />
              )}
              {selectedNode.type === 'endNode' && (
                <EndNodeForm
                  data={selectedNode.data}
                  onChange={(newData) => updateNodeData(selectedNode.id, newData)}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative">
        <div className="absolute top-4 right-4 bg-white rounded-xl shadow-lg p-2 flex gap-1 z-10">
          <button
            onClick={handleZoomIn}
            className="p-2 hover:bg-gray-100 rounded-lg transition-all"
            title="Zoom In"
          >
            <ZoomIn size={20} />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-2 hover:bg-gray-100 rounded-lg transition-all"
            title="Zoom Out"
          >
            <ZoomOut size={20} />
          </button>
          <button
            onClick={handleFitView}
            className="p-2 hover:bg-gray-100 rounded-lg transition-all"
            title="Reset View"
          >
            <Maximize2 size={20} />
          </button>
          <div className="px-3 py-2 text-sm font-semibold text-gray-700 bg-gray-50 rounded-lg">
            {Math.round(zoom * 100)}%
          </div>
        </div>

        <div
          ref={canvasRef}
          className="w-full h-full overflow-hidden relative"
          onClick={() => setSelectedNode(null)}
          style={{
            backgroundImage: 'radial-gradient(circle, #cbd5e1 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        >
          <div
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              width: '100%',
              height: '100%',
              position: 'relative',
            }}
          >
            <svg
              className="absolute inset-0 pointer-events-none"
              style={{ width: '100%', height: '100%', overflow: 'visible' }}
            >
              <defs>
                <marker
                  id="arrowhead"
                  markerWidth="12"
                  markerHeight="12"
                  refX="10"
                  refY="4"
                  orient="auto"
                >
                  <polygon points="0 0, 12 4, 0 8" fill="#94a3b8" />
                </marker>
              </defs>
              {edges.map(edge => (
                <EdgeComponent key={edge.id} edge={edge} nodes={nodes} />
              ))}
              {tempConnection && <TempConnectionLine from={tempConnection.from} to={tempConnection.to} />}
            </svg>

            {nodes.map(node => (
              <NodeComponent
                key={node.id}
                node={node}
                isSelected={selectedNode?.id === node.id}
                onClick={handleNodeClick}
                onDragStart={handleNodeDragStart}
                onHandleMouseDown={handleHandleMouseDown}
                connectingFrom={connectingFrom}
              />
            ))}
          </div>
        </div>

        {nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <div className="text-6xl mb-4">🎯</div>
              <div className="text-2xl font-bold text-gray-400 mb-2">Start Building Your Workflow</div>
              <div className="text-sm text-gray-400">Add nodes from the sidebar and drag handles to connect them</div>
            </div>
          </div>
        )}
      </div>

      {/* Simulation Panel */}
      {showSimulation && (
        <div className="w-96 bg-white border-l shadow-2xl overflow-y-auto">
          <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-gradient-to-r from-indigo-600 to-purple-600 z-10">
            <h3 className="text-lg font-bold text-white">Workflow Simulation</h3>
            <button
              onClick={() => setShowSimulation(false)}
              className="text-white hover:text-gray-200 text-2xl leading-none transition-all"
            >
              ×
            </button>
          </div>

          <div className="p-4">
            {isSimulating ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-200 border-t-indigo-600 mb-4"></div>
                <div className="text-sm text-gray-600">Running simulation...</div>
              </div>
            ) : simulationResult ? (
              <div>
                {simulationResult.success ? (
                  <div>
                    <div className="bg-gradient-to-r from-green-50 to-green-100 border-2 border-green-300 rounded-xl p-4 mb-6 shadow-md">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">✅</span>
                        <div className="font-bold text-green-900 text-lg">Simulation Successful</div>
                      </div>
                      <div className="text-sm text-green-700">Executed {simulationResult.steps.length} steps successfully</div>
                    </div>
                    
                    <h4 className="font-bold mb-4 text-gray-700 uppercase text-xs tracking-wider">Execution Timeline:</h4>
                    <div className="space-y-3">
                      {simulationResult.steps.map((step, idx) => (
                        <div key={idx} className="border-2 rounded-xl p-4 bg-gradient-to-r from-gray-50 to-white shadow-sm hover:shadow-md transition-all">
                          <div className="flex items-start gap-3 mb-2">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 text-white text-sm font-bold flex items-center justify-center flex-shrink-0">
                              {idx + 1}
                            </div>
                            <div className="flex-1">
                              <div className="font-bold text-sm text-gray-900">{step.label}</div>
                              <div className="text-xs text-gray-600 mt-1">{step.details}</div>
                              <div className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                                <span>🕐</span>
                                {new Date(step.timestamp).toLocaleTimeString()}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-300 rounded-xl p-4 shadow-md">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">❌</span>
                      <div className="font-bold text-red-900 text-lg">Simulation Failed</div>
                    </div>
                    <div className="text-sm text-red-700">{simulationResult.error}</div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}