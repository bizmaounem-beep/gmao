import React, { useState } from 'react';
import { SparePart, StockMovement, User } from '../types';
import { translations, Language } from '../utils/translations';
import { 
  Package, Search, Plus, ArrowUpRight, ArrowDownLeft, 
  Settings, UserPlus, Info, CheckCircle2, Warehouse, FileText, X 
} from 'lucide-react';

interface InventoryViewProps {
  spareParts: SparePart[];
  stockMovements: StockMovement[];
  user: User;
  lang: Language;
  onAddPart: (part: any) => Promise<void>;
  onPostMovement: (partId: string, type: 'IN' | 'OUT' | 'ADJUSTMENT', quantity: number, reason: string) => Promise<void>;
}

export default function InventoryView({
  spareParts,
  stockMovements,
  user,
  lang,
  onAddPart,
  onPostMovement
}: InventoryViewProps) {
  const t = translations[lang];

  // Filters
  const [search, setSearch] = useState('');
  const [stockStateFilter, setStockStateFilter] = useState('ALL');

  // Selected Part
  const [selectedPart, setSelectedPart] = useState<SparePart | null>(null);

  // Popups state
  const [isCreatingPart, setIsCreatingPart] = useState(false);
  const [isCreatingMovement, setIsCreatingMovement] = useState(false);

  // New Part properties
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [minStock, setMinStock] = useState(5);
  const [maxStock, setMaxStock] = useState(50);
  const [locatorCode, setLocatorCode] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [supplierContact, setSupplierContact] = useState('');
  const [unitPrice, setUnitPrice] = useState(10);

  // New Movement properties
  const [moveType, setMoveType] = useState<'IN' | 'OUT' | 'ADJUSTMENT'>('IN');
  const [moveQty, setMoveQty] = useState(1);
  const [moveReason, setMoveReason] = useState('');

  const canWrite = user.permissions.inventory === 'WRITE';

  // Apply search & alert filters
  const filteredParts = spareParts.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
                          p.code.toLowerCase().includes(search.toLowerCase()) ||
                          p.locatorCode.toLowerCase().includes(search.toLowerCase());
    
    if (stockStateFilter === 'LOW') {
      return matchesSearch && p.quantity <= p.minStock;
    }
    return matchesSearch;
  });

  const handleCreatePartSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !name || quantity === undefined) return;

    await onAddPart({
      code,
      name,
      quantity,
      minStock,
      maxStock,
      locatorCode,
      supplierName,
      supplierContact,
      unitPrice,
      currency: 'EUR'
    });

    setIsCreatingPart(false);
    setCode('');
    setName('');
    setQuantity(1);
    setMinStock(5);
    setMaxStock(50);
    setLocatorCode('');
    setSupplierName('');
    setSupplierContact('');
    setUnitPrice(10);
  };

  const handleCreateMovementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPart || moveQty <= 0) return;

    if (moveType === 'OUT' && selectedPart.quantity < moveQty) {
      alert(`Insufficient stock of ${selectedPart.name}. Available: ${selectedPart.quantity}, Requested: ${moveQty}`);
      return;
    }

    await onPostMovement(selectedPart.id, moveType, moveQty, moveReason);
    
    // Close & Refresh selection
    setIsCreatingMovement(false);
    setMoveQty(1);
    setMoveReason('');

    // Dynamically adjust selector view properties to reflect server updates
    setSelectedPart(prev => {
      if (!prev) return null;
      let q = prev.quantity;
      if (moveType === 'OUT') q -= moveQty;
      else q += moveQty;
      return { ...prev, quantity: q };
    });
  };

  return (
    <div className="space-y-6" id="warehouse-management-section">
      
      {/* Title & Actions toolbar */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-mono uppercase tracking-wider">{t.inventory}</h2>
          <p className="text-xs text-slate-400">Track spare components thresholds, manage supplier references, and audit stock actions.</p>
        </div>

        {canWrite && (
          <button
            onClick={() => setIsCreatingPart(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all font-semibold font-mono shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>WAREHOUSE NEW PART</span>
          </button>
        )}
      </div>

      {/* FILTER CONTROLS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-900 p-4 rounded-xl border border-slate-800">
        <div className="sm:col-span-2 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            className="w-full bg-slate-950 text-slate-355 pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 placeholder-slate-600 font-sans"
            placeholder="Search code, part model, locators..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div>
          <select
            className="w-full bg-slate-950 text-slate-300 py-2 px-3 text-xs rounded-lg border border-slate-800 focus:outline-none focus:border-blue-500 font-mono"
            value={stockStateFilter}
            onChange={(e) => setStockStateFilter(e.target.value)}
          >
            <option value="ALL">All Levels</option>
            <option value="LOW">LOW STOCK WARNINGS</option>
          </select>
        </div>
      </div>

      {/* CORE SPLIT LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT COLUMN: PARTS DICTIONARY TABLE */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
            
            <div className="px-4 py-3 bg-slate-950/40 border-b border-slate-800/80 flex justify-between items-center">
              <span className="text-xs uppercase font-mono tracking-wider font-semibold text-slate-300">Warehouse Stocks</span>
              <span className="text-xs font-mono text-slate-500">{spareParts.length} cataloged products</span>
            </div>

            <div className="divide-y divide-slate-800/60 max-h-[500px] overflow-y-auto text-left">
              {filteredParts.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs font-sans">No spare components match filters.</div>
              ) : (
                filteredParts.map(part => {
                  const isLow = part.quantity <= part.minStock;
                  return (
                    <div
                      key={part.id}
                      onClick={() => setSelectedPart(part)}
                      className={`p-4 transition-all hover:bg-slate-950/25 cursor-pointer flex justify-between items-center ${
                        selectedPart?.id === part.id ? 'bg-slate-950/40 border-l-4 border-blue-600' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 font-sans">
                        <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 mt-0.5 text-slate-400">
                          <Package className="w-4 h-4" />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-blue-400 font-bold tracking-tight uppercase leading-none">{part.code}</span>
                            <span className="font-mono text-[9px] text-slate-500 font-medium">Bin: {part.locatorCode || 'Unset'}</span>
                          </div>
                          <h4 className="text-xs font-semibold text-slate-200 mt-1 truncate max-w-72 sm:max-w-96">{part.name}</h4>
                          <span className="text-[10px] text-slate-500 font-sans tracking-wide mt-0.5 block truncate">Supplier: {part.supplierName}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className={`text-sm font-mono font-bold ${isLow ? 'text-red-400 animate-pulse' : 'text-slate-205'}`}>
                          {part.quantity}
                        </div>
                        <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wide">AVAILABLE</span>
                      </div>

                    </div>
                  );
                })
              )}
            </div>

          </div>

          {/* STOCK MOVEMENTS REPLAY REGISTRY */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono flex items-center gap-2 mb-4">
              <Warehouse className="w-5 h-5 text-indigo-400" />
              <span>Historic Stock Movements (Audits)</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 pb-2 uppercase text-[9px]">
                    <th className="py-2 px-2">DATE</th>
                    <th className="py-2 px-2">PART</th>
                    <th className="py-2 px-2">ACTION</th>
                    <th className="py-2 px-2 text-center">QTY</th>
                    <th className="py-2 px-2">OPERATOR</th>
                    <th className="py-2 px-2 truncate">JUSTIFICATION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 text-slate-350">
                  {stockMovements.slice(0, 10).map((move) => (
                    <tr key={move.id} className="hover:bg-slate-950/20 transition-colors">
                      <td className="py-2 px-2 text-slate-500">
                        {new Date(move.timestamp).toLocaleDateString([], { month: 'numeric', day: 'numeric' })}
                      </td>
                      <td className="py-2 px-2 text-slate-200 uppercase font-semibold">{move.partId.replace('SP-', '')}</td>
                      <td className="py-2 px-2">
                        {move.type === 'IN' ? (
                          <span className="text-emerald-500 font-bold bg-emerald-950/20 border border-emerald-900/30 px-1 rounded">IN</span>
                        ) : (
                          <span className="text-amber-500 font-bold bg-amber-950/20 border border-amber-900/30 px-1 rounded">OUT</span>
                        )}
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-white">{move.quantity}</td>
                      <td className="py-2 px-2 text-slate-400 truncate max-w-24 font-sans">{move.performedBy}</td>
                      <td className="py-2 px-2 text-slate-500 truncate max-w-32" title={move.reason}>{move.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: INSPECTOR & IN/OUT CONTROLLER */}
        <div>
          {selectedPart ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 text-left shadow relative">
              
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">PART SPECIFIERS</span>
                  <h3 className="font-semibold text-white text-sm mt-0.5">{selectedPart.name}</h3>
                  <span className="text-xs font-mono text-blue-400 uppercase tracking-tight">{selectedPart.code}</span>
                </div>
                
                <button
                  onClick={() => setSelectedPart(null)}
                  className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* SPECIFICATION CARD DETAILS */}
              <div className="bg-slate-950 p-3.5 border border-slate-850 rounded-xl space-y-2.5 font-mono text-xs text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-505">Bin code location</span>
                  <span className="font-bold text-white uppercase">{selectedPart.locatorCode || 'UNSET'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Qty</span>
                  <span className={`font-bold ${selectedPart.quantity <= selectedPart.minStock ? 'text-red-400' : 'text-emerald-400'}`}>
                    {selectedPart.quantity} units
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Min Threshold</span>
                  <span className="font-semibold text-white">{selectedPart.minStock} units</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Unit Cost reference</span>
                  <span className="font-semibold text-indigo-400">{selectedPart.unitPrice} €</span>
                </div>
                <div className="flex justify-between border-t border-slate-850/50 pt-2.5 text-[10px]">
                  <span className="text-slate-505">Primary Supplier</span>
                  <span className="font-bold text-white truncate max-w-40 font-sans">{selectedPart.supplierName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-505">Supplier contact</span>
                  <span className="text-slate-400 truncate max-w-40 leading-none">{selectedPart.supplierContact}</span>
                </div>
              </div>

              {/* STOCK MOVEMENT COMPONENT INTERACTION */}
              {canWrite && (
                <div className="pt-2 border-t border-slate-855/65 space-y-3">
                  <span className="text-[10px] font-mono text-slate-500 uppercase block font-semibold">Log movement of this part</span>
                  
                  <button
                    onClick={() => setIsCreatingMovement(true)}
                    className="w-full bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-200 text-xs font-mono py-2.5 rounded-lg flex items-center justify-center gap-2 font-bold transition-all uppercase"
                  >
                    <ArrowUpRight className="w-4 h-4 text-emerald-500" />
                    <span>Post movement in/out</span>
                  </button>
                </div>
              )}

            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs flex flex-col items-center justify-center h-full min-h-[300px]">
              <Package className="w-10 h-10 text-slate-705 mb-3" />
              <span>Select catalog item from stock registry list to review localized warehouse bin codes, audit purchase costs, or trigger raw stock increment/depletion movements.</span>
            </div>
          )}
        </div>

      </div>

      {/* CREATE NEW COMPONENT DIALOG POPUP */}
      {isCreatingPart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 text-left shadow-2xl relative">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono mb-4">Register Spare Component</h3>
            
            <form onSubmit={handleCreatePartSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Catalog ID code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BEAR-2204"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono text-center uppercase tracking-widest"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">locator Bin code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. A-12-4"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none focus:border-blue-500 font-mono text-center uppercase"
                    value={locatorCode}
                    onChange={(e) => setLocatorCode(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Component Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. High-temp ball bearing SKF"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Qty Warehoused *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    placeholder="10"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none font-mono"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(0, parseInt(e.target.value) || 0))}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Min Threshold *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="5"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none font-mono"
                    value={minStock}
                    onChange={(e) => setMinStock(Math.max(1, parseInt(e.target.value) || 5))}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Max Threshold *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none font-mono"
                    value={maxStock}
                    onChange={(e) => setMaxStock(Math.max(1, parseInt(e.target.value) || 50))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Unit Cost (€) *</label>
                  <input
                    type="number"
                    required
                    min="0.1"
                    step="0.1"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none font-mono"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Math.max(0.1, parseFloat(e.target.value) || 10))}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Supplier Company</label>
                  <input
                    type="text"
                    placeholder="e.g. SKF Bearing Ltd"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Supplier contact / Email</label>
                <input
                  type="text"
                  placeholder="contact@skf.com"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none focus:ring-0 font-mono"
                  value={supplierContact}
                  onChange={(e) => setSupplierContact(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingPart(false)}
                  className="bg-slate-950 hover:bg-slate-850 px-4 py-2 rounded text-xs text-slate-300 border border-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 px-5 py-2 rounded text-xs text-white font-mono cursor-pointer"
                >
                  Save Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POST STOCK MOVEMENT DIALOG POPUP */}
      {isCreatingMovement && selectedPart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-5 text-left shadow-2xl">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-300 mb-3 border-b border-slate-800 pb-2">
              Post stock movement: {selectedPart.code}
            </h3>

            <form onSubmit={handleCreateMovementSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Movement Type</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setMoveType('IN')}
                    className={`p-1.5 rounded text-[10px] font-mono font-bold tracking-wider border cursor-pointer ${
                      moveType === 'IN' ? 'bg-emerald-950 border-emerald-605 text-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-500'
                    }`}
                  >
                    IN
                  </button>
                  <button
                    type="button"
                    onClick={() => setMoveType('OUT')}
                    className={`p-1.5 rounded text-[10px] font-mono font-bold tracking-wider border cursor-pointer ${
                      moveType === 'OUT' ? 'bg-amber-950 border-amber-605 text-amber-400' : 'bg-slate-950 border-slate-800 text-slate-500'
                    }`}
                  >
                    OUT
                  </button>
                  <button
                    type="button"
                    onClick={() => setMoveType('ADJUSTMENT')}
                    className={`p-1.5 rounded text-[10px] font-mono font-bold tracking-wider border cursor-pointer ${
                      moveType === 'ADJUSTMENT' ? 'bg-indigo-950 border-indigo-605 text-indigo-400' : 'bg-slate-950 border-slate-800 text-slate-500'
                    }`}
                  >
                    ADJUST
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Movement Quantity *</label>
                <input
                  type="number"
                  required
                  min="1"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none font-mono"
                  value={moveQty}
                  onChange={(e) => setMoveQty(Math.max(1, parseInt(e.target.value) || 1))}
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Justification Reason *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PO-102 reception, manual stock adjustment"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 text-xs focus:outline-none"
                  value={moveReason}
                  onChange={(e) => setMoveReason(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingMovement(false)}
                  className="bg-slate-950 hover:bg-slate-850 px-3 py-1.5 rounded text-xs text-slate-300 border border-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 px-4 py-1.5 rounded text-xs text-white font-mono cursor-pointer font-bold"
                >
                  Commit Action
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
