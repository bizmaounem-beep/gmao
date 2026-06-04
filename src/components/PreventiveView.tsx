import React, { useState } from 'react';
import { PreventivePlan, User } from '../types';
import { translations, Language } from '../utils/translations';
import { 
  Plus, Calendar, Sparkles, Server, Clock, ClipboardList, Play, 
  Trash2, ToggleLeft, ToggleRight, CheckSquare, X 
} from 'lucide-react';

interface PreventiveViewProps {
  preventivePlans: PreventivePlan[];
  user: User;
  lang: Language;
  onAddPlan: (plan: any) => Promise<void>;
  onUpdatePlan: (id: string, update: any) => Promise<void>;
  onDeletePlan: (id: string) => Promise<void>;
  equipment: any[];
}

export default function PreventiveView({
  preventivePlans,
  user,
  lang,
  onAddPlan,
  onUpdatePlan,
  onDeletePlan,
  equipment
}: PreventiveViewProps) {
  const t = translations[lang];

  // Forms and dialogs
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assetId, setAssetId] = useState('');
  const [intervalType, setIntervalType] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'HOURS'>('MONTHLY');
  const [intervalValue, setIntervalValue] = useState(1);
  const [checklistTemplateInput, setChecklistTemplateInput] = useState('');

  // Selected plan inspection
  const [selectedPlan, setSelectedPlan] = useState<PreventivePlan | null>(null);

  const canWrite = user.permissions.preventive === 'WRITE';

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !assetId || !intervalType || !intervalValue) return;

    const checklistTemplate = checklistTemplateInput
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);

    await onAddPlan({
      title,
      description,
      assetId,
      intervalType,
      intervalValue,
      checklistTemplate
    });

    setIsCreating(false);
    setTitle('');
    setDescription('');
    setAssetId('');
    setIntervalType('MONTHLY');
    setIntervalValue(1);
    setChecklistTemplateInput('');
  };

  const handleToggleActive = async (plan: PreventivePlan) => {
    const updatedStatus = !plan.active;
    await onUpdatePlan(plan.id, { active: updatedStatus });
    setSelectedPlan(prev => prev && prev.id === plan.id ? { ...prev, active: updatedStatus } : prev);
  };

  // Immediate simulation of PM trigger
  const handleImmediateTriggerSimulation = async (plan: PreventivePlan) => {
    try {
      // Prompt confirm
      if (!confirm(`Simulate immediate recurrence trigger for plan [${plan.code}]? This bypasses the cron scheduler and instantiates an active work order right away.`)) return;

      const triggerPayload: any = {
        title: `Simulated trigger: [${plan.code}] - ${plan.title}`,
        description: `Automated preventive task generated securely from planned routine inspection template: "${plan.description}"`,
        assetId: plan.assetId,
        type: "PREVENTIVE",
        priority: "MEDIUM",
        checklist: plan.checklistTemplate,
        estimatedDurationMin: 120
      };

      // Call API directly for creation
      const res = await fetch('/api/work-orders', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('cmms_token')}`
        },
        body: JSON.stringify(triggerPayload)
      });

      if (!res.ok) {
        throw new Error('Trigger fail');
      }

      // Update last triggered at date in plan
      const nowString = new Date().toISOString();
      let nextDueAt = null;
      let nextDueHour = null;

      if (plan.intervalType === 'HOURS') {
        const machine = equipment.find(e => e.id === plan.assetId);
        nextDueHour = (machine ? machine.hourMeter : 10000) + plan.intervalValue;
      } else {
        const d = new Date();
        if (plan.intervalType === 'DAILY') d.setDate(d.getDate() + plan.intervalValue);
        else if (plan.intervalType === 'WEEKLY') d.setDate(d.getDate() + 7 * plan.intervalValue);
        else if (plan.intervalType === 'MONTHLY') d.setMonth(d.getMonth() + plan.intervalValue);
        else if (plan.intervalType === 'QUARTERLY') d.setMonth(d.getMonth() + 3 * plan.intervalValue);
        else if (plan.intervalType === 'YEARLY') d.setFullYear(d.getFullYear() + plan.intervalValue);
        nextDueAt = d.toISOString();
      }

      await onUpdatePlan(plan.id, { 
        lastTriggeredAt: nowString,
        nextDueAt,
        nextDueHour
      });

      // Reload state locally
      setSelectedPlan(prev => prev && prev.id === plan.id ? { 
        ...prev, 
        lastTriggeredAt: nowString,
        nextDueAt,
        nextDueHour
      } : prev);

      alert(`Job order generated successfully and notification dispatched to maintenance queue!`);
    } catch (err) {
      alert("Error triggering preventive action on local server.");
    }
  };

  return (
    <div className="space-y-6" id="preventive-schedules-section">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-mono uppercase tracking-wider">{t.preventive}</h2>
          <p className="text-xs text-slate-400">Avoid plant disruptions using recurring calendar parameters or hours-meter metrics.</p>
        </div>

        {canWrite && (
          <button
            onClick={() => setIsCreating(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all font-semibold font-mono shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>CREATE PM PLAN</span>
          </button>
        )}
      </div>

      {/* TWO COLUMN GRID LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT COLUMN: SCHEDULE CARDS */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
            
            <div className="px-4 py-3 bg-slate-950/40 border-b border-slate-800/80 flex justify-between items-center">
              <span className="text-xs uppercase font-mono tracking-wider font-semibold text-slate-300">Preventive Program Directory</span>
              <span className="text-xs font-mono text-slate-500">{preventivePlans.length} active programs</span>
            </div>

            <div className="divide-y divide-slate-800/60 max-h-[550px] overflow-y-auto text-left">
              {preventivePlans.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">No planned maintenance plans configured.</div>
              ) : (
                preventivePlans.map(plan => (
                  <div
                    key={plan.id}
                    onClick={() => setSelectedPlan(plan)}
                    className={`p-4 transition-all hover:bg-slate-950/25 cursor-pointer flex justify-between items-center ${
                      selectedPlan?.id === plan.id ? 'bg-slate-950/40 border-l-4 border-blue-600' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 mt-0.5 text-slate-400">
                        {plan.intervalType === 'HOURS' ? <Clock className="w-4 h-4 text-orange-400" /> : <Calendar className="w-4 h-4 text-blue-400" />}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-mono">
                          <span className="text-blue-400 font-bold tracking-tight uppercase">{plan.code}</span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-950 text-[9px] font-semibold text-slate-400 border border-slate-850">
                            {plan.intervalValue}x {plan.intervalType}
                          </span>
                        </div>
                        <h4 className="text-xs font-semibold text-slate-205 mt-1 truncate max-w-72 sm:max-w-96">{plan.title}</h4>
                        <span className="text-[10px] text-slate-500 font-mono mt-0.5 block truncate">Target machine: <span className="text-slate-450">{plan.assetName}</span></span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {plan.active ? (
                        <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-950/40 border border-emerald-900/30 px-1.5 py-0.5 rounded uppercase">ACTIVE</span>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-mono font-bold bg-slate-950 border border-slate-850 px-1.5 py-0.5 rounded uppercase">PAUSED</span>
                      )}
                    </div>

                  </div>
                ))
              )}
            </div>

          </div>
        </div>

        {/* RIGHT COLUMN: INSPECTOR & LAUNCHER SIMULATOR */}
        <div>
          {selectedPlan ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 text-left shadow relative">
              
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">SCHEDULER CARD</span>
                  <h3 className="font-semibold text-white text-xs sm:text-sm mt-0.5">{selectedPlan.title}</h3>
                  <span className="text-xs font-mono text-blue-400 uppercase tracking-tight">{selectedPlan.code}</span>
                </div>
                
                <button
                  onClick={() => setSelectedPlan(null)}
                  className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Status toggling */}
              <div className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-850/50">
                <span className="text-xs font-mono text-slate-400">Plan Status Flag</span>
                <button
                  onClick={() => handleToggleActive(selectedPlan)}
                  className="flex items-center text-xs gap-1 cursor-pointer font-mono"
                >
                  {selectedPlan.active ? (
                    <>
                      <ToggleRight className="w-7 h-7 text-emerald-500" />
                      <span className="text-emerald-400 font-semibold uppercase text-[10px]">ENABLED</span>
                    </>
                  ) : (
                    <>
                      <ToggleLeft className="w-7 h-7 text-slate-600" />
                      <span className="text-slate-500 font-semibold uppercase text-[10px]">PAUSED</span>
                    </>
                  )}
                </button>
              </div>

              {/* SPECIFICATION CARD DETAILS */}
              <div className="bg-slate-950 p-3.5 border border-slate-850 rounded-xl space-y-2.5 font-mono text-xs text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-500">Target machine</span>
                  <span className="font-semibold text-white truncate max-w-44 text-right">{selectedPlan.assetName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Trigger Interval</span>
                  <span className="font-semibold text-blue-400">{selectedPlan.intervalValue}x {selectedPlan.intervalType}</span>
                </div>

                {selectedPlan.nextDueAt && (
                  <div className="flex justify-between border-t border-slate-850/50 pt-2.5">
                    <span className="text-slate-500">Next Calendar Due</span>
                    <span className="font-bold text-white">{new Date(selectedPlan.nextDueAt).toLocaleDateString()}</span>
                  </div>
                )}

                {selectedPlan.nextDueHour !== null && (
                  <div className="flex justify-between border-t border-slate-850/50 pt-2.5">
                    <span className="text-slate-500">Next Hour Threshold</span>
                    <span className="font-bold text-orange-400">{selectedPlan.nextDueHour} Hours</span>
                  </div>
                )}

                <div className="flex justify-between border-t border-slate-855/50 pt-2.5 text-[10px]">
                  <span className="text-slate-500">Last Trigger Date</span>
                  <span className="text-slate-450">{selectedPlan.lastTriggeredAt ? new Date(selectedPlan.lastTriggeredAt).toLocaleDateString() : 'Never triggered'}</span>
                </div>
              </div>

              {/* DESCRIPTION ROUTINE */}
              <div className="space-y-1">
                <span className="text-[10px] font-mono text-slate-500 uppercase">Loop Purpose</span>
                <p className="p-3 bg-slate-950/40 rounded-lg text-xs leading-relaxed text-slate-300">{selectedPlan.description || "No description provided."}</p>
              </div>

              {/* CHECKLIST TEMPLATE WRAP */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono text-slate-540 uppercase">Pre-Loaded Task Checklists ({selectedPlan.checklistTemplate.length})</span>
                <div className="space-y-1.5">
                  {selectedPlan.checklistTemplate.map((task, i) => (
                    <div key={i} className="flex items-start gap-2 p-2 bg-slate-950/40 rounded border border-slate-850/40 text-xs text-slate-300">
                      <span className="text-blue-500 font-bold select-none mt-0.5">{i+1}.</span>
                      <span>{task}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* SIMULATE IMMEDIATE GENERATION */}
              <div className="pt-2 border-t border-slate-855 flex flex-col gap-2">
                <button
                  onClick={() => handleImmediateTriggerSimulation(selectedPlan)}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono py-2.5 rounded-lg flex items-center justify-center gap-2 font-bold shadow uppercase"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Execute Plan Trigger Now</span>
                </button>

                {canWrite && (
                  <div className="flex justify-end pt-1">
                    <button
                      onClick={() => {
                        if (confirm(`Remove planned routine schedule [${selectedPlan.code}]?`)) {
                          onDeletePlan(selectedPlan.id);
                          setSelectedPlan(null);
                        }
                      }}
                      className="text-xs text-red-500 hover:text-red-400 font-mono flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Schedule</span>
                    </button>
                  </div>
                )}
              </div>

            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs flex flex-col items-center justify-center h-full min-h-[300px]">
              <ClipboardList className="w-10 h-10 text-slate-700 mb-3" />
              <span>Select program code from directory to inspect recurring frequencies, check checklist templates, or evaluate manual trigger dispatches.</span>
            </div>
          )}
        </div>

      </div>

      {/* CREATE PLAN POPUP DIALOG */}
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-6 text-left shadow-2xl relative">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono mb-4">Create Preventive Schedule</h3>
            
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
                    <option value="">Select Equipment Component...</option>
                    {equipment.map(e => (
                      <option key={e.id} value={e.id}>{e.code} - {e.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Frequencies Type *</label>
                  <select
                    required
                    className="w-full bg-slate-950 border border-slate-800 text-slate-350 rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={intervalType}
                    onChange={(e) => setIntervalType(e.target.value as any)}
                  >
                    <option value="DAILY">DAILY</option>
                    <option value="WEEKLY">WEEKLY</option>
                    <option value="MONTHLY">MONTHLY</option>
                    <option value="QUARTERLY">QUARTERLY</option>
                    <option value="YEARLY">YEARLY</option>
                    <option value="HOURS">HOURS-METER (Run-Time)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Program Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Core gearbox lubrication replacement"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Interval value *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 1"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none font-mono"
                    value={intervalValue}
                    onChange={(e) => setIntervalValue(Math.max(1, parseInt(e.target.value) || 1))}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Program loop descriptions</label>
                <textarea
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none h-16"
                  placeholder="Detail instructions on machine conditions, safety wear isolation, lubrication brands standard..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Checklist Tasks Template (One per line)</label>
                <textarea
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none h-24 font-mono"
                  placeholder="Shut off main steam valve&#10;Measure compressor output pressure&#10;Verify belt tension profile"
                  value={checklistTemplateInput}
                  onChange={(e) => setChecklistTemplateInput(e.target.value)}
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
                  Save Program
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
