import React, { useState, useEffect } from 'react';
import { 
  User, Equipment, WorkOrder, PreventivePlan, 
  FailureRecord, SparePart, StockMovement, AuditLog, SystemNotification 
} from './types';
import { translations, Language } from './utils/translations';

// Components imports
import AuthScreen from './components/AuthScreen';
import NavBar from './components/NavBar';
import DashboardView from './components/DashboardView';
import AssetsView from './components/AssetsView';
import WorkOrdersView from './components/WorkOrdersView';
import PreventiveView from './components/PreventiveView';
import FailuresView from './components/FailuresView';
import InventoryView from './components/InventoryView';
import AdminView from './components/AdminView';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('cmms_token'));
  const [loadingProfile, setLoadingProfile] = useState<boolean>(!!localStorage.getItem('cmms_token'));
  
  // App UI Tab controllers: synced exactly with sidebar keys
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [lang, setLang] = useState<Language>('fr'); // Default French layout for industrial context
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [networkOnline, setNetworkOnline] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);

  // Database lists state
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [preventivePlans, setPreventivePlans] = useState<PreventivePlan[]>([]);
  const [failures, setFailures] = useState<FailureRecord[]>([]);
  const [spareParts, setSpareParts] = useState<SparePart[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);

  // Real-time calculated KPI stats
  const [kpis, setKpis] = useState({
    mttrMin: 45,
    mtbfHours: 720,
    fleetAvailabilityPercent: 98,
    pmComplianceRatePercent: 88,
    totalDowntimeHours: 0,
    machinesDownCount: 0,
    stockAlertCount: 0,
    criticalActiveWO: 0,
    technicianWorkload: {} as Record<string, number>,
    failuresCategoryCount: { MECHANICAL: 1, ELECTRICAL: 0, PNEUMATIC: 0, HYDRAULIC: 0, SOFTWARE: 0 } as Record<string, number>
  });

  const isRtl = lang === 'ar';

  // 1. Initial Authentication validation + loading data
  useEffect(() => {
    if (token) {
      validateProfile();
    }
  }, [token]);

  // Periodic statistics and network heartbeat health polling (every 6 seconds)
  useEffect(() => {
    let intervalId: any;
    if (token && user) {
      fetchCoreDatasets();
      
      intervalId = setInterval(() => {
        checkServerPulse();
        fetchCoreDatasets(false); // Silent updates without progress flashing
      }, 6000);
    }
    return () => clearInterval(intervalId);
  }, [token, user]);

  const checkServerPulse = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        setNetworkOnline(true);
      } else {
        setNetworkOnline(false);
      }
    } catch {
      setNetworkOnline(false);
    }
  };

  const validateProfile = async () => {
    try {
      const res = await fetch('/api/users/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        fetchCoreDatasets(true);
      } else {
        handleLogout();
      }
    } catch {
      handleLogout();
    } finally {
      setLoadingProfile(false);
    }
  };

  const fetchCoreDatasets = async (showLoadingSpinner = false) => {
    if (!token) return;
    if (showLoadingSpinner) setSyncing(true);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };

      // Parallel fetch indices from local Express server REST ports
      const [
        resEq, resWo, resPrev, resFail, resParts, resMv, resLogs, resKpis, resUsers, resNotif
      ] = await Promise.all([
        fetch('/api/assets', { headers }),
        fetch('/api/work-orders', { headers }),
        fetch('/api/preventive', { headers }),
        fetch('/api/failures', { headers }),
        fetch('/api/inventory', { headers }),
        fetch('/api/inventory/movements', { headers }),
        fetch('/api/audit-logs', { headers }),
        fetch('/api/stats', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/notifications', { headers })
      ]);

      if (resEq.ok) setEquipment(await resEq.ok ? await resEq.json() : []);
      if (resWo.ok) setWorkOrders(await resWo.json());
      if (resPrev.ok) setPreventivePlans(await resPrev.json());
      if (resFail.ok) setFailures(await resFail.json());
      if (resParts.ok) setSpareParts(await resParts.json());
      if (resMv.ok) setStockMovements(await resMv.json());
      if (resLogs.ok) setAuditLogs(await resLogs.json());
      if (resKpis.ok) setKpis(await resKpis.json());
      if (resUsers.ok) setUsersList(await resUsers.json());
      if (resNotif.ok) setNotifications(await resNotif.json());

    } catch (err) {
      console.warn("Failed fetching datasets from network server console.", err);
    } finally {
      if (showLoadingSpinner) setSyncing(false);
    }
  };

  const handleLoginSuccess = (newToken: string, loggedUser: User) => {
    localStorage.setItem('cmms_token', newToken);
    setToken(newToken);
    setUser(loggedUser);
    setLoadingProfile(false);
    
    // Switch landing screens accordingly based on Role permissions
    if (loggedUser.role === 'STORE_MANAGER') {
      setCurrentTab('inventory');
    } else {
      setCurrentTab('dashboard');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('cmms_token');
    setToken(null);
    setUser(null);
    setLoadingProfile(false);
  };

  const handleMarkNotificationsRead = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/notifications/read', {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        // Optimistic clean
        setNotifications(prev => prev.map(n => ({ ...n, status: 'READ' })));
      }
    } catch {}
  };

  // --- REST CRUD CHANNELS INTERCHANGE ---

  // Employees Management
  const handleAddNewUser = async (userPayload: any) => {
    try {
      const res = await fetch('/api/users/register', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(userPayload)
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      } else {
        alert("Error registering user. Verify profile constraints.");
      }
    } catch {
      alert("Error reaching login validation channels.");
    }
  };

  const handleUpdateUserProfile = async (userId: string, profileUpdate: any) => {
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(profileUpdate)
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      } else {
        alert("Profile update operation failed.");
      }
    } catch {
      alert("Error.");
    }
  };

  // Equipment / Assets management
  const handleAddNewAsset = async (eqPayload: any) => {
    try {
      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(eqPayload)
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      } else {
        alert("Failed inserting asset model. Verify code parameters.");
      }
    } catch {
      alert("Failed network stream.");
    }
  };

  const handleUpdateEquipment = async (id: string, updatePayload: any) => {
    try {
      const res = await fetch(`/api/assets/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updatePayload)
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      }
    } catch {}
  };

  const handleDeleteEquipment = async (id: string) => {
    try {
      const res = await fetch(`/api/assets/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      } else {
        alert("Failed deleting machine asset file.");
      }
    } catch {}
  };

  // Work Orders Lifecycle
  const handleAddWorkOrder = async (woPayload: any) => {
    try {
      const res = await fetch('/api/work-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(woPayload)
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      } else {
        alert("Failed logging work order. Verify target asset references.");
      }
    } catch {
      alert("No connection.");
    }
  };

  const handleUpdateWorkOrder = async (id: string, updatePayload: any) => {
    try {
      const res = await fetch(`/api/work-orders/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updatePayload)
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      }
    } catch {}
  };

  // Preventive Routine Plans
  const handleAddPreventivePlan = async (planPayload: any) => {
    try {
      const res = await fetch('/api/preventive', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(planPayload)
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      } else {
        alert("Failed declaring PM plan.");
      }
    } catch {
      alert("Error.");
    }
  };

  const handleUpdatePreventivePlan = async (id: string, updatePayload: any) => {
    try {
      const res = await fetch(`/api/preventive/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updatePayload)
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      }
    } catch {}
  };

  const handleDeletePreventivePlan = async (id: string) => {
    try {
      const res = await fetch(`/api/preventive/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      }
    } catch {}
  };

  // Breakdowns Incident
  const handleAddFailureDeclaration = async (failPayload: any) => {
    try {
      const res = await fetch('/api/failures', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(failPayload)
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      } else {
        alert("Error declarations failed. Check category keys.");
      }
    } catch {
      alert("Error.");
    }
  };

  // Spare Parts & Movement
  const handleAddNewPart = async (partPayload: any) => {
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(partPayload)
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      } else {
        alert("Failed inserting part catalog index.");
      }
    } catch {
      alert("Failure.");
    }
  };

  const handlePostPartStockMovement = async (partId: string, type: 'IN' | 'OUT' | 'ADJUSTMENT', quantity: number, reason: string) => {
    try {
      const res = await fetch('/api/inventory/movement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ partId, type, quantity, reason })
      });
      if (res.ok) {
        fetchCoreDatasets(false);
      } else {
        alert("Stock action block rejected by inventory index.");
      }
    } catch {
      alert("Error.");
    }
  };

  // System Backup Configuration Restore
  const handleRestoreImportAction = async (parsedBackupPayload: any) => {
    try {
      const res = await fetch('/api/admin/restore/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(parsedBackupPayload)
      });
      if (res.ok) {
        fetchCoreDatasets(true);
      } else {
        throw new Error();
      }
    } catch {
      alert("Upload database failure context.");
    }
  };

  if (loadingProfile) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 font-mono text-xs animate-pulse">VALIDATING SECURE CMMS INTRANET SESSION...</p>
        </div>
      </div>
    );
  }

  if (!token || !user) {
    return (
      <AuthScreen 
        onLoginSuccess={handleLoginSuccess} 
        lang={lang} 
        setLang={setLang} 
      />
    );
  }

  return (
    <div 
      className={`min-h-screen ${theme === 'dark' ? 'bg-slate-950 text-slate-105' : 'bg-slate-50 text-slate-900'} antialiased flex flex-col`}
      dir={isRtl ? 'rtl' : 'ltr'}
      id="factory-gmao-workspace"
    >
      
      {/* GLOBAL NAVBAR & SIDE BAR NAVIGATION HEADER */}
      <NavBar 
        user={user}
        activeTab={currentTab}
        setActiveTab={setCurrentTab}
        lang={lang}
        setLang={setLang}
        onLogout={handleLogout}
        notifications={notifications}
        onMarkNotificationsRead={handleMarkNotificationsRead}
        lowStockCount={kpis.stockAlertCount}
        machinesDownCount={kpis.machinesDownCount}
        triggerSync={() => fetchCoreDatasets(true)}
        syncing={syncing}
      />

      {/* CORE INDUSTRIAL VIEW CONTAINER PORTFOLIO */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8" id="workspace-main">
        
        {currentTab === 'dashboard' && (
          <DashboardView 
            stats={kpis}
            equipment={equipment}
            workOrders={workOrders}
            spareParts={spareParts}
            lang={lang}
            onNavigateToTab={setCurrentTab}
            users={usersList}
          />
        )}

        {currentTab === 'assets' && (
          <AssetsView 
            equipment={equipment}
            user={user}
            lang={lang}
            onAddAsset={handleAddNewAsset}
            onUpdateAsset={handleUpdateEquipment}
            onDeleteAsset={handleDeleteEquipment}
          />
        )}

        {currentTab === 'workOrders' && (
          <WorkOrdersView 
            workOrders={workOrders}
            users={usersList}
            spareParts={spareParts}
            user={user}
            lang={lang}
            onAddWorkOrder={handleAddWorkOrder}
            onUpdateWorkOrder={handleUpdateWorkOrder}
            equipment={equipment}
          />
        )}

        {currentTab === 'preventive' && (
          <PreventiveView 
            preventivePlans={preventivePlans}
            user={user}
            lang={lang}
            onAddPlan={handleAddPreventivePlan}
            onUpdatePlan={handleUpdatePreventivePlan}
            onDeletePlan={handleDeletePreventivePlan}
            equipment={equipment}
          />
        )}

        {currentTab === 'breakdowns' && (
          <FailuresView 
            failures={failures}
            user={user}
            lang={lang}
            onAddFailure={handleAddFailureDeclaration}
            equipment={equipment}
          />
        )}

        {currentTab === 'inventory' && (
          <InventoryView 
            spareParts={spareParts}
            stockMovements={stockMovements}
            user={user}
            lang={lang}
            onAddPart={handleAddNewPart}
            onPostMovement={handlePostPartStockMovement}
          />
        )}

        {currentTab === 'admin' && (
          <AdminView 
            users={usersList}
            auditLogs={auditLogs}
            lang={lang}
            onAddUser={handleAddNewUser}
            onUpdateUser={handleUpdateUserProfile}
            onRestoreDatabase={handleRestoreImportAction}
          />
        )}

      </main>

      {/* FOOTER COLOURED METADATA */}
      <footer className="py-4 border-t border-slate-900 bg-slate-950/40 text-center text-[10px] text-slate-500 font-mono tracking-wide mt-auto select-none no-print">
        <span>GMAO INDUSTRIAL CONTROL HUB &bull; SECURE LOCAL INTRANET ROUTING PORTAL ONLY &bull; {new Date().getFullYear()}</span>
      </footer>

    </div>
  );
}
