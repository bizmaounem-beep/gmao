import React, { useState } from 'react';
import { Equipment, User, MachineStatus, CriticalityLevel } from '../types';
import { translations, Language } from '../utils/translations';
import { 
  Plus, Search, QrCode, ClipboardList, PenTool, 
  Trash2, Layers, Cpu, Server, MapPin, Eye, X, AlertOctagon, Printer, Scan 
} from 'lucide-react';

interface AssetsViewProps {
  equipment: Equipment[];
  user: User;
  lang: Language;
  onAddAsset: (asset: any) => Promise<void>;
  onUpdateAsset: (id: string, update: any) => Promise<void>;
  onDeleteAsset: (id: string) => Promise<void>;
}

export default function AssetsView({
  equipment,
  user,
  lang,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset
}: AssetsViewProps) {
  const t = translations[lang];

  // State management
  const [search, setSearch] = useState('');
  const [lineFilter, setLineFilter] = useState('ALL');
  const [criticalityFilter, setCriticalityFilter] = useState('ALL');
  const [selectedAsset, setSelectedAsset] = useState<Equipment | null>(null);
  
  // Create Form State
  const [isCreating, setIsCreating] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [model, setModel] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [location, setLocation] = useState('');
  const [productionLine, setProductionLine] = useState('');
  const [criticality, setCriticality] = useState<CriticalityLevel>('MEDIUM');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState('');

  // QR modal
  const [qrAsset, setQrAsset] = useState<Equipment | null>(null);

  // QR Scan simulator state
  const [scanOpen, setScanOpen] = useState(false);
  const [simulateScanCode, setSimulateScanCode] = useState('');

  const canWrite = user.permissions.assets === 'WRITE';

  // Filtered Assets list
  const filteredAssets = equipment.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase()) || 
                          e.code.toLowerCase().includes(search.toLowerCase()) ||
                          e.serialNumber.toLowerCase().includes(search.toLowerCase());
    const matchesLine = lineFilter === 'ALL' || e.productionLine === lineFilter;
    const matchesPriority = criticalityFilter === 'ALL' || e.criticality === criticalityFilter;
    return matchesSearch && matchesLine && matchesPriority;
  });

  // Extract unique lines
  const productionLines = Array.from(new Set(equipment.map(e => e.productionLine)));

  // Submit asset creator
  const handleSubmitNewAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !name || !location || !productionLine) return;

    await onAddAsset({
      code,
      name,
      serialNumber,
      model,
      manufacturer,
      location,
      productionLine,
      criticality,
      description,
      parentId: parentId || null,
      commissioningDate: new Date().toISOString()
    });

    // Reset Form
    setIsCreating(false);
    setCode('');
    setName('');
    setSerialNumber('');
    setModel('');
    setManufacturer('');
    setLocation('');
    setProductionLine('');
    setCriticality('MEDIUM');
    setDescription('');
    setParentId('');
  };

  const handleSimulateScan = () => {
    const found = equipment.find(e => e.code.toUpperCase() === simulateScanCode.trim().toUpperCase());
    if (found) {
      setSelectedAsset(found);
      setScanOpen(false);
      setSimulateScanCode('');
    } else {
      alert(`Asset code "${simulateScanCode}" not found in current local factory registry.`);
    }
  };

  const triggerMachineStatus = async (asset: Equipment, status: MachineStatus) => {
    await onUpdateAsset(asset.id, { status });
    // Update active visual panel
    setSelectedAsset(prev => prev && prev.id === asset.id ? { ...prev, status } : prev);
  };

  return (
    <div className="space-y-6" id="assets-management-section">
      
      {/* Title & Top buttons */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-mono uppercase tracking-wider">{t.assets}</h2>
          <p className="text-xs text-slate-400">Manage plant structure, machine technical files, and QR identifiers.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setScanOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all font-semibold font-mono"
          >
            <Scan className="w-4 h-4" />
            <span>SCAN QR CODE</span>
          </button>

          {canWrite && (
            <button
              onClick={() => setIsCreating(true)}
              className="bg-blue-600 hover:bg-blue-500 text-white text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all font-semibold font-mono"
            >
              <Plus className="w-4 h-4" />
              <span>{t.add}</span>
            </button>
          )}
        </div>
      </div>

      {/* FILTER CONTROL BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-900 p-4 rounded-xl border border-slate-800">
        <div className="sm:col-span-2 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            className="w-full bg-slate-950 text-slate-350 pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 placeholder-slate-600"
            placeholder="Search code, name, serials..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div>
          <select
            className="w-full bg-slate-950 text-slate-300 py-2 px-3 text-xs rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 font-mono"
            value={lineFilter}
            onChange={(e) => setLineFilter(e.target.value)}
          >
            <option value="ALL">All lines</option>
            {productionLines.map(line => (
              <option key={line} value={line}>{line}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            className="w-full bg-slate-950 text-slate-300 py-2 px-3 text-xs rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 font-mono"
            value={criticalityFilter}
            onChange={(e) => setCriticalityFilter(e.target.value)}
          >
            <option value="ALL">All Criticality</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>
        </div>
      </div>

      {/* MAIN TWO PANEL LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT PANEL: GRID OF MACHINES */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
            
            <div className="px-4 py-3 bg-slate-950/40 border-b border-slate-800/80 flex items-center justify-between">
              <span className="text-xs uppercase font-mono tracking-wider font-semibold text-slate-300">Equipments Directory</span>
              <span className="text-xs font-mono text-slate-500">{filteredAssets.length} plant assets</span>
            </div>

            <div className="divide-y divide-slate-800/60 max-h-[580px] overflow-y-auto">
              {filteredAssets.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">No machines match filter attributes.</div>
              ) : (
                filteredAssets.map(asset => {
                  const hasParent = asset.parentId;
                  return (
                    <div 
                      key={asset.id}
                      onClick={() => setSelectedAsset(asset)}
                      className={`p-4 transition-all hover:bg-slate-950/20 cursor-pointer flex justify-between items-center ${
                        selectedAsset?.id === asset.id ? 'bg-slate-950/40 border-l-4 border-blue-600' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {hasParent ? (
                          <div className="w-8 h-8 rounded-lg bg-indigo-950/30 border border-indigo-900/50 flex items-center justify-center shrink-0 mt-0.5">
                            <Layers className="w-4 h-4 text-indigo-400" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-blue-950/30 border border-blue-900/50 flex items-center justify-center shrink-0 mt-0.5">
                            <Server className="w-4 h-4 text-blue-400" />
                          </div>
                        )}
                        <div className="text-left min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-xs font-mono text-blue-400 tracking-tight uppercase leading-none">{asset.code}</span>
                            <span className={`px-1.5 py-0.5 text-[8px] font-bold font-mono tracking-wide rounded ${
                              asset.criticality === 'CRITICAL' ? 'bg-red-950 text-red-400 border border-red-900/30' :
                              asset.criticality === 'HIGH' ? 'bg-orange-950 text-orange-400' :
                              asset.criticality === 'MEDIUM' ? 'bg-blue-950 text-blue-400' :
                              'bg-slate-950 text-slate-400'
                            }`}>
                              {asset.criticality}
                            </span>
                          </div>
                          <h4 className="text-xs font-semibold text-slate-200 mt-1 truncate max-w-72 sm:max-w-96">{asset.name}</h4>
                          <span className="text-[10px] text-slate-500 font-mono mt-0.5 block truncate">{asset.productionLine} &bull; {asset.location}</span>
                        </div>
                      </div>

                      {/* Status indicator pill & QR link */}
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-wider font-mono ${
                          asset.status === 'OPERATIONAL' ? 'bg-emerald-950 text-emerald-400 border border-emerald-900/30' :
                          asset.status === 'DEGRADED' ? 'bg-amber-950 text-amber-400 border border-amber-900/30' :
                          'bg-rose-950 text-rose-400 border border-rose-900/30'
                        }`}>
                          {asset.status}
                        </span>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setQrAsset(asset);
                          }}
                          className="p-1.5 bg-slate-950 ring-1 ring-slate-800 rounded hover:bg-slate-800 transition-all text-slate-400 hover:text-white"
                          title="Generate physical QR Label code"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>

        {/* RIGHT PANEL: SELECTED MACHINE DETAILED FILE-SHEETS */}
        <div>
          {selectedAsset ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5 text-left shadow">
              
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">TECHNICAL SHEET</div>
                  <h3 className="font-semibold text-white text-sm mt-0.5">{selectedAsset.name}</h3>
                  <span className="text-xs font-mono text-blue-400 uppercase tracking-tight">{selectedAsset.code}</span>
                </div>
                <button
                  onClick={() => setSelectedAsset(null)}
                  className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Status control buttons (Only for administrators/managers/supervisors) */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-slate-500 block uppercase">MACHINE OPERATIONAL STATUS</span>
                
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => triggerMachineStatus(selectedAsset, 'OPERATIONAL')}
                    className={`p-1.5 rounded-lg text-[10px] font-mono font-bold tracking-wider transition-all border ${
                      selectedAsset.status === 'OPERATIONAL'
                        ? 'bg-emerald-950 border-emerald-600 text-emerald-400 shadow'
                        : 'bg-slate-950 border-slate-800 text-slate-500 hover:bg-slate-850'
                    }`}
                  >
                    RUNNING
                  </button>
                  <button
                    onClick={() => triggerMachineStatus(selectedAsset, 'DEGRADED')}
                    className={`p-1.5 rounded-lg text-[10px] font-mono font-bold tracking-wider transition-all border ${
                      selectedAsset.status === 'DEGRADED'
                        ? 'bg-amber-950 border-amber-600 text-amber-400 shadow'
                        : 'bg-slate-950 border-slate-800 text-slate-500 hover:bg-slate-850'
                    }`}
                  >
                    DEGRADED
                  </button>
                  <button
                    onClick={() => triggerMachineStatus(selectedAsset, 'DOWN')}
                    className={`p-1.5 rounded-lg text-[10px] font-mono font-bold tracking-wider transition-all border ${
                      selectedAsset.status === 'DOWN'
                        ? 'bg-rose-950 border-rose-600 text-rose-400 shadow'
                        : 'bg-slate-950 border-slate-800 text-slate-500 hover:bg-slate-850'
                    }`}
                  >
                    STOPPED
                  </button>
                </div>
              </div>

              {/* SPEC SHEET DETAILS */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-3 font-mono text-xs text-slate-300">
                <div className="flex justify-between items-center border-b border-slate-850/50 pb-2">
                  <span className="text-slate-500 text-[10px] uppercase">Manufacturer</span>
                  <span className="font-semibold text-white">{selectedAsset.manufacturer}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-850/50 pb-2">
                  <span className="text-slate-500 text-[10px] uppercase">Model Spec</span>
                  <span className="font-semibold text-white truncate max-w-44 text-right">{selectedAsset.model}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-850/50 pb-2">
                  <span className="text-slate-500 text-[10px] uppercase">Serial Number</span>
                  <span className="font-semibold text-white">{selectedAsset.serialNumber}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-850/50 pb-2">
                  <span className="text-slate-500 text-[10px] uppercase">Hour Meter</span>
                  <span className="font-bold text-orange-400">{selectedAsset.hourMeter} Hours</span>
                </div>
                <div className="flex justify-between items-center pb-1">
                  <span className="text-slate-500 text-[10px] uppercase">Commissioned</span>
                  <span className="font-semibold text-slate-400">{new Date(selectedAsset.commissioningDate).toLocaleDateString()}</span>
                </div>
              </div>

              {/* MACHINE DESCRIPTION */}
              <div className="space-y-1">
                <span className="text-[10px] font-mono text-slate-500 uppercase">Process Description</span>
                <p className="text-xs text-slate-300 bg-slate-950/40 p-3 rounded-lg leading-relaxed">{selectedAsset.description || "No description provided."}</p>
              </div>

              {/* Actions row */}
              {user.role === 'ADMINISTRATOR' && (
                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => {
                      if (confirm(`Remove ${selectedAsset.name} from industrial file?`)) {
                        onDeleteAsset(selectedAsset.id);
                        setSelectedAsset(null);
                      }
                    }}
                    className="flex items-center gap-1 text-xs text-red-500 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Machine File</span>
                  </button>
                </div>
              )}

            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs flex flex-col items-center justify-center h-full min-h-[300px]">
              <ClipboardList className="w-10 h-10 text-slate-700 mb-3" />
              <span>Select an equipment from the directory and inspect its technical manual sheets, current hour metrics, and service records.</span>
            </div>
          )}
        </div>

      </div>

      {/* CREATE ASSET MODAL DIALOG */}
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-6 text-left shadow-2xl relative">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono mb-4">Add Equipment Asset</h3>
            
            <form onSubmit={handleSubmitNewAsset} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Asset Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. EXT-02"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Machine Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mixing Motor"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none focus:border-blue-500"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Serial Number</label>
                  <input
                    type="text"
                    placeholder="e.g. SN-882"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Model / Specs</label>
                  <input
                    type="text"
                    placeholder="e.g. Drive 90kW"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Line *</label>
                  <input
                    type="text"
                    required
                    placeholder="Line A - Extrusion"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={productionLine}
                    onChange={(e) => setProductionLine(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Local Room *</label>
                  <input
                    type="text"
                    required
                    placeholder="Shed A - Bin 3"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none focus:border-blue-500"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Criticality</label>
                  <select
                    className="w-full bg-slate-950 border border-slate-800 text-slate-350 rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={criticality}
                    onChange={(e) => setCriticality(e.target.value as CriticalityLevel)}
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Manufacturer</label>
                  <input
                    type="text"
                    placeholder="e.g. Siemens"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none focus:border-blue-500"
                    value={manufacturer}
                    onChange={(e) => setManufacturer(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Parent Component ID</label>
                  <select
                    className="w-full bg-slate-950 border border-slate-800 text-slate-350 rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                  >
                    <option value="">No Parent (Root Asset)</option>
                    {equipment.filter(e => !e.parentId).map(eq => (
                      <option key={eq.id} value={eq.id}>{eq.code} - {eq.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Technical details</label>
                <textarea
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none focus:border-blue-500 h-16"
                  placeholder="Insert notes on voltage ranges, hydraulic pressure rates, bearing diameters..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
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
                  Save Asset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR LABEL MODAL */}
      {qrAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white p-6 rounded-2xl text-center text-slate-900 shadow-2xl relative leading-relaxed font-sans border-4 border-slate-400">
            <button
              onClick={() => setQrAsset(null)}
              className="absolute top-4 right-4 p-1 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-xs uppercase tracking-widest font-mono text-slate-500 font-bold mb-1">FACILITY PROPERTY TAG</div>
            <h4 className="font-bold text-slate-900 text-sm leading-tight border-b-2 border-slate-200 pb-3 mb-4">{qrAsset.name}</h4>

            {/* Simulated high contrast SVG QR code */}
            <div className="mx-auto bg-white p-4 border-4 border-slate-950 rounded-xl w-48 h-48 flex flex-col justify-between relative shadow-inner mb-4">
              <div className="flex justify-between">
                <div className="w-10 h-10 border-4 border-slate-950"></div>
                <div className="w-10 h-10 border-4 border-slate-950"></div>
              </div>
              
              {/* Complex inner maze */}
              <div className="flex flex-col items-center gap-1.5 opacity-90 py-1">
                <div className="w-full h-1 bg-slate-950"></div>
                <div className="flex justify-between w-full h-2">
                  <div className="w-2 bg-slate-950"></div>
                  <div className="w-8 bg-slate-950"></div>
                  <div className="w-4 bg-slate-950"></div>
                </div>
                <div className="w-full h-2 bg-slate-950"></div>
                <div className="flex justify-between w-full h-2">
                  <div className="w-10 bg-slate-950"></div>
                  <div className="w-2 bg-slate-950"></div>
                </div>
                <div className="w-2/3 h-1.5 bg-slate-950"></div>
              </div>

              <div className="flex justify-between items-end">
                <div className="w-10 h-10 border-4 border-slate-950"></div>
                <div className="text-[10px] font-mono leading-none tracking-tight font-bold">{qrAsset.code}</div>
              </div>
            </div>

            <div className="text-xs font-mono font-bold bg-slate-100 py-2.5 rounded-lg border border-slate-200 text-slate-700 px-4">
              EQUIPMENT ID: <strong>{qrAsset.id}</strong>
              <div className="text-[10px] text-slate-400 mt-1 uppercase font-normal">Scan with factory smartphone to launch diagnostic checklists</div>
            </div>

            <div className="flex justify-center gap-2 mt-5">
              <button
                onClick={() => {
                  window.print();
                }}
                className="bg-slate-900 text-white hover:bg-slate-800 text-xs px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 font-mono font-bold cursor-pointer transition-colors w-full"
              >
                <Printer className="w-4 h-4" />
                <span>Print Asset Barcode Tag</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SCAN QR BAR SIMULATOR */}
      {scanOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-5 text-left shadow-2xl">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-800">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-300">Scan Machinery Sticker</h3>
              <button 
                onClick={() => setScanOpen(false)}
                className="text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mock camera viewport */}
            <div className="relative bg-slate-950 border border-slate-850 rounded-xl p-4 h-52 flex flex-col items-center justify-center border-dashed border-slate-700 mb-4 overflow-hidden">
              <div className="w-40 h-40 border-2 border-dashed border-indigo-500 flex items-center justify-center text-slate-600 relative rounded-xl bg-slate-900/40">
                <Scan className="w-8 h-8 text-indigo-500/50 animate-pulse" />
                <span className="absolute bottom-2 text-[9px] font-mono text-indigo-400 font-semibold">ALIGN TAG BARCODE IN FRAME</span>
              </div>
              <div className="absolute top-0 bottom-0 left-0 right-0 pointer-events-none bg-gradient-to-b from-transparent via-indigo-600/10 to-transparent animate-bounce"></div>
            </div>

            {/* Option 2: Select/Input ID for ease of review */}
            <div className="space-y-3">
              <label className="block text-[10px] font-mono uppercase text-slate-400">Input Machine Tag Code (e.g. EXT-01, CMP-01, PKG-03)</label>
              
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. CMP-01"
                  className="flex-1 bg-slate-950 border border-slate-800 text-white rounded p-2.5 text-xs focus:outline-none focus:border-blue-500 font-mono text-center uppercase tracking-wider"
                  value={simulateScanCode}
                  onChange={(e) => setSimulateScanCode(e.target.value)}
                />

                <button
                  onClick={handleSimulateScan}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs px-4 rounded font-bold cursor-pointer"
                >
                  Confirm Scan
                </button>
              </div>

              <div className="text-[10px] text-slate-500 font-mono uppercase text-center mt-2 bg-slate-950 p-2 rounded border border-slate-850/60 leading-normal">
                Click QR icon in asset row first to view readable codes
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
