import React, { useState } from 'react';
import { FailureRecord, User } from '../types';
import { translations, Language } from '../utils/translations';
import { 
  AlertTriangle, Search, Activity, Trash, Clipboard, Plus, Clock, 
  Settings, PenTool, Database, Layers, X, HelpCircle 
} from 'lucide-react';

interface FailuresViewProps {
  failures: FailureRecord[];
  user: User;
  lang: Language;
  onAddFailure: (fail: any) => Promise<void>;
  equipment: any[];
}

export default function FailuresView({
  failures,
  user,
  lang,
  onAddFailure,
  equipment
}: FailuresViewProps) {
  const t = translations[lang];

  // Search and filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Popup state
  const [isCreating, setIsCreating] = useState(false);
  const [assetId, setAssetId] = useState('');
  const [category, setCategory] = useState<'MECHANICAL' | 'ELECTRICAL' | 'PNEUMATIC' | 'HYDRAULIC' | 'SOFTWARE' | 'OPERATOR_ERROR' | 'UNKNOWN'>('MECHANICAL');
  const [rootCause, setRootCause] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [downtimeStart, setDowntimeStart] = useState(new Date().toISOString().slice(0, 16));
  const [downtimeEnd, setDowntimeEnd] = useState('');

  // Selected Inspect Failure
  const [selectedFailure, setSelectedFailure] = useState<FailureRecord | null>(null);

  // Filter list
  const filteredFailures = failures.filter(f => {
    const matchesSearch = f.assetName.toLowerCase().includes(search.toLowerCase()) || 
                          f.rootCause.toLowerCase().includes(search.toLowerCase()) ||
                          f.actionTaken.toLowerCase().includes(search.toLowerCase());
    const matchesCat = categoryFilter === 'ALL' || f.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetId || !category) return;

    await onAddFailure({
      assetId,
      category,
      rootCause,
      actionTaken,
      downtimeStart: new Date(downtimeStart).toISOString(),
      downtimeEnd: downtimeEnd ? new Date(downtimeEnd).toISOString() : null
    });

    setIsCreating(false);
    setAssetId('');
    setCategory('MECHANICAL');
    setRootCause('');
    setActionTaken('');
    setDowntimeStart(new Date().toISOString().slice(0, 16));
    setDowntimeEnd('');
  };

  return (
    <div className="space-y-6" id="failures-repository">
      
      {/* Title block */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-mono uppercase tracking-wider">{t.breakdowns}</h2>
          <p className="text-xs text-slate-400">Declare breakdown histories, document root cause investigations, and track industrial downtime logs.</p>
        </div>

        <button
          onClick={() => setIsCreating(true)}
          className="bg-rose-600 hover:bg-rose-500 text-white text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all font-semibold font-mono shadow-md cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>DECLARE BREAKDOWN</span>
        </button>
      </div>

      {/* FILTER PANEL */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-900 p-4 rounded-xl border border-slate-800">
        <div className="sm:col-span-2 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            className="w-full bg-slate-950 text-slate-350 pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 placeholder-slate-600"
            placeholder="Search cause analyses, action plans, machine names..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div>
          <select
            className="w-full bg-slate-950 text-slate-300 py-2 px-3 text-xs rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 font-mono"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            <option value="MECHANICAL">MECHANICAL</option>
            <option value="ELECTRICAL">ELECTRICAL</option>
            <option value="HYDRAULIC">HYDRAULIC</option>
            <option value="PNEUMATIC">PNEUMATIC</option>
            <option value="SOFTWARE">SOFTWARE</option>
            <option value="OPERATOR_ERROR">OPERATOR ERROR</option>
          </select>
        </div>
      </div>

      {/* DETAILED ROOT CAUSE GRID LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT COLUMN: HISTORY CARDS */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
            
            <div className="px-4 py-3 bg-slate-950/40 border-b border-slate-800/80 flex justify-between items-center">
              <span className="text-xs uppercase font-mono tracking-wider font-semibold text-slate-300">Failure Archive & RCA logs</span>
              <span className="text-xs font-mono text-slate-500">{failures.length} recorded events</span>
            </div>

            <div className="divide-y divide-slate-800/60 max-h-[550px] overflow-y-auto text-left font-sans">
              {filteredFailures.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">No failure declarations recorded.</div>
              ) : (
                filteredFailures.map(fail => (
                  <div
                    key={fail.id}
                    onClick={() => setSelectedFailure(fail)}
                    className={`p-4 transition-all hover:bg-slate-950/25 cursor-pointer flex justify-between items-center ${
                      selectedFailure?.id === fail.id ? 'bg-slate-950/40 border-l-4 border-red-600' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-red-950/40 border border-red-900 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertTriangle className="w-4 h-4 text-red-500" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-mono">
                          <span className="text-red-400 font-bold tracking-tight uppercase">{fail.category}</span>
                          <span className="text-slate-500 text-[10px]">&bull; {new Date(fail.reportedAt).toLocaleDateString()}</span>
                        </div>
                        <h4 className="text-xs font-semibold text-slate-200 mt-1 truncate max-w-72 sm:max-w-96">{fail.assetName}</h4>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5 block truncate">Root Cause: <span className="text-slate-400 font-sans italic">{fail.rootCause || 'Investigating...'}</span></p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0 text-right">
                      {fail.downtimeEnd ? (
                        <span className="text-[10px] text-indigo-400 font-mono font-bold bg-indigo-950/40 border border-indigo-900/30 px-1.5 py-0.5 rounded tracking-wide uppercase">
                          {Math.round(fail.totalDowntimeMin / 60) || 1} hrs down
                        </span>
                      ) : (
                        <span className="text-[10px] text-red-400 font-mono font-bold bg-red-950 border border-red-800 px-1.5 py-0.5 rounded tracking-wide uppercase animate-pulse">
                          ONGOING DOWN
                        </span>
                      )}
                    </div>

                  </div>
                ))
              )}
            </div>

          </div>
        </div>

        {/* RIGHT COLUMN: INSPECTOR SHEET */}
        <div>
          {selectedFailure ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 text-left shadow relative">
              
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">FAILURE REPORT FILE</span>
                  <h3 className="font-semibold text-white text-xs sm:text-sm mt-0.5">{selectedFailure.assetName}</h3>
                  <span className="text-xs font-mono text-red-400 uppercase tracking-tight">LOGID: {selectedFailure.id.slice(-5)}</span>
                </div>
                
                <button
                  onClick={() => setSelectedFailure(null)}
                  className="p-1 hover:bg-slate-800 rounded text-slate-600 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* TIMESTAMPS CARD */}
              <div className="bg-slate-950 p-3.5 border border-slate-850 rounded-xl space-y-2.5 font-mono text-xs text-slate-305">
                <div className="flex justify-between">
                  <span className="text-slate-500">Category Tag</span>
                  <span className="font-bold text-red-400">{selectedFailure.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Downtime Start</span>
                  <span className="font-semibold text-white">{new Date(selectedFailure.downtimeStart).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Downtime End</span>
                  <span className="font-semibold text-white">{selectedFailure.downtimeEnd ? new Date(selectedFailure.downtimeEnd).toLocaleString() : 'Active stop...'}</span>
                </div>
                <div className="flex justify-between border-t border-slate-850/50 pt-2.5">
                  <span className="text-slate-500">Total plant Downtime</span>
                  <span className="font-extrabold text-orange-400">{selectedFailure.totalDowntimeMin} minute(s) ({Math.round(selectedFailure.totalDowntimeMin / 60)} hrs)</span>
                </div>
                <div className="flex justify-between border-t border-slate-850/50 pt-2 text-[10px]">
                  <span className="text-slate-500">Operator Reported</span>
                  <span className="text-slate-400 font-sans">{selectedFailure.reporterName}</span>
                </div>
              </div>

              {/* ROOT CAUSE ANAlYSIS SECTION */}
              <div className="space-y-1">
                <span className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Root Cause Analysis (RCA)</span>
                <p className="p-3 bg-slate-950/40 rounded-lg text-xs leading-relaxed text-slate-300 italic">
                  {selectedFailure.rootCause || "Under technical investigation. Visual checklist audit scheduled."}
                </p>
              </div>

              {/* CORRECTIVE ACTIONS COMPLETED */}
              <div className="space-y-1">
                <span className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Corrective action taken</span>
                <p className="p-3 bg-slate-950/40 rounded-lg text-xs leading-relaxed text-slate-300">
                  {selectedFailure.actionTaken || "Awaiting repair implementation and verification."}
                </p>
              </div>

              {/* RESOLVED BY COMPLIANCE WORK ORDER LINK */}
              {selectedFailure.resolvedByWorkOrderId && (
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-850 text-xs flex justify-between items-center">
                  <span className="text-slate-500 font-mono text-[10px]">VERIFIED IN WORK ORDER</span>
                  <span className="text-blue-400 font-semibold font-mono tracking-wider">{selectedFailure.resolvedByWorkOrderId.slice(-8)}</span>
                </div>
              )}

            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs flex flex-col items-center justify-center h-full min-h-[300px]">
              <AlertTriangle className="w-10 h-10 text-slate-705 mb-3" />
              <span>Select reported event from left list to review detailed breakdowns, inspect corrective action plans, calculate aggregate loss duration, and study category breakdowns.</span>
            </div>
          )}
        </div>

      </div>

      {/* CREATE BREAKDOWN DIALOG POPUP */}
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-6 text-left shadow-2xl relative">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono mb-4">Declare Machine Breakdown</h3>
            
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Target Asset *</label>
                  <select
                    required
                    className="w-full bg-slate-950 border border-slate-800 text-slate-350 rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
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
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Failure Category *</label>
                  <select
                    required
                    className="w-full bg-slate-950 border border-slate-800 text-slate-350 rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                  >
                    <option value="MECHANICAL">MECHANICAL</option>
                    <option value="ELECTRICAL">ELECTRICAL</option>
                    <option value="HYDRAULIC">HYDRAULIC</option>
                    <option value="PNEUMATIC">PNEUMATIC</option>
                    <option value="SOFTWARE">SOFTWARE</option>
                    <option value="OPERATOR_ERROR">OPERATOR ERROR</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Downtime Start *</label>
                  <input
                    type="datetime-local"
                    required
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none font-mono"
                    value={downtimeStart}
                    onChange={(e) => setDowntimeStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Downtime End (Optional)</label>
                  <input
                    type="datetime-local"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none font-mono"
                    value={downtimeEnd}
                    onChange={(e) => setDowntimeEnd(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Root Cause Analysis (RCA)</label>
                <textarea
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none h-16 font-sans"
                  placeholder="Insert mechanical, heat, PLC code error or pneumatic diagnostic notes..."
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Action implemented</label>
                <textarea
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none h-16 font-sans"
                  placeholder="Specify immediate repair, blockages isolation, temporary bypassing action..."
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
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
                  className="bg-rose-600 hover:bg-rose-500 px-5 py-2 rounded text-xs text-white font-mono cursor-pointer"
                >
                  Declare Failure
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
