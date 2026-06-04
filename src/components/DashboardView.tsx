import React from 'react';
import { translations, Language } from '../utils/translations';
import { 
  Wrench, ShieldCheck, Activity, AlertTriangle, 
  Clock, PackageMinus, Hammer, Workflow
} from 'lucide-react';

interface DashboardViewProps {
  stats: any;
  equipment: any[];
  workOrders: any[];
  spareParts: any[];
  lang: Language;
  onNavigateToTab: (tab: string) => void;
  users: any[];
}

export default function DashboardView({
  stats,
  equipment,
  workOrders,
  spareParts,
  lang,
  onNavigateToTab,
  users
}: DashboardViewProps) {
  const t = translations[lang];

  // Derive extra details
  const activeAlerts = workOrders.filter(w => w.status === 'IN_PROGRESS' || w.status === 'BLOCKED');
  const delayedAlerts = workOrders.filter(w => {
    if (w.status === 'VALIDATED') return false;
    const reported = new Date(w.reportedAt).getTime();
    const durationLimit = 24 * 60 * 60 * 1000; // 24 hours
    return (Date.now() - reported) > durationLimit;
  });

  const criticalDownMachines = equipment.filter(e => e.status === 'DOWN');
  const criticalDownNames = criticalDownMachines.map(m => m.name).join(', ');

  const lowStockParts = spareParts.filter(s => s.quantity <= s.minStock);

  // Failure categories counts
  const catDistribution = stats.failuresCategoryCount || { MECHANICAL: 0, ELECTRICAL: 0, HYDRAULIC: 0, PNEUMATIC: 0, SOFTWARE: 0 };
  const totalFails = (Object.values(catDistribution).reduce((a: number, b: any) => a + (b || 0), 0) as number) || 1;

  return (
    <div className="space-y-6" id="dashboard-container">
      
      {/* Title & Urgent Alarms Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white font-mono">
            {t.dashboard}
          </h2>
          <p className="text-xs text-slate-400">
            Real-time computed factory health matrix and machine availability.
          </p>
        </div>

        {criticalDownMachines.length > 0 && (
          <div className="flex items-center gap-3 px-4 py-3 bg-red-950/80 border border-red-800 text-red-200 text-sm rounded-xl animate-pulse w-full sm:w-auto">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            <div className="text-xs">
              <strong className="font-semibold text-white">SYSTEM WARNING:</strong> {criticalDownMachines.length} critical machine(s) offline: {criticalDownNames}
            </div>
          </div>
        )}
      </div>

      {/* 4 CORE KPI KPI-CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="kpi-grid">
        
        {/* Availability Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative overflow-hidden shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="text-xs uppercase tracking-wider font-mono text-slate-400">{t.availability}</div>
            <div className="rounded-lg bg-emerald-950/50 p-2 border border-emerald-800">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <div className="text-3xl font-mono font-bold text-white tracking-tight">{stats.fleetAvailabilityPercent}%</div>
            <span className="text-xs text-emerald-400 font-mono font-medium">Target: &gt;92%</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-2">Hydraulics & pneumatic plants operation availability</p>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-600" style={{ width: `${stats.fleetAvailabilityPercent}%` }}></div>
        </div>

        {/* Compliance Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative overflow-hidden shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="text-xs uppercase tracking-wider font-mono text-slate-400">{t.compliance}</div>
            <div className="rounded-lg bg-blue-950/50 p-2 border border-blue-800">
              <Activity className="w-5 h-5 text-blue-400" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <div className="text-3xl font-mono font-bold text-white tracking-tight">{stats.pmComplianceRatePercent}%</div>
            <span className="text-xs text-blue-400 font-mono font-medium">Target: &gt;85%</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-2">Triggered quarterly and monthly preventive compliance</p>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600" style={{ width: `${stats.pmComplianceRatePercent}%` }}></div>
        </div>

        {/* MTTR Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative overflow-hidden shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="text-xs uppercase tracking-wider font-mono text-slate-400">{t.avgMttr}</div>
            <div className="rounded-lg bg-orange-950/50 p-2 border border-orange-800">
              <Clock className="w-5 h-5 text-orange-400" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <div className="text-3xl font-mono font-bold text-white tracking-tight">{stats.mttrMin}m</div>
            <span className="text-xs text-orange-400 font-mono font-medium">Target: &lt;120m</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-2">Mean Repair duration including technicians isolation time</p>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-orange-600" style={{ width: `${Math.min(100, (stats.mttrMin / 120) * 100)}%` }}></div>
        </div>

        {/* MTBF Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative overflow-hidden shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="text-xs uppercase tracking-wider font-mono text-slate-400">{t.avgMtbf}</div>
            <div className="rounded-lg bg-indigo-950/50 p-2 border border-indigo-800">
              <Wrench className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <div className="text-3xl font-mono font-bold text-white tracking-tight">{stats.mtbfHours}h</div>
            <span className="text-xs text-indigo-400 font-mono font-medium">Target: &gt;500h</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-2">Mean Time Between catastrophic failures events</p>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-600" style={{ width: `${Math.min(100, (stats.mtbfHours / 1000) * 100)}%` }}></div>
        </div>

      </div>

      {/* REAL-TIME OPERATIONS GRID OVERVIEWS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Column 1 & 2: Active jobs and critical indicators */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Active Work Orders table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <Workflow className="w-5 h-5 text-blue-400" />
                <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">Active Interventions</h3>
              </div>
              <button 
                onClick={() => onNavigateToTab('workOrders')}
                className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
              >
                View all orders &rarr;
              </button>
            </div>

            {activeAlerts.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">No active operations currently running. Plant is stable.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 pb-2">
                      <th className="py-2.5 px-3 font-mono">CODE</th>
                      <th className="py-2.5 px-3">TITLE</th>
                      <th className="py-2.5 px-3 font-mono">EQUIPMENT</th>
                      <th className="py-2.5 px-3">TECHNICIAN</th>
                      <th className="py-2.5 px-3 text-right">STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/65 font-mono text-slate-300">
                    {activeAlerts.slice(0, 5).map((wo) => (
                      <tr key={wo.id} className="hover:bg-slate-950/40 transition-colors">
                        <td className="py-3 px-3 text-blue-400 font-semibold">{wo.code}</td>
                        <td className="py-3 px-3 truncate max-w-44 font-sans text-slate-200">{wo.title}</td>
                        <td className="py-3 px-3 text-slate-400 truncate max-w-28">{wo.assetName}</td>
                        <td className="py-3 px-3 text-slate-400">{wo.assignedTechnicianName || 'UNASSIGNED'}</td>
                        <td className="py-3 px-3 text-right">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider ${
                            wo.status === 'IN_PROGRESS' ? 'bg-blue-950 text-blue-300 border border-blue-800/30' :
                            wo.status === 'BLOCKED' ? 'bg-red-950 text-red-300 border border-red-800/30' :
                            'bg-slate-950 text-slate-400'
                          }`}>
                            {wo.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* TECHNICIAN WORKLOAD SHIFT DISTRIBUTION */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono flex items-center gap-2 mb-5">
              <Hammer className="w-5 h-5 text-indigo-400" />
              <span>Technician Workload Matrix (Active WOrders)</span>
            </h3>

            {Object.keys(stats.technicianWorkload || {}).length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">All technicians available for assignment.</p>
            ) : (
              <div className="space-y-4">
                {Object.entries(stats.technicianWorkload || {}).map(([tech, count]: [string, any]) => {
                  const maxOrders = 5;
                  const percent = Math.min(100, Math.round((count / maxOrders) * 100));
                  return (
                    <div key={tech} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-mono text-slate-300">
                        <span>{tech}</span>
                        <span>{count} current order(s)</span>
                      </div>
                      <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${
                            count >= 3 ? 'bg-orange-500' : 'bg-indigo-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Column 3: Warehouse alert & failure categorizations */}
        <div className="space-y-6">
          
          {/* Warehouse Low Stock Alerts indicator panel */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <PackageMinus className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">Stock Alerts</h3>
              </div>
              {lowStockParts.length > 0 && (
                <span className="bg-amber-950/75 text-amber-300 border border-amber-800 text-[10px] px-1.5 py-0.5 rounded-full font-mono">
                  {lowStockParts.length} WARNINGS
                </span>
              )}
            </div>

            {lowStockParts.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">Spare parts inventory is comfortable. No shortages.</p>
            ) : (
              <div className="space-y-2.5">
                {lowStockParts.slice(0, 5).map(part => (
                  <div key={part.id} className="p-2.5 bg-slate-950/70 border border-slate-850/80 rounded-xl text-xs font-mono">
                    <div className="flex justify-between font-semibold text-slate-200">
                      <span>{part.name}</span>
                      <span className="text-red-400">{part.quantity} Left</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                      <span>Code: {part.code}</span>
                      <span>Min Safe: {part.minStock}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* FAILURE PIE CHART SIMULATOR (SVG SCALE) */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono mb-4">
              Failure Root Causes
            </h3>

            <div className="flex flex-col items-center">
              {/* Simple beautiful bar chart */}
              <div className="w-full space-y-3.5 mt-2">
                {Object.entries(catDistribution).map(([cat, val]: [string, any]) => {
                  const percent = Math.round((val / totalFails) * 100);
                  const getCatColor = (c: string) => {
                    switch (c) {
                      case 'ELECTRICAL': return 'bg-yellow-500';
                      case 'MECHANICAL': return 'bg-blue-500';
                      case 'HYDRAULIC': return 'bg-purple-500';
                      case 'PNEUMATIC': return 'bg-teal-500';
                      case 'SOFTWARE': return 'bg-rose-500';
                      default: return 'bg-slate-500';
                    }
                  };
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between text-[11px] font-mono text-slate-400 uppercase">
                        <span>{cat}</span>
                        <span>{val} failures ({percent}%)</span>
                      </div>
                      <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${getCatColor(cat)}`}
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
