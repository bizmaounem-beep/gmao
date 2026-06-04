import React, { useState } from 'react';
import { WorkOrder, User, SparePart, UsedPart, ChecklistItem } from '../types';
import { translations, Language } from '../utils/translations';
import { 
  Plus, Search, PenTool, ClipboardCheck, ArrowRightLeft, 
  HelpCircle, Trash, CheckSquare, Printer, Image, Hammer, 
  UserPlus, CalendarDays, ExternalLink, RefreshCw, X 
} from 'lucide-react';

interface WorkOrdersViewProps {
  workOrders: WorkOrder[];
  users: User[];
  spareParts: SparePart[];
  user: User;
  lang: Language;
  onAddWorkOrder: (wo: any) => Promise<void>;
  onUpdateWorkOrder: (id: string, update: any) => Promise<void>;
  equipment: any[];
}

export default function WorkOrdersView({
  workOrders,
  users,
  spareParts,
  user,
  lang,
  onAddWorkOrder,
  onUpdateWorkOrder,
  equipment
}: WorkOrdersViewProps) {
  const t = translations[lang];

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  // Selected Order details
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null);

  // Creation State
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assetId, setAssetId] = useState('');
  const [type, setType] = useState<'CORRECTIVE' | 'PREVENTIVE' | 'PREDICTIVE' | 'EMERGENCY'>('CORRECTIVE');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM');
  const [assignedTechnicianId, setAssignedTechnicianId] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState(120);
  const [checklistInput, setChecklistInput] = useState('');

  // Parts inclusion state
  const [selectedPartId, setSelectedPartId] = useState('');
  const [selectedPartQty, setSelectedPartQty] = useState(1);

  // Visual Image Base64 Upload helper
  const [imageB64, setImageB64] = useState<string>('');

  const technicians = users.filter(u => u.role === 'MAINTENANCE_TECHNICIAN');
  const isManager = user.role === 'ADMINISTRATOR' || user.role === 'MAINTENANCE_MANAGER';
  const isSupervisor = user.role === 'MAINTENANCE_SUPERVISOR';
  const isTech = user.role === 'MAINTENANCE_TECHNICIAN';

  // Filtered orders list
  const filteredOrders = workOrders.filter(w => {
    const matchesSearch = w.title.toLowerCase().includes(search.toLowerCase()) ||
                          w.code.toLowerCase().includes(search.toLowerCase()) || 
                          w.assetName.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === 'ALL' || w.type === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || w.status === statusFilter;
    const matchesPriority = priorityFilter === 'ALL' || w.priority === priorityFilter;

    // Technicians only see those assigned to them (or created by them) BY DEFAULT
    if (isTech) {
      return matchesSearch && matchesType && matchesStatus && matchesPriority && 
             (w.assignedTechnicianId === user.id || w.reporterId === user.id);
    }
    return matchesSearch && matchesType && matchesStatus && matchesPriority;
  });

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !assetId || !type || !priority) return;

    // Parse checklist tasks
    const checklist = checklistInput
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);

    await onAddWorkOrder({
      title,
      description,
      assetId,
      type,
      priority,
      assignedTechnicianId: assignedTechnicianId || null,
      estimatedDurationMin: estimatedDuration,
      checklist,
      imageB64
    });

    setIsCreating(false);
    setTitle('');
    setDescription('');
    setAssetId('');
    setType('CORRECTIVE');
    setPriority('MEDIUM');
    setAssignedTechnicianId('');
    setEstimatedDuration(120);
    setChecklistInput('');
    setImageB64('');
  };

  const promoteStatus = async (wo: WorkOrder, targetStatus: any) => {
    await onUpdateWorkOrder(wo.id, { status: targetStatus });
    setSelectedWO(prev => prev && prev.id === wo.id ? { ...prev, status: targetStatus } : prev);
  };

  const handleToggleChecklistIndex = async (wo: WorkOrder, itemId: string) => {
    const updatedChecklist = wo.checklist.map(item => 
      item.id === itemId ? { ...item, checked: !item.checked } : item
    );
    await onUpdateWorkOrder(wo.id, { checklist: updatedChecklist });
    setSelectedWO(prev => prev && prev.id === wo.id ? { ...prev, checklist: updatedChecklist } : prev);
  };

  const handleConsumePartSelection = async (wo: WorkOrder) => {
    if (!selectedPartId || selectedPartQty <= 0) return;
    const part = spareParts.find(p => p.id === selectedPartId);
    if (!part) return;

    if (part.quantity < selectedPartQty) {
      alert(`Insufficient part stock. Available: ${part.quantity}, requested: ${selectedPartQty}`);
      return;
    }

    const previousUsed = wo.usedParts || [];
    const itemIdx = previousUsed.findIndex(p => p.partId === selectedPartId);
    
    let nextUsedParts = [...previousUsed];
    if (itemIdx > -1) {
      nextUsedParts[itemIdx].quantity += selectedPartQty;
    } else {
      nextUsedParts.push({
        partId: part.id,
        partName: part.name,
        quantity: selectedPartQty,
        unitPrice: part.unitPrice
      });
    }

    await onUpdateWorkOrder(wo.id, { usedParts: nextUsedParts });
    setSelectedWO(prev => prev && prev.id === wo.id ? { ...prev, usedParts: nextUsedParts } : prev);
    
    setSelectedPartId('');
    setSelectedPartQty(1);
  };

  // Convert image file upload to small Base64 string for direct, non-cloud offline database persistence
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Image is larger than 2MB. Please upload a smaller compressed thumbnail image file.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImageB64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6" id="work-orders-board">
      
      {/* Title section */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-mono uppercase tracking-wider">{t.workOrders}</h2>
          <p className="text-xs text-slate-400">Assign technicians, track task lists, register consumed components, and print job reports.</p>
        </div>

        {!isTech && (
          <button
            onClick={() => setIsCreating(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all font-semibold font-mono shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>CREATE ORDER</span>
          </button>
        )}
      </div>

      {/* FILTRES WORK ORDERS */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-900 p-4 rounded-xl border border-slate-800">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            className="w-full bg-slate-950 text-slate-350 pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 placeholder-slate-600 font-sans"
            placeholder="Search code, title, machines..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div>
          <select
            className="w-full bg-slate-950 text-slate-300 py-2 px-3 text-xs rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 font-mono"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">All Types</option>
            <option value="CORRECTIVE">Corrective</option>
            <option value="PREVENTIVE">Preventive</option>
            <option value="PREDICTIVE">Predictive</option>
            <option value="EMERGENCY">Emergency</option>
          </select>
        </div>

        <div>
          <select
            className="w-full bg-slate-950 text-slate-300 py-2 px-3 text-xs rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 font-mono"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Status</option>
            <option value="CREATED">CREATED</option>
            <option value="ASSIGNED">ASSIGNED</option>
            <option value="IN_PROGRESS">IN PROGRESS</option>
            <option value="BLOCKED">BLOCKED</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="VALIDATED">VALIDATED</option>
          </select>
        </div>

        <div>
          <select
            className="w-full bg-slate-950 text-slate-300 py-2 px-3 text-xs rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 font-mono"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="ALL">All Priority</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>
        </div>
      </div>

      {/* TWO COLUMN INTERVENTIONS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: LIST */}
        <div className="lg:col-span-2 space-y-3">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
            
            <div className="px-4 py-3 bg-slate-950/40 border-b border-slate-800/80 flex items-center justify-between">
              <span className="text-xs uppercase font-mono tracking-wider font-semibold text-slate-300">Work Orders Deck</span>
              <span className="text-xs font-mono text-slate-500">{filteredOrders.length} order(s) listed</span>
            </div>

            <div className="divide-y divide-slate-800/60 max-h-[550px] overflow-y-auto">
              {filteredOrders.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs font-sans">No work declarations match filter parameters.</div>
              ) : (
                filteredOrders.map(wo => (
                  <div
                    key={wo.id}
                    onClick={() => setSelectedWO(wo)}
                    className={`p-4 transition-all hover:bg-slate-950/25 cursor-pointer text-left flex justify-between items-start gap-4 ${
                      selectedWO?.id === wo.id ? 'bg-slate-950/40 border-l-4 border-blue-600' : ''
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-mono text-blue-400 font-bold tracking-tight uppercase">{wo.code}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-mono tracking-wider font-bold ${
                          wo.priority === 'CRITICAL' ? 'bg-red-950 text-red-400 border border-red-900/40 animate-pulse' :
                          wo.priority === 'HIGH' ? 'bg-orange-950 text-orange-400' :
                          wo.priority === 'MEDIUM' ? 'bg-blue-950 text-blue-400' :
                          'bg-slate-950 text-slate-400'
                        }`}>
                          {wo.priority}
                        </span>
                        <span className="text-slate-500 text-[10px]">&bull; {wo.type}</span>
                      </div>
                      <h4 className="text-xs font-semibold text-slate-200 mt-1 truncate max-w-72 sm:max-w-96">{wo.title}</h4>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5 truncate">Asset: <span className="text-slate-400 font-sans font-medium">{wo.assetName}</span></p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0 text-right">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-wider font-mono ${
                        wo.status === 'VALIDATED' ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-900/30' :
                        wo.status === 'COMPLETED' ? 'bg-indigo-950/80 text-indigo-400 border border-indigo-900/30' :
                        wo.status === 'IN_PROGRESS' ? 'bg-blue-950 text-blue-400 border border-blue-900/30' :
                        'bg-slate-950 text-slate-500'
                      }`}>
                        {wo.status}
                      </span>
                      <span className="text-[9px] text-slate-500 font-mono">
                        {new Date(wo.reportedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    </div>

                  </div>
                ))
              )}
            </div>

          </div>
        </div>

        {/* RIGHT COLUMN: ACTION SHEET & MANUAL SPECS */}
        <div>
          {selectedWO ? (
            <div className={`bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 text-left shadow overflow-hidden relative theme-print-container`}>
              
              {/* PRINT SHIELD LOGO */}
              <div className="absolute top-2 right-2 text-[8px] font-mono text-slate-700 select-none hidden printing-tag">GMAO LOCAL FACTORY ARCHIVE</div>

              {/* CARD HEADER */}
              <div className="border-b border-slate-800 pb-3 flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-400 uppercase">{selectedWO.code}</span>
                    <span className="text-[10px] text-slate-500 font-mono font-medium lowercase">({selectedWO.type})</span>
                  </div>
                  <h3 className="font-semibold text-white text-xs sm:text-sm mt-0.5">{selectedWO.title}</h3>
                </div>
                
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => {
                      window.print();
                    }}
                    title={t.printWo}
                    className="p-1.5 hover:bg-slate-805 bg-slate-950 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setSelectedWO(null)}
                    className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* ASSET METRIC & DETAILS */}
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 space-y-2 text-[11px] font-mono leading-relaxed">
                <div className="flex justify-between">
                  <span className="text-slate-500 uppercase">Target Machine</span>
                  <span className="font-semibold text-white">{selectedWO.assetName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 uppercase">Reporter User</span>
                  <span className="text-slate-300 font-sans">{selectedWO.reporterName || "System Scheduler"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 uppercase">Allocated Tech</span>
                  <span className="text-indigo-400 font-semibold">{selectedWO.assignedTechnicianName || 'Waiting technician allocation...'}</span>
                </div>
                <div className="flex justify-between border-t border-slate-850/60 pt-2 text-[10px]">
                  <span className="text-slate-500">Reported on</span>
                  <span className="text-slate-400">{new Date(selectedWO.reportedAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'numeric', day: 'numeric' })}</span>
                </div>
              </div>

              {/* DESCRIPTION SECTION */}
              <div className="space-y-1">
                <span className="text-[10px] font-mono text-slate-505 uppercase">Problem description / Instructions</span>
                <p className="p-3 bg-slate-950/40 rounded-lg text-xs leading-relaxed text-slate-300">{selectedWO.description || "No description logged."}</p>
              </div>

              {/* DIAGNOSTIC REPAIR NOTES */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-slate-500 uppercase flex items-center gap-1">
                  <span>Repair Notes / Diagnostics</span>
                </span>
                
                {isTech && selectedWO.status !== 'VALIDATED' ? (
                  <textarea
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded p-2 text-xs text-white focus:outline-none"
                    placeholder="Enter visual observations, repair procedures, hydraulic measurements, diagnostic outputs..."
                    value={selectedWO.repairNotes || ''}
                    onChange={async (e) => {
                      const notes = e.target.value;
                      await onUpdateWorkOrder(selectedWO.id, { repairNotes: notes });
                      setSelectedWO(prev => prev && prev.id === selectedWO.id ? { ...prev, repairNotes: notes } : prev);
                    }}
                  />
                ) : (
                  <p className="p-3 bg-slate-950/40 rounded-lg text-xs leading-relaxed text-slate-300 min-h-12 italic">
                    {selectedWO.repairNotes || "No maintenance report logged yet."}
                  </p>
                )}
              </div>

              {/* CHECKLIST LIST OF ACTIONS TO COMPLETE */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Intervention checklist ({selectedWO.checklist.filter(c => c.checked).length}/{selectedWO.checklist.length})</span>
                
                {selectedWO.checklist.length === 0 ? (
                  <p className="text-[11px] text-slate-500 italic font-sans pl-1">No checklist tasks loaded. Routine inspection only.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedWO.checklist.map((item) => {
                      const disabledCheck = !['ASSIGNED', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED'].includes(selectedWO.status) || (isTech && selectedWO.assignedTechnicianId !== user.id);
                      return (
                        <label 
                          key={item.id} 
                          className={`flex items-start gap-2.5 p-2 bg-slate-950/40 rounded border border-slate-850/50 hover:bg-slate-950/80 transition-colors text-xs cursor-pointer select-none`}
                        >
                          <input
                            type="checkbox"
                            disabled={disabledCheck}
                            className="mt-0.5 rounded text-blue-600 bg-slate-950 focus:ring-0 cursor-pointer disabled:opacity-50"
                            checked={item.checked}
                            onChange={() => handleToggleChecklistIndex(selectedWO, item.id)}
                          />
                          <span className={`text-slate-300 ${item.checked ? 'line-through text-slate-500 opacity-80' : ''}`}>
                            {item.task}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* SPARE PARTS ASSIGNMENT / CONSUMPTION */}
              <div className="space-y-2 border-t border-slate-850/60 pt-4">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Parts consumed in intervention</span>
                
                {/* Consumed parts list */}
                {(!selectedWO.usedParts || selectedWO.usedParts.length === 0) ? (
                  <p className="text-[11px] text-slate-500 pl-1">No spare parts consumed.</p>
                ) : (
                  <div className="space-y-1 font-mono text-xs text-slate-300 pl-1">
                    {selectedWO.usedParts.map((u, i) => (
                      <div key={i} className="flex justify-between bg-slate-950 p-2 rounded text-[11px]">
                        <span>{u.partName}</span>
                        <span className="text-amber-400 font-semibold">{u.quantity} units (Total: {(u.quantity * u.unitPrice).toFixed(1)}€)</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Technicians are permitted to trigger stock depletion requests during active interventions */}
                {selectedWO.status === 'IN_PROGRESS' && (
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 space-y-2 mt-2">
                    <span className="text-[9px] font-mono text-slate-400 uppercase">Deduct components from store</span>
                    
                    <div className="flex gap-2.5">
                      <select
                        className="flex-1 bg-slate-900 text-slate-300 text-xs p-1.5 focus:outline-none focus:border-blue-500 rounded border border-slate-800"
                        value={selectedPartId}
                        onChange={(e) => setSelectedPartId(e.target.value)}
                      >
                        <option value="">Select Spare Component...</option>
                        {spareParts.map(part => (
                          <option key={part.id} value={part.id}>
                            {part.code} - {part.name} ({part.quantity} available)
                          </option>
                        ))}
                      </select>

                      <input
                        type="number"
                        min="1"
                        className="w-14 bg-slate-900 text-white rounded p-1.5 text-xs focus:outline-none border border-slate-800 text-center"
                        value={selectedPartQty}
                        onChange={(e) => setSelectedPartQty(Math.max(1, parseInt(e.target.value) || 1))}
                      />

                      <button
                        type="button"
                        onClick={() => handleConsumePartSelection(selectedWO)}
                        className="bg-amber-600 hover:bg-amber-500 text-slate-100 text-xs px-3 rounded font-bold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* TECHNICAL ATTACHMENT IMAGE VIEWER */}
              {selectedWO.imageB64 && (
                <div className="space-y-1.5 border-t border-slate-850/60 pt-4">
                  <span className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1">
                    <Image className="w-3.5 h-3.5 text-blue-400" />
                    <span>Attached Intervention Snapshot</span>
                  </span>
                  <div className="bg-slate-950 p-1.5 border border-slate-800 rounded-xl overflow-hidden shadow">
                    <img 
                      src={selectedWO.imageB64} 
                      alt="Intervention Thumbnail upload" 
                      className="w-full max-h-48 object-cover rounded-lg"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              )}

              {/* WORKFLOW PIPELINE CALL CONTROLS */}
              <div className="border-t border-slate-855 pt-4 space-y-2 flex flex-col gap-1.5">
                
                {/* Technician specific controls */}
                {isTech && selectedWO.assignedTechnicianId === user.id && (
                  <>
                    {selectedWO.status === 'ASSIGNED' && (
                      <button
                        onClick={() => promoteStatus(selectedWO, 'IN_PROGRESS')}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs py-2.5 rounded-lg font-bold shadow transition-all uppercase tracking-wider"
                      >
                        Start Intervention
                      </button>
                    )}

                    {selectedWO.status === 'IN_PROGRESS' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => promoteStatus(selectedWO, 'BLOCKED')}
                          className="bg-red-950 text-red-400 border border-red-800 hover:bg-red-900 text-xs font-mono py-2.5 rounded-lg font-bold"
                        >
                          Block Operation
                        </button>
                        <button
                          onClick={() => promoteStatus(selectedWO, 'COMPLETED')}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono py-2.5 rounded-lg font-bold shadow text-center uppercase"
                        >
                          Repair Finished
                        </button>
                      </div>
                    )}

                    {selectedWO.status === 'BLOCKED' && (
                      <button
                        onClick={() => promoteStatus(selectedWO, 'IN_PROGRESS')}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs py-2.5 rounded-lg font-bold"
                      >
                        Resume Repair
                      </button>
                    )}
                  </>
                )}

                {/* Manager / Supervisor assign and validations */}
                {(isManager || isSupervisor) && (
                  <div className="space-y-3 bg-slate-950 p-3 rounded-lg border border-slate-850">
                    
                    {/* Allocation list dropdown */}
                    {selectedWO.status === 'CREATED' && (
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono text-slate-500 uppercase">DIsPatch Technicians Shift</label>
                        <select
                          className="w-full bg-slate-900 text-slate-300 text-xs p-2 focus:outline-none focus:border-blue-500 rounded border border-slate-800 font-mono"
                          onChange={async (e) => {
                            if (e.target.value) {
                              await onUpdateWorkOrder(selectedWO.id, { assignedTechnicianId: e.target.value });
                              // Reload active
                              const assignedTech = technicians.find(t => t.id === e.target.value);
                              setSelectedWO(prev => prev ? { 
                                ...prev, 
                                assignedTechnicianId: e.target.value, 
                                assignedTechnicianName: assignedTech?.name || null,
                                status: 'ASSIGNED' 
                              } : prev);
                            }
                          }}
                        >
                          <option value="">Choose technician...</option>
                          {technicians.map(t => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* MANAGER VALIDATION STAGE */}
                    {selectedWO.status === 'COMPLETED' && isManager && (
                      <div className="space-y-2">
                        <div className="text-[10px] font-mono text-green-400 font-bold uppercase tracking-wide">Validation required</div>
                        <p className="text-[10px] text-slate-400">Review technician checklist and part depletions before archiving the operation.</p>
                        
                        <button
                          onClick={() => promoteStatus(selectedWO, 'VALIDATED')}
                          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs py-2.5 rounded-lg font-extrabold shadow uppercase"
                        >
                          Approve & Validate WO
                        </button>
                      </div>
                    )}

                    {/* If validated */}
                    {selectedWO.status === 'VALIDATED' && (
                      <div className="text-center text-xs font-semibold text-emerald-400 border border-emerald-900/50 p-2 rounded bg-emerald-950/20 font-mono flex items-center justify-center gap-1.5">
                        <ClipboardCheck className="w-4 h-4" />
                        <span>Closed & Validated</span>
                      </div>
                    )}

                  </div>
                )}

              </div>

            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs flex flex-col items-center justify-center h-full min-h-[300px]">
              <ClipboardCheck className="w-10 h-10 text-slate-700 mb-3" />
              <span>Select job code from list to audit progress checklists, allocate mechanical shifts, attach site pictures, and view parts histories.</span>
            </div>
          )}
        </div>

      </div>

      {/* CREATE WORK ORDER MODAL SHEET */}
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-6 text-left shadow-2xl">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono mb-4">Log Maintenance Job Card</h3>
            
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Target Asset *</label>
                  <select
                    required
                    className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={assetId}
                    onChange={(e) => setAssetId(e.target.value)}
                  >
                    <option value="">Select Equipment...</option>
                    {equipment.map(e => (
                      <option key={e.id} value={e.id}>{e.code} - {e.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Allocation Priority *</label>
                  <select
                    required
                    className="w-full bg-slate-950 border border-slate-800 text-slate-350 rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Job Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Compressor bearing overheat diagnostic"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Job Type *</label>
                  <select
                    required
                    className="w-full bg-slate-950 border border-slate-800 text-slate-350 rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                  >
                    <option value="CORRECTIVE">Corrective - Breakdown</option>
                    <option value="PREVENTIVE">Preventive - Scheduled</option>
                    <option value="PREDICTIVE">Predictive - Vibration/Thermal</option>
                    <option value="EMERGENCY">Emergency - Severe Stop</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Assign Technician Directly</label>
                  <select
                    className="w-full bg-slate-950 border border-slate-800 text-slate-350 rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={assignedTechnicianId}
                    onChange={(e) => setAssignedTechnicianId(e.target.value)}
                  >
                    <option value="">Awaiting shift selection...</option>
                    {technicians.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Estimated minutes</label>
                  <input
                    type="number"
                    min="10"
                    step="5"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none font-mono"
                    value={estimatedDuration}
                    onChange={(e) => setEstimatedDuration(parseInt(e.target.value) || 120)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1 flex items-center gap-1">
                    <Image className="w-3 h-3 text-blue-400" />
                    <span>Upload Maintenance Image (Direct base64)</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    className="w-full bg-slate-950 border border-slate-800 text-slate-400 rounded p-1 text-[11px] focus:outline-none font-sans"
                    onChange={handleImageFileChange}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Checklist Tasks (One task per line)</label>
                <textarea
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none h-20 font-mono"
                  placeholder="Isolate electricity line&#10;Check oil pressure sensor&#10;Fix pneumatic couplings"
                  value={checklistInput}
                  onChange={(e) => setChecklistInput(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="bg-slate-950 hover:bg-slate-850 px-4 py-2 rounded text-xs text-slate-300 border border-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 px-5 py-2 rounded text-xs text-white font-mono cursor-pointer"
                >
                  Confirm WO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
