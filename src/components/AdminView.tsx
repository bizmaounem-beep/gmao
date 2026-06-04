import React, { useState } from 'react';
import { User, AuditLog, UserRole } from '../types';
import { translations, Language } from '../utils/translations';
import { 
  Users, KeyRound, Database, RefreshCcw, Download, Upload, 
  Trash2, Plus, Edit2, ShieldAlert, MonitorPlay, Check, Eye 
} from 'lucide-react';

interface AdminViewProps {
  users: User[];
  auditLogs: AuditLog[];
  lang: Language;
  onAddUser: (user: any) => Promise<void>;
  onUpdateUser: (id: string, update: any) => Promise<void>;
  onRestoreDatabase: (backup: any) => Promise<void>;
}

export default function AdminView({
  users,
  auditLogs,
  lang,
  onAddUser,
  onUpdateUser,
  onRestoreDatabase
}: AdminViewProps) {
  const t = translations[lang];

  // Tab
  const [adminTab, setAdminTab] = useState<'USERS' | 'AUDIT' | 'BACKUP'>('USERS');

  // New User State
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('MAINTENANCE_TECHNICIAN');
  const [password, setPassword] = useState('');

  // Selected User updates
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('MAINTENANCE_TECHNICIAN');
  const [editStatus, setEditStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [editPassword, setEditPassword] = useState('');

  // Backup restore file upload text
  const [restoreFileRaw, setRestoreFileRaw] = useState('');

  const handleRegisterUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !name || !email || !role || !password) return;

    await onAddUser({ username, name, email, role, password });
    setIsCreatingUser(false);
    setUsername('');
    setName('');
    setEmail('');
    setRole('MAINTENANCE_TECHNICIAN');
    setPassword('');
  };

  const handleEditUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    await onUpdateUser(editingUser.id, {
      name: editName,
      email: editEmail,
      role: editRole,
      status: editStatus,
      password: editPassword || undefined
    });

    setEditingUser(null);
    setEditPassword('');
  };

  const startEditUser = (u: User) => {
    setEditingUser(u);
    setEditName(u.name);
    setEditEmail(u.email);
    setEditRole(u.role);
    setEditStatus(u.status);
  };

  const handleBackupExport = () => {
    // Navigate standard anchor load to trigger automated browser file download from our API
    const token = localStorage.getItem('cmms_token');
    window.open(`/api/admin/backup/download?Authorization=Bearer ${token}`, '_blank');
  };

  const handleRestoreImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreFileRaw) return;

    try {
      const parsed = JSON.parse(restoreFileRaw);
      if (!parsed.users || !parsed.equipment || !parsed.workOrders) {
        throw new Error("Missing essential components");
      }

      await onRestoreDatabase(parsed);
      setRestoreFileRaw('');
      alert("Local offline company database restored successfully! Page refreshing now.");
      window.location.reload();
    } catch (err) {
      alert("Invalid backup JSON text layout structure.");
    }
  };

  const handleBackupFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setRestoreFileRaw(event.target?.result as string);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6" id="administrative-rules-dock">
      
      {/* HEADER TABS */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-800 pb-3 gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-mono uppercase tracking-wider">{t.admin}</h2>
          <p className="text-xs text-slate-400">Configure factory credentials, audit employee security logs, and download physical JSON backups.</p>
        </div>

        <div className="flex bg-slate-950 p-1 border border-slate-850/80 rounded-xl font-mono text-xs" id="admin-tabs">
          <button
            onClick={() => setAdminTab('USERS')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              adminTab === 'USERS'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Users Matrix
          </button>
          <button
            onClick={() => setAdminTab('AUDIT')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              adminTab === 'AUDIT'
                ? 'bg-blue-600 text-white shadow shadow-indigo-600/10'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Audit Trail
          </button>
          <button
            onClick={() => setAdminTab('BACKUP')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              adminTab === 'BACKUP'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Backup Recovery
          </button>
        </div>
      </div>

      {/* RENDER ACTIVE SUBTAB CONTENT */}

      {/* 1. USERS TAB */}
      {adminTab === 'USERS' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
            
            <div className="px-4 py-3 bg-slate-950/40 border-b border-slate-800 flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-350 uppercase tracking-wider font-mono">User Directory</span>
              <button
                onClick={() => setIsCreatingUser(true)}
                className="bg-blue-600 hover:bg-blue-500 text-white text-[10px] uppercase font-bold font-mono px-3 py-1.5 rounded cursor-pointer"
              >
                Register Employee
              </button>
            </div>

            <div className="overflow-x-auto font-sans text-xs">
              <table className="w-full text-left text-slate-300">
                <thead>
                  <tr className="border-b border-slate-850 bg-slate-950/20 text-slate-500 uppercase text-[9px] tracking-wide font-mono">
                    <th className="py-3 px-4">EMPLOYEE NAME</th>
                    <th className="py-3 px-4 font-mono">USERNAME</th>
                    <th className="py-3 px-4">ROLE DEFINITION</th>
                    <th className="py-3 px-4 text-center">STATUS</th>
                    <th className="py-3 px-4 text-right">CONTROLS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-slate-950/20 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-200">
                        {u.name}
                        <div className="text-[10px] text-slate-500 font-mono font-normal">{u.email}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400">{u.username}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider font-mono ${
                          u.role === 'ADMINISTRATOR' ? 'bg-rose-950 text-rose-300' :
                          u.role === 'MAINTENANCE_MANAGER' ? 'bg-sky-950 text-sky-300' :
                          u.role === 'MAINTENANCE_SUPERVISOR' ? 'bg-violet-950 text-violet-300' :
                          u.role === 'MAINTENANCE_TECHNICIAN' ? 'bg-emerald-950 text-emerald-300' :
                          'bg-amber-950 text-amber-300'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold font-mono uppercase tracking-widest ${
                          u.status === 'ACTIVE' ? 'bg-emerald-950/60 text-emerald-400' : 'bg-red-950/60 text-red-400'
                        }`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => startEditUser(u)}
                          className="p-1 px-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-850/60 hover:text-white rounded text-[11px] font-mono transition-all text-slate-400 cursor-pointer"
                        >
                          Modify Set
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>

          {/* USER EDIT SIDE PANEL */}
          <div>
            {editingUser ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 text-left shadow">
                <div className="border-b border-slate-800 pb-3 flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase">PROFILE MODIFICATION</span>
                    <h3 className="font-semibold text-white text-sm mt-0.5">{editingUser.name}</h3>
                  </div>
                  <button 
                    onClick={() => setEditingUser(null)}
                    className="text-slate-500 hover:text-white text-xs cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <form onSubmit={handleEditUserSubmit} className="space-y-4 font-sans text-xs">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Full Employee Name *</label>
                    <input
                      type="text"
                      required
                      className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 focus:outline-none"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Company Email *</label>
                    <input
                      type="email"
                      required
                      className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded p-2 focus:outline-none font-mono"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Role Allocation *</label>
                      <select
                        className="w-full bg-slate-950 border border-slate-800 text-slate-350 rounded p-2 focus:outline-none font-mono"
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value as UserRole)}
                      >
                        <option value="ADMINISTRATOR">ADMINISTRATOR</option>
                        <option value="MAINTENANCE_MANAGER">MAINTENANCE_MANAGER</option>
                        <option value="MAINTENANCE_SUPERVISOR">MAINTENANCE_SUPERVISOR</option>
                        <option value="MAINTENANCE_TECHNICIAN">MAINTENANCE_TECHNICIAN</option>
                        <option value="STORE_MANAGER">STORE_MANAGER</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Acc. status</label>
                      <select
                        className="w-full bg-slate-950 border border-slate-800 text-slate-350 rounded p-2 focus:outline-none font-mono"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as any)}
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">SUSPENDED</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Update Password (Leave empty to keep current)</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 focus:outline-none font-mono"
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-3">
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="bg-slate-950 hover:bg-slate-850 px-3 py-2 rounded text-slate-400 border border-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded text-white font-mono font-bold cursor-pointer"
                    >
                      Save Set
                    </button>
                  </div>
                </form>

              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs flex flex-col items-center justify-center min-h-[250px]">
                <Users className="w-8 h-8 text-slate-700 mb-3" />
                <span>Select any employee row to override system privilege credentials, modify corporate emails, or toggle suspension flags.</span>
              </div>
            )}
          </div>

        </div>
      )}

      {/* 2. AUDIT TRAIL TAB */}
      {adminTab === 'AUDIT' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
          <div className="px-4 py-3 bg-slate-950/40 border-b border-slate-800 text-left">
            <span className="text-xs font-semibold text-slate-350 uppercase tracking-wider font-mono">Company Wide Logs Trail</span>
          </div>

          <div className="overflow-x-auto text-[11px] font-mono leading-relaxed max-h-[500px] overflow-y-auto">
            <table className="w-full text-left text-slate-300">
              <thead>
                <tr className="border-b border-slate-850 bg-slate-950/20 text-slate-500 uppercase text-[9px] tracking-wider">
                  <th className="py-3 px-4">TIMESTAMP</th>
                  <th className="py-3 px-4">USER INITIATOR</th>
                  <th className="py-3 px-4">ROLE</th>
                  <th className="py-3 px-4">ACTION TARGET</th>
                  <th className="py-3 px-4">AUDIT LOG DETAILS</th>
                  <th className="py-3 px-4 text-slate-600">IP ADDRESS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-slate-300">
                {auditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-950/15 transition-colors">
                    <td className="py-2.5 px-4 text-slate-500 text-[10px] min-w-36">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-200 font-sans">{log.username}</td>
                    <td className="py-2.5 px-4">
                      <span className="text-[10px] font-bold text-slate-400 opacity-80 uppercase">{log.userRole?.replace('MAINTENANCE_', '')}</span>
                    </td>
                    <td className="py-2.5 px-4 font-bold text-blue-400 max-w-44 truncate">{log.action}</td>
                    <td className="py-2.5 px-4 text-slate-405 font-sans leading-relaxed truncate max-w-sm" title={log.details}>{log.details}</td>
                    <td className="py-2.5 px-4 text-slate-600 text-[10px]">{log.ipAddress || '127.0.0.1'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. BACKUP RECOVERY TAB */}
      {adminTab === 'BACKUP' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left text-xs">
          
          {/* EXPORT PANEL */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white uppercase font-mono flex items-center gap-2">
              <Download className="w-5 h-5 text-emerald-400" />
              <span>Offline Database Backup Export</span>
            </h3>

            <p className="text-slate-400 leading-relaxed">
              Export the entire factory database structure, users credentials, active work orders, failure analytics records, and spare parts stocks indices to a highly portable offline JSON data document.
            </p>

            <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl font-mono text-[10px] text-slate-400 whitespace-pre leading-relaxed shadow-inner">
              &#123;&#10;  "users": [...],&#10;  "passwords": &#123;...&#125;,&#10;  "equipment": [...],&#10;  "workOrders": [...]&#10;&#125;
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleBackupExport}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs px-4 py-3 rounded-lg font-bold flex items-center gap-2 shadow-lg transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Secure Offline Backup (.json)</span>
              </button>
            </div>
          </div>

          {/* IMPORT RECOVERY PANEL */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white uppercase font-mono flex items-center gap-2">
              <Upload className="w-5 h-5 text-blue-400" />
              <span>Offline Database System Restore</span>
            </h3>

            <p className="text-slate-400 leading-relaxed">
              Recover or migrate an existing factory setup. Upload or paste a previously saved offline backup script to instantaneously re-hydrate the company network databases.
            </p>

            <form onSubmit={handleRestoreImportSubmit} className="space-y-4 font-mono text-xs">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1.5 flex items-center justify-between">
                  <span>Method 1: Selective file upload</span>
                  <span className="text-[9px] text-slate-500 lowercase">accepts .json text files only</span>
                </label>
                <input
                  type="file"
                  accept="application/json"
                  className="w-full bg-slate-950 border border-slate-800 text-slate-400 rounded p-1.5 focus:outline-none"
                  onChange={handleBackupFileSelect}
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1.5">Method 2: Paste database JSON configuration</label>
                <textarea
                  className="w-full bg-slate-950 border border-slate-800 text-white font-mono rounded p-2 focus:outline-none h-24 text-[10px]"
                  placeholder="Paste backup script content directly here..."
                  value={restoreFileRaw}
                  onChange={(e) => setRestoreFileRaw(e.target.value)}
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={!restoreFileRaw}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs px-5 py-2.5 rounded-lg font-bold flex items-center gap-2 shadow-lg disabled:opacity-40 select-none cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Restore Database Files</span>
                </button>
              </div>
            </form>
          </div>

        </div>
      )}

      {/* CREATE USER DIALOG POPUP */}
      {isCreatingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-6 text-left shadow-2xl relative">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono mb-4">Register Employee Profile</h3>
            
            <form onSubmit={handleRegisterUser} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Username (Login ID) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. j.dupont"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 focus:outline-none font-mono"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Full Employee Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Jean Dupont"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 focus:outline-none"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Corporate Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="j.dupont@factory.local"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 focus:outline-none font-mono"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Role Allocation *</label>
                  <select
                    className="w-full bg-slate-950 border border-slate-800 text-slate-350 rounded p-2 focus:outline-none font-mono"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                  >
                    <option value="ADMINISTRATOR">ADMINISTRATOR</option>
                    <option value="MAINTENANCE_MANAGER">MAINTENANCE_MANAGER</option>
                    <option value="MAINTENANCE_SUPERVISOR">MAINTENANCE_SUPERVISOR</option>
                    <option value="MAINTENANCE_TECHNICIAN">MAINTENANCE_TECHNICIAN</option>
                    <option value="STORE_MANAGER">STORE_MANAGER</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded p-2 focus:outline-none font-mono"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingUser(false)}
                  className="bg-slate-950 hover:bg-slate-850 px-4 py-2 rounded text-xs text-slate-300 border border-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 px-5 py-2 rounded text-xs text-white font-mono cursor-pointer"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
