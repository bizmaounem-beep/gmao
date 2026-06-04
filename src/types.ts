export type UserRole = 'ADMINISTRATOR' | 'MAINTENANCE_MANAGER' | 'MAINTENANCE_SUPERVISOR' | 'MAINTENANCE_TECHNICIAN' | 'STORE_MANAGER';

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'ACTIVE' | 'INACTIVE';
  permissions: {
    assets: 'NONE' | 'READ' | 'WRITE';
    workOrders: 'NONE' | 'READ' | 'WRITE' | 'VALIDATE';
    preventive: 'NONE' | 'READ' | 'WRITE';
    failures: 'NONE' | 'READ' | 'WRITE';
    inventory: 'NONE' | 'READ' | 'WRITE';
    admin: boolean;
  };
}

export type MachineStatus = 'OPERATIONAL' | 'DEGRADED' | 'DOWN';
export type CriticalityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface Equipment {
  id: string;
  code: string; // e.g., EXT-01 (Extruder 01)
  name: string;
  serialNumber: string;
  model: string;
  manufacturer: string;
  location: string; // e.g., Workshop A, Line 2
  productionLine: string;
  parentId: string | null; // For hierarchical asset tree
  description: string;
  status: MachineStatus;
  criticality: CriticalityLevel;
  commissioningDate: string;
  hourMeter: number; // For runtime-based maintenance
  manuals?: { title: string; url: string }[];
}

export type WorkOrderType = 'CORRECTIVE' | 'PREVENTIVE' | 'PREDICTIVE' | 'EMERGENCY';
export type WorkOrderPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type WorkOrderStatus = 'CREATED' | 'ASSIGNED' | 'IN_PROGRESS' | 'BLOCKED' | 'COMPLETED' | 'VALIDATED';

export interface UsedPart {
  partId: string;
  partName: string;
  quantity: number;
  unitPrice: number;
}

export interface ChecklistItem {
  id: string;
  task: string;
  checked: boolean;
}

export interface WorkOrder {
  id: string;
  code: string; // e.g., WO-2026-0001
  title: string;
  description: string;
  assetId: string;
  assetName: string;
  type: WorkOrderType;
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  reporterId: string;
  reporterName: string;
  assignedTechnicianId: string | null;
  assignedTechnicianName: string | null;
  reportedAt: string;
  startedAt: string | null;
  completedAt: string | null;
  validatedAt: string | null;
  estimatedDurationMin: number;
  realDurationMin: number;
  downtimeMin: number; // if machine went DOWN during this
  repairNotes: string;
  checklist: ChecklistItem[];
  usedParts: UsedPart[];
  imageB64?: string; // local image storage
}

export interface PreventivePlan {
  id: string;
  code: string; // e.g., PM-EXT-01
  title: string;
  description: string;
  assetId: string;
  assetName: string;
  intervalType: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'HOURS';
  intervalValue: number; // e.g., 500 hours or 1 interval
  nextDueAt: string | null; // for time-based
  nextDueHour: number | null; // for hours-based
  active: boolean;
  checklistTemplate: string[]; // default tasks to copy to WO
  lastTriggeredAt: string | null;
}

export interface FailureRecord {
  id: string;
  assetId: string;
  assetName: string;
  reportedAt: string;
  downtimeStart: string;
  downtimeEnd: string | null;
  totalDowntimeMin: number;
  category: 'MECHANICAL' | 'ELECTRICAL' | 'PNEUMATIC' | 'HYDRAULIC' | 'SOFTWARE' | 'OPERATOR_ERROR' | 'UNKNOWN';
  rootCause: string;
  actionTaken: string;
  reporterName: string;
  resolvedByWorkOrderId: string | null;
}

export interface SparePart {
  id: string;
  code: string; // e.g., SP-BEAR-203
  name: string;
  quantity: number;
  minStock: number;
  maxStock: number;
  locatorCode: string; // Warehouse bin code: e.g., A-12-3
  supplierName: string;
  supplierContact: string;
  sku: string;
  unitPrice: number;
  currency: string;
}

export interface StockMovement {
  id: string;
  partId: string;
  partName: string;
  type: 'IN' | 'OUT' | 'ADJUSTMENT';
  quantity: number;
  performedBy: string;
  timestamp: string;
  reason: string;
  workOrderId?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  username: string;
  userRole: UserRole;
  action: string; // e.g. "Create Asset EXT-01", "Complete Work Order WO-102"
  details: string;
  timestamp: string;
  ipAddress?: string;
}

export interface SystemNotification {
  id: string;
  title: string;
  description: string;
  type: 'BREAKDOWN' | 'LOW_STOCK' | 'WORK_ORDER_ASSIGNED' | 'APPROVAL_REQUIRED';
  status: 'UNREAD' | 'READ';
  createdAt: string;
  targetRole?: UserRole;
}
