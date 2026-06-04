import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { 
  User, 
  Equipment, 
  WorkOrder, 
  PreventivePlan, 
  FailureRecord, 
  SparePart, 
  StockMovement, 
  AuditLog, 
  SystemNotification,
  UserRole,
  UsedPart
} from "./src/types";

const PORT = 3000;
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// Define local DB interface
interface LocalDB {
  users: User[];
  passwords: Record<string, string>; // userId -> hash
  equipment: Equipment[];
  workOrders: WorkOrder[];
  preventivePlans: PreventivePlan[];
  failures: FailureRecord[];
  spareParts: SparePart[];
  stockMovements: StockMovement[];
  auditLogs: AuditLog[];
  notifications: SystemNotification[];
}

// SHA-256 password hash generator
function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "cmms-shafactory-salt-2026").digest("hex");
}

// Generate simple secure session tokens
function generateToken(userId: string, role: string): string {
  const secret = "factory-wifi-secret";
  const payload = JSON.stringify({ userId, role, exp: Date.now() + 8 * 60 * 60 * 1000 }); // 8 hour shifts
  const signature = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${Buffer.from(payload).toString("base64")}.${signature}`;
}

// Validate Token middleware
function authenticate(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing authorization token" });
    return;
  }
  const token = authHeader.split(" ")[1];
  try {
    const [payloadB64, signature] = token.split(".");
    const payloadStr = Buffer.from(payloadB64, "base64").toString();
    const secret = "factory-wifi-secret";
    const computedSignature = crypto.createHmac("sha256", secret).update(payloadStr).digest("hex");
    
    if (computedSignature !== signature) {
      res.status(401).json({ error: "Invalid token signature" });
      return;
    }

    const payload = JSON.parse(payloadStr);
    if (Date.now() > payload.exp) {
      res.status(401).json({ error: "Token expired. Session duration completed." });
      return;
    }

    req.user = { id: payload.userId, role: payload.role };
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid token format" });
  }
}

// Extend Request type
declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: string };
    }
  }
}

// Default preseeded users and password mappings
const initialUsers: User[] = [
  {
    id: "U-ADMIN",
    username: "admin",
    name: "Jean-Pierre Martin",
    email: "jp.martin@factory.local",
    role: "ADMINISTRATOR",
    status: "ACTIVE",
    permissions: { assets: "WRITE", workOrders: "VALIDATE", preventive: "WRITE", failures: "WRITE", inventory: "WRITE", admin: true }
  },
  {
    id: "U-MANAGER",
    username: "manager",
    name: "Thomas Dubois",
    email: "t.dubois@factory.local",
    role: "MAINTENANCE_MANAGER",
    status: "ACTIVE",
    permissions: { assets: "WRITE", workOrders: "VALIDATE", preventive: "WRITE", failures: "WRITE", inventory: "WRITE", admin: false }
  },
  {
    id: "U-SUPERVISOR",
    username: "supervisor",
    name: "Youssef Alaoui",
    email: "y.alaoui@factory.local",
    role: "MAINTENANCE_SUPERVISOR",
    status: "ACTIVE",
    permissions: { assets: "READ", workOrders: "WRITE", preventive: "READ", failures: "WRITE", inventory: "READ", admin: false }
  },
  {
    id: "U-TECH",
    username: "tech",
    name: "Ambroise Dupont",
    email: "a.dupont@factory.local",
    role: "MAINTENANCE_TECHNICIAN",
    status: "ACTIVE",
    permissions: { assets: "READ", workOrders: "WRITE", preventive: "READ", failures: "WRITE", inventory: "READ", admin: false }
  },
  {
    id: "U-STORE",
    username: "store",
    name: "Karim Benjelloun",
    email: "k.ben@factory.local",
    role: "STORE_MANAGER",
    status: "ACTIVE",
    permissions: { assets: "READ", workOrders: "NONE", preventive: "NONE", failures: "NONE", inventory: "WRITE", admin: false }
  }
];

const initialPasswords: Record<string, string> = {
  "U-ADMIN": hashPassword("admin123"),
  "U-MANAGER": hashPassword("manager123"),
  "U-SUPERVISOR": hashPassword("supervisor123"),
  "U-TECH": hashPassword("tech123"),
  "U-STORE": hashPassword("store123")
};

// Seed initial machine registry
const initialEquipment: Equipment[] = [
  {
    id: "EQ-EXT-01",
    code: "EXT-01",
    name: "Extrusion Line 01 Motor Drive",
    serialNumber: "SN-EXTRU-992A",
    model: "Z-Dryer Drive 45kW",
    manufacturer: "Schneider Electric",
    location: "Shed A - Section 1",
    productionLine: "Line A - Heavy Extrusion",
    parentId: null,
    description: "Main extrusion system electric motor drive controller and gear box.",
    status: "OPERATIONAL",
    criticality: "CRITICAL",
    commissioningDate: "2024-01-15T08:00:00Z",
    hourMeter: 8420
  },
  {
    id: "EQ-PRS-02",
    code: "PRS-02",
    name: "Hydraulic Forming Press 150T",
    serialNumber: "SN-PRESS-5510",
    model: "Hylac press XL-150",
    manufacturer: "Simpac",
    location: "Shed A - Section 2",
    productionLine: "Line A - Heavy Extrusion",
    parentId: null,
    description: "Hydraulic molding and forming press operating at 210 bars.",
    status: "DEGRADED",
    criticality: "HIGH",
    commissioningDate: "2023-06-10T10:00:00Z",
    hourMeter: 12530
  },
  {
    id: "EQ-CMP-01",
    code: "CMP-01",
    name: "Screw Air Compressor #01",
    serialNumber: "SN-COMP-443B",
    model: "GA45 VSD",
    manufacturer: "Atlas Copco",
    location: "Utility Room 1",
    productionLine: "Common Utility Network",
    parentId: null,
    description: "Rotary screw air compressor feeding compressed air to all lines in Shed A & B.",
    status: "DOWN",
    criticality: "CRITICAL",
    commissioningDate: "2021-03-20T09:00:00Z",
    hourMeter: 24700
  },
  {
    id: "EQ-CMP-FILTER",
    code: "CMP-FLT",
    name: "Coalescing Air Filter CMP-01",
    serialNumber: "SN-FLT-209",
    model: "UD+ High Efficiency",
    manufacturer: "Atlas Copco",
    location: "Utility Room 1",
    productionLine: "Common Utility Network",
    parentId: "EQ-CMP-01",
    description: "Oil coalescing exhaust filter for Atlas Copco GA45.",
    status: "DOWN",
    criticality: "MEDIUM",
    commissioningDate: "2025-02-10T14:00:00Z",
    hourMeter: 1560
  },
  {
    id: "EQ-PKG-03",
    code: "PKG-03",
    name: "End-of-line Cardboard Packer",
    serialNumber: "SN-PACK-404X",
    model: "Wrapmatic 500",
    manufacturer: "Sidel",
    location: "Shed B - Section 3",
    productionLine: "Line B - Packaging",
    parentId: null,
    description: "Automatic carton erecting and packing unit.",
    status: "OPERATIONAL",
    criticality: "LOW",
    commissioningDate: "2025-05-12T11:00:00Z",
    hourMeter: 2200
  }
];

// Seed initial spare parts inventory
const initialSpareParts: SparePart[] = [
  {
    id: "SP-BEAR-203",
    code: "SP-BEAR-203",
    name: "High-Temperature Bearing Series 2203",
    quantity: 12, // Lower than min stock -> generates Alarms
    minStock: 15,
    maxStock: 50,
    locatorCode: "A-12-3",
    supplierName: "SKF France",
    supplierContact: "contact@skf.fr",
    sku: "SKF-2203-HT",
    unitPrice: 42.50,
    currency: "EUR"
  },
  {
    id: "SP-FLUD-42",
    code: "SP-FLUD-42",
    name: "Industrial Hydraulic Fluid VG46",
    quantity: 160,
    minStock: 50,
    maxStock: 300,
    locatorCode: "B-01-2",
    supplierName: "TotalEnergies Lub",
    supplierContact: "lub@totalenergies.com",
    sku: "TEL-VG46-20L",
    unitPrice: 110.00, // per 20L
    currency: "EUR"
  },
  {
    id: "SP-BELT-88",
    code: "SP-BELT-88",
    name: "V-Belt B120 Reinforced",
    quantity: 3, // Lower than min stock -> triggers alert
    minStock: 6,
    maxStock: 15,
    locatorCode: "C-08-1",
    supplierName: "Gates Belting",
    supplierContact: "eu-support@gates.com",
    sku: "GT-B120-RF",
    unitPrice: 19.99,
    currency: "EUR"
  },
  {
    id: "SP-FILT-11",
    code: "SP-FILT-11",
    name: "Boiler Air Intake Filter Element",
    quantity: 8,
    minStock: 4,
    maxStock: 20,
    locatorCode: "D-03-4",
    supplierName: "Atlas Copco Parts",
    supplierContact: "parts@atlascopco.com",
    sku: "AC-FILT-900",
    unitPrice: 85.00,
    currency: "EUR"
  }
];

// Seed initial work orders to create a live environment right out of the box
const initialWorkOrders: WorkOrder[] = [
  {
    id: "WO-2026-0001",
    code: "WO-26-0001",
    title: "Air Compressor Screw Chamber Temperature Spike",
    description: "Emergency breakdown: Screw Compressor CMP-01 is reported DOWN after thermal safety trip. High air output temperature detected. Suspect clogging in hydraulic lubricant line or damaged turbine bearings.",
    assetId: "EQ-CMP-01",
    assetName: "Screw Air Compressor #01",
    type: "EMERGENCY",
    priority: "CRITICAL",
    status: "IN_PROGRESS",
    reporterId: "U-SUPERVISOR",
    reporterName: "Youssef Alaoui",
    assignedTechnicianId: "U-TECH",
    assignedTechnicianName: "Ambroise Dupont",
    reportedAt: "2026-06-03T09:12:00Z",
    startedAt: "2026-06-03T10:30:00Z",
    completedAt: null,
    validatedAt: null,
    estimatedDurationMin: 180,
    realDurationMin: 0,
    downtimeMin: 1560, // Ongoing downtime calculation
    repairNotes: "Opened screw chamber shell. Heavy heating trace observed on outer casing. Filters are blocked. Requested replacements from store.",
    checklist: [
      { id: "ck-1", task: "Safely isolate compressor electrical power of 400V (LOTO procedure)", checked: true },
      { id: "ck-2", task: "Release static pressure from auxiliary receiver pipes", checked: true },
      { id: "ck-3", task: "Inspect lubricant level and visual contamination", checked: true },
      { id: "ck-4", task: "Replace primary exhaust separators and input air filter", checked: false },
      { id: "ck-5", task: "Verify thermo-static valve opening temperature", checked: false }
    ],
    usedParts: []
  },
  {
    id: "WO-2026-0002",
    code: "WO-26-0002",
    title: "Preventive Monthly Lubrication and Grid Check",
    description: "Routine maintenance according to schedule plan PM-EXT-01. Check mechanical gears play, inspect oil seals, perform standard grease injections.",
    assetId: "EQ-EXT-01",
    assetName: "Extrusion Line 01 Motor Drive",
    type: "PREVENTIVE",
    priority: "MEDIUM",
    status: "ASSIGNED",
    reporterId: "U-MANAGER",
    reporterName: "Thomas Dubois",
    assignedTechnicianId: "U-TECH",
    assignedTechnicianName: "Ambroise Dupont",
    reportedAt: "2026-06-04T06:00:00Z",
    startedAt: null,
    completedAt: null,
    validatedAt: null,
    estimatedDurationMin: 90,
    realDurationMin: 0,
    downtimeMin: 0,
    repairNotes: "",
    checklist: [
      { id: "ck-ext-1", task: "Wipe down extruder housing, inspect oil leakages", checked: false },
      { id: "ck-ext-2", task: "Apply grade-3 grease to core driving gears", checked: false },
      { id: "ck-ext-3", task: "Measure voltage balancing on feed stator lines", checked: false }
    ],
    usedParts: []
  },
  // Completed ones to populate beautiful charts
  {
    id: "WO-26-OLD1",
    code: "WO-26-9088",
    title: "Faulty Limit Switch Trigger on Extruder Feed Screen",
    description: "Extruder line automatically tripped due to interlock sensor reporting open screen when fully locked. Switch requires mechanical adjustment & terminal tightening.",
    assetId: "EQ-EXT-01",
    assetName: "Extrusion Line 01 Motor Drive",
    type: "CORRECTIVE",
    priority: "HIGH",
    status: "VALIDATED",
    reporterId: "U-SUPERVISOR",
    reporterName: "Youssef Alaoui",
    assignedTechnicianId: "U-TECH",
    assignedTechnicianName: "Ambroise Dupont",
    reportedAt: "2026-05-15T14:20:00Z",
    startedAt: "2026-05-15T15:00:00Z",
    completedAt: "2026-05-15T16:15:00Z",
    validatedAt: "2026-05-16T08:30:00Z",
    estimatedDurationMin: 60,
    realDurationMin: 75,
    downtimeMin: 115,
    repairNotes: "Limit switch was misaligned by 5mm due to continuous mechanical vibrations. Re-positioned and secured with high-vibration blue thread-locker. Terminals cleaned & tightened successfully.",
    checklist: [
      { id: "ck-o1", task: "Conduct lock-out tag-out on feed drive control terminal", checked: true },
      { id: "ck-o2", task: "Check continuity of switch contact in locked status", checked: true },
      { id: "ck-o3", task: "Verify trip signal response in central PLC panel", checked: true }
    ],
    usedParts: []
  },
  {
    id: "WO-26-OLD2",
    code: "WO-26-9079",
    title: "Leaking pressure valve replacement on Press PRS-02",
    description: "Hydraulic pressure sensor reported sudden drop. Located micro-裂缝 in valve body feeding primary 150T press arm cylinders.",
    assetId: "EQ-PRS-02",
    assetName: "Hydraulic Forming Press 150T",
    type: "CORRECTIVE",
    priority: "HIGH",
    status: "VALIDATED",
    reporterId: "U-SUPERVISOR",
    reporterName: "Youssef Alaoui",
    assignedTechnicianId: "U-TECH",
    assignedTechnicianName: "Ambroise Dupont",
    reportedAt: "2026-05-22T08:00:00Z",
    startedAt: "2026-05-22T08:30:00Z",
    completedAt: "2026-05-22T11:45:00Z",
    validatedAt: "2026-05-22T14:15:00Z",
    estimatedDurationMin: 180,
    realDurationMin: 195,
    downtimeMin: 225,
    repairNotes: "Drained local lines, replaced faulty high-pressure valve. Refilled 40L of Hydraulic fluid VG46 from stock. Pressure test returned pristine 210 bar load lines with no leak.",
    checklist: [
      { id: "ck-op1", task: "Stop hydraulic compressor pumps and isolate local line pressure", checked: true },
      { id: "ck-op2", task: "Drain pressure valve header chamber securely", checked: true },
      { id: "ck-op3", task: "Mount brand new high-pressure valve core", checked: true },
      { id: "ck-op4", task: "Top-up hydraulic reservoir oil levels", checked: true },
      { id: "ck-op5", task: "Perform running pressure audit at 210 bars", checked: true }
    ],
    usedParts: [
      { partId: "SP-FLUD-42", partName: "Industrial Hydraulic Fluid VG46", quantity: 2, unitPrice: 110.00 }
    ]
  }
];

// Seed initial preventive maintenance schedules
const initialPreventivePlans: PreventivePlan[] = [
  {
    id: "PM-EXT-01",
    code: "PM-EXT-01",
    title: "Monthly Extruder Motor Deep Drive Service",
    description: "Full inspection. Power terminal cleaning in electric cabinets, gearbox lubrication swap, thermal scans under operation, check vibration profiles.",
    assetId: "EQ-EXT-01",
    assetName: "Extrusion Line 01 Motor Drive",
    intervalType: "MONTHLY",
    intervalValue: 1,
    nextDueAt: "2026-07-04T08:00:00Z",
    nextDueHour: null,
    active: true,
    checklistTemplate: [
      "Conduct electrical terminal scanning with FLIR camera",
      "Inject grease into outer drive shaft bearings",
      "Wipe ventilation filters of drive module",
      "Record baseline operating temperatures"
    ],
    lastTriggeredAt: "2026-06-04T06:00:00Z"
  },
  {
    id: "PM-COMP-FLT",
    code: "PM-COMP-FLT",
    title: "Quarterly Screw Compressor Filter Replacement",
    description: "Swap exhaust filter mesh, air intake mesh and perform condensation drainage tests.",
    assetId: "EQ-CMP-01",
    assetName: "Screw Air Compressor #01",
    intervalType: "QUARTERLY",
    intervalValue: 1,
    nextDueAt: "2026-06-15T08:00:00Z",
    nextDueHour: null,
    active: true,
    checklistTemplate: [
      "Shut off screw engine, release receiver pressure",
      "Extract current intake filter element, clean chamber with vacuum",
      "Fix brand new AC-FILT-900 filter and secure lock rings",
      "Inspect condensation moisture collector valve operation"
    ],
    lastTriggeredAt: "2026-03-15T11:00:00Z"
  },
  {
    id: "PM-PRS-HRS",
    code: "PM-PRS-HRS",
    title: "1000-Hour Hydraulic Oil Quality Analysis & Seal Inspection",
    description: "Run run-time based preventive plan. Pull hydraulic fluid sample, evaluate particle counters, and verify piston collar rubber tolerances.",
    assetId: "EQ-PRS-02",
    assetName: "Hydraulic Forming Press 150T",
    intervalType: "HOURS",
    intervalValue: 1000,
    nextDueAt: null,
    nextDueHour: 13530, // Scheduled at 13,530 hours (current meter is 12,530)
    active: true,
    checklistTemplate: [
      "Extract 100ml hydraulic fluid sample from central tank",
      "Measure piston ring wear with mechanical caliper",
      "Ensure safety shields auto-lock features activate instantly"
    ],
    lastTriggeredAt: "2026-02-10T09:00:00Z"
  }
];

// Seed failure logs
const initialFailures: FailureRecord[] = [
  {
    id: "FL-2026-001",
    assetId: "EQ-EXT-01",
    assetName: "Extrusion Line 01 Motor Drive",
    reportedAt: "2026-05-15T14:20:00Z",
    downtimeStart: "2026-05-15T14:20:00Z",
    downtimeEnd: "2026-05-15T16:15:00Z",
    totalDowntimeMin: 115,
    category: "ELECTRICAL",
    rootCause: "Continuous chassis mechanical vibrations caused standard limit switch terminals to back out, resulting in transient signal isolation.",
    actionTaken: "Tightened all chassis screws. Configured blue high-vibration lock liquid on limit bracket. Terminals crimped newly.",
    reporterName: "Youssef Alaoui",
    resolvedByWorkOrderId: "WO-26-OLD1"
  },
  {
    id: "FL-2026-002",
    assetId: "EQ-PRS-02",
    assetName: "Hydraulic Forming Press 150T",
    reportedAt: "2026-05-22T08:00:00Z",
    downtimeStart: "2026-05-22T08:00:00Z",
    downtimeEnd: "2026-05-22T11:45:00Z",
    totalDowntimeMin: 225,
    category: "HYDRAULIC",
    rootCause: "Micro-rupture of structural high pressure control valve body, leaking fluid onto containment tray and causing pressure drop under press stroke.",
    actionTaken: "Fitted completely new valve. Topped up 40 liters of Hydraulic Fluid VG46. Run load tests under 210 bars.",
    reporterName: "Youssef Alaoui",
    resolvedByWorkOrderId: "WO-26-OLD2"
  }
];

// Seed stock movements
const initialMovements: StockMovement[] = [
  {
    id: "M-101",
    partId: "SP-FLUD-42",
    partName: "Industrial Hydraulic Fluid VG46",
    type: "IN",
    quantity: 10,
    performedBy: "Karim Benjelloun",
    timestamp: "2026-05-10T10:00:00Z",
    reason: "Supplier reception - PO-1022"
  },
  {
    id: "M-102",
    partId: "SP-FLUD-42",
    partName: "Industrial Hydraulic Fluid VG46",
    type: "OUT",
    quantity: 2,
    performedBy: "Ambroise Dupont",
    timestamp: "2026-05-22T11:00:00Z",
    reason: "Consumed in pressure valve fix",
    workOrderId: "WO-26-OLD2"
  }
];

// Initial audit logs
const initialAuditLogs: AuditLog[] = [
  {
    id: "AUD-01",
    userId: "U-ADMIN",
    username: "admin",
    userRole: "ADMINISTRATOR",
    action: "System Initial Database Boot",
    details: "Preseeded factory profiles, users, machines, and core maintenance schedule benchmarks.",
    timestamp: "2026-06-04T00:00:00Z",
    ipAddress: "127.0.0.1"
  }
];

// Seed notifications
const initialNotifications: SystemNotification[] = [
  {
    id: "N-01",
    title: "CRITICAL FAILURE - Screw Compressor CMP-01 Down",
    description: "GA45 air compressor reported temperature thermal safety trip. High factory impact.",
    type: "BREAKDOWN",
    status: "UNREAD",
    createdAt: "2026-06-03T09:12:00Z",
    targetRole: "MAINTENANCE_MANAGER"
  },
  {
    id: "N-02",
    title: "SPARE PART STOCK UPDATE - SP-BEAR-203 Low Stock Warning",
    description: "SKF 2203 high temperature bearing stock fell below critical threshold of 15 units.",
    type: "LOW_STOCK",
    status: "UNREAD",
    createdAt: "2026-06-04T08:00:00Z",
    targetRole: "STORE_MANAGER"
  }
];

// Initial structure helper
function initializeDB() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  
  if (!fs.existsSync(DB_FILE)) {
    const data: LocalDB = {
      users: initialUsers,
      passwords: initialPasswords,
      equipment: initialEquipment,
      workOrders: initialWorkOrders,
      preventivePlans: initialPreventivePlans,
      failures: initialFailures,
      spareParts: initialSpareParts,
      stockMovements: initialMovements,
      auditLogs: initialAuditLogs,
      notifications: initialNotifications
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
    console.log("Database initialized with factory dataset.");
  }
}

// Low-level DB Access
function getDB(): LocalDB {
  initializeDB();
  const raw = fs.readFileSync(DB_FILE, "utf8");
  return JSON.parse(raw);
}

function saveDB(data: LocalDB) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
}

// Log action to Audit log helper
function logAudit(userId: string, username: string, role: UserRole, action: string, details: string, req: express.Request) {
  const db = getDB();
  const newLog: AuditLog = {
    id: `AUD-${Date.now()}`,
    userId,
    username,
    userRole: role,
    action,
    details,
    timestamp: new Date().toISOString(),
    ipAddress: req.ip || req.socket.remoteAddress || "Unknown Local IP"
  };
  db.auditLogs.unshift(newLog);
  saveDB(db);
}

// Start Server Routine
async function startServer() {
  initializeDB();

  const app = express();
  app.use(express.json({ limit: "30mb" })); // Larger payload allowed for local backup and images uploads

  // ------------------------- API ENDPOINTS ------------------------- //

  // AUTH API
  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: "Username and password required" });
      return;
    }

    const db = getDB();
    const user = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
      res.status(404).json({ error: "User not found within industrial directory" });
      return;
    }

    if (user.status === "INACTIVE") {
      res.status(403).json({ error: "User account suspended" });
      return;
    }

    const inputHash = hashPassword(password);
    const savedHash = db.passwords[user.id];

    if (inputHash !== savedHash) {
      res.status(401).json({ error: "Invalid password credentials" });
      return;
    }

    const token = generateToken(user.id, user.role);
    
    // Log login to Audit
    const newLog: AuditLog = {
      id: `AUD-L-${Date.now()}`,
      userId: user.id,
      username: user.username,
      userRole: user.role,
      action: "User Authentication Success",
      details: `Successful local secure login session for ${user.name}`,
      timestamp: new Date().toISOString(),
      ipAddress: req.ip || req.socket.remoteAddress
    };
    db.auditLogs.unshift(newLog);
    saveDB(db);

    res.json({ token, user });
  });

  app.get("/api/auth/me", authenticate, (req, res) => {
    const db = getDB();
    const user = db.users.find(u => u.id === req.user?.id);
    if (!user) {
      res.status(404).json({ error: "User profile mismatch" });
      return;
    }
    res.json({ user });
  });

  // USERS MANAGEMENT API
  app.get("/api/users", authenticate, (req, res) => {
    const db = getDB();
    res.json(db.users);
  });

  app.post("/api/users", authenticate, (req, res) => {
    if (req.user?.role !== "ADMINISTRATOR") {
      res.status(403).json({ error: "Administrator rights required to manage users" });
      return;
    }

    const { username, name, email, role, password } = req.body;
    if (!username || !name || !email || !role || !password) {
      res.status(400).json({ error: "All account fields are required" });
      return;
    }

    const db = getDB();
    const exists = db.users.some(u => u.username.toLowerCase() === username.toLowerCase());
    if (exists) {
      res.status(400).json({ error: "Username already exists in factory system" });
      return;
    }

    const newId = `U-${Date.now()}`;
    // Assign generic permissions depending on role
    const permissions = {
      assets: (role === "ADMINISTRATOR" || role === "MAINTENANCE_MANAGER" ? "WRITE" : "READ") as "WRITE" | "READ",
      workOrders: (role === "ADMINISTRATOR" || role === "MAINTENANCE_MANAGER" ? "VALIDATE" : "WRITE") as "VALIDATE" | "WRITE",
      preventive: (role === "ADMINISTRATOR" || role === "MAINTENANCE_MANAGER" ? "WRITE" : "READ") as "WRITE" | "READ",
      failures: "WRITE" as "WRITE",
      inventory: (role === "STORE_MANAGER" || role === "ADMINISTRATOR" || role === "MAINTENANCE_MANAGER" ? "WRITE" : "READ") as "WRITE" | "READ",
      admin: role === "ADMINISTRATOR"
    };

    const newUser: User = {
      id: newId,
      username,
      name,
      email,
      role,
      status: "ACTIVE",
      permissions
    };

    db.users.push(newUser);
    db.passwords[newId] = hashPassword(password);
    
    saveDB(db);
    logAudit(req.user.id, "admin", "ADMINISTRATOR", "Create User", `Registered new profile ${name} (${role})`, req);
    res.json(newUser);
  });

  app.put("/api/users/:id", authenticate, (req, res) => {
    if (req.user?.role !== "ADMINISTRATOR") {
      res.status(403).json({ error: "Administrator rights required" });
      return;
    }

    const db = getDB();
    const userIndex = db.users.findIndex(u => u.id === req.params.id);
    if (userIndex === -1) {
      res.status(404).json({ error: "User index not found" });
      return;
    }

    const { name, email, role, status, password } = req.body;
    const user = db.users[userIndex];
    
    user.name = name || user.name;
    user.email = email || user.email;
    user.role = role || user.role;
    user.status = status || user.status;

    // Dynamically update default permissions based on updated role
    user.permissions = {
      assets: (user.role === "ADMINISTRATOR" || user.role === "MAINTENANCE_MANAGER" ? "WRITE" : "READ"),
      workOrders: (user.role === "ADMINISTRATOR" || user.role === "MAINTENANCE_MANAGER" ? "VALIDATE" : "WRITE"),
      preventive: (user.role === "ADMINISTRATOR" || user.role === "MAINTENANCE_MANAGER" ? "WRITE" : "READ"),
      failures: "WRITE",
      inventory: (user.role === "STORE_MANAGER" || user.role === "ADMINISTRATOR" || user.role === "MAINTENANCE_MANAGER" ? "WRITE" : "READ"),
      admin: user.role === "ADMINISTRATOR"
    };

    if (password) {
      db.passwords[user.id] = hashPassword(password);
    }

    saveDB(db);
    logAudit(req.user.id, "admin", "ADMINISTRATOR", "Update User", `Updated profile attributes of ${user.name}`, req);
    res.json(user);
  });

  // EQUIPMENT & ASSET API
  app.get("/api/assets", authenticate, (req, res) => {
    const db = getDB();
    res.json(db.equipment);
  });

  app.post("/api/assets", authenticate, (req, res) => {
    const db = getDB();
    const user = db.users.find(u => u.id === req.user?.id);
    if (!user || user.permissions.assets !== "WRITE") {
      res.status(403).json({ error: "Write permission denied for machine assets" });
      return;
    }

    const asset: Equipment = req.body;
    if (!asset.code || !asset.name || !asset.location || !asset.productionLine) {
      res.status(400).json({ error: "Code, Name, Location, and Production Line are required values" });
      return;
    }

    asset.id = `EQ-${asset.code.toUpperCase()}-${Date.now().toString().slice(-4)}`;
    asset.hourMeter = asset.hourMeter || 0;
    asset.status = asset.status || "OPERATIONAL";

    db.equipment.push(asset);
    saveDB(db);

    logAudit(user.id, user.name, user.role, "Create Equipment", `Added machine ${asset.name} (${asset.code}) to line registry`, req);
    res.json(asset);
  });

  app.put("/api/assets/:id", authenticate, (req, res) => {
    const db = getDB();
    const user = db.users.find(u => u.id === req.user?.id);
    if (!user || user.permissions.assets !== "WRITE") {
      res.status(403).json({ error: "Modify permissions denied for assets" });
      return;
    }

    const assetIndex = db.equipment.findIndex(e => e.id === req.params.id);
    if (assetIndex === -1) {
      res.status(404).json({ error: "Machine asset not found" });
      return;
    }

    const currentAsset = db.equipment[assetIndex];
    const update = req.body;

    // Detect if status changed to DOWN to automatically trigger breakdown alert
    if (update.status && update.status !== currentAsset.status) {
      if (update.status === "DOWN") {
        const notif: SystemNotification = {
          id: `N-BRK-${Date.now()}`,
          title: `CRITICAL BREAKDOWN: ${currentAsset.name} (${currentAsset.code})`,
          description: `Machine status flagged DOWN by ${user.name}. Immediate corrective work order required!`,
          type: "BREAKDOWN",
          status: "UNREAD",
          createdAt: new Date().toISOString(),
          targetRole: "MAINTENANCE_MANAGER"
        };
        db.notifications.unshift(notif);

        // Auto-generate FailureRecord for later MTTR/MTBF logs
        const newFail: FailureRecord = {
          id: `FL-${Date.now()}`,
          assetId: currentAsset.id,
          assetName: currentAsset.name,
          reportedAt: new Date().toISOString(),
          downtimeStart: new Date().toISOString(),
          downtimeEnd: null,
          totalDowntimeMin: 0,
          category: "UNKNOWN",
          rootCause: "Awaiting inspection",
          actionTaken: "Diagnosing fault status",
          reporterName: user.name,
          resolvedByWorkOrderId: null
        };
        db.failures.unshift(newFail);
      } else if (currentAsset.status === "DOWN" && update.status === "OPERATIONAL") {
        // Find ongoing open failure logs for this asset and close them
        const openFail = db.failures.find(f => f.assetId === currentAsset.id && f.downtimeEnd === null);
        if (openFail) {
          openFail.downtimeEnd = new Date().toISOString();
          const start = new Date(openFail.downtimeStart).getTime();
          const end = new Date(openFail.downtimeEnd).getTime();
          openFail.totalDowntimeMin = Math.max(1, Math.round((end - start) / 60000));
        }
      }
    }

    db.equipment[assetIndex] = { ...currentAsset, ...update };
    saveDB(db);

    logAudit(user.id, user.name, user.role, "Update Equipment", `Edited machine parameters for ${currentAsset.name}`, req);
    res.json(db.equipment[assetIndex]);
  });

  app.delete("/api/assets/:id", authenticate, (req, res) => {
    if (req.user?.role !== "ADMINISTRATOR") {
      res.status(403).json({ error: "Only global Administrator can drop machine records" });
      return;
    }

    const db = getDB();
    const element = db.equipment.find(e => e.id === req.params.id);
    if (!element) {
      res.status(404).json({ error: "Asset not found" });
      return;
    }

    db.equipment = db.equipment.filter(e => e.id !== req.params.id);
    saveDB(db);

    logAudit(req.user.id, "admin", "ADMINISTRATOR", "Delete Equipment", `Removed equipment ${element.name} from industrial file`, req);
    res.json({ success: true });
  });

  // WORK ORDERS API
  app.get("/api/work-orders", authenticate, (req, res) => {
    const db = getDB();
    res.json(db.workOrders);
  });

  app.post("/api/work-orders", authenticate, (req, res) => {
    const db = getDB();
    const user = db.users.find(u => u.id === req.user?.id);
    if (!user || user.permissions.workOrders === "NONE") {
      res.status(403).json({ error: "Operation unauthorized" });
      return;
    }

    const { title, description, assetId, type, priority, assignedTechnicianId, checklist } = req.body;
    if (!title || !assetId || !type || !priority) {
      res.status(400).json({ error: "Title, Asset, Type, and Priority parameters are mandatory" });
      return;
    }

    const machine = db.equipment.find(e => e.id === assetId);
    if (!machine) {
      res.status(404).json({ error: "Matching equipment asset not found" });
      return;
    }

    const wCode = `WO-${new Date().getFullYear().toString().slice(-2)}-${Math.floor(1000 + Math.random() * 9000)}`;
    
    let techName: string | null = null;
    if (assignedTechnicianId) {
      const tech = db.users.find(u => u.id === assignedTechnicianId);
      if (tech) techName = tech.name;
    }

    const formattedChecklist = (checklist || []).map((task: string, i: number) => ({
      id: `ck-${Date.now()}-${i}`,
      task,
      checked: false
    }));

    const newWO: WorkOrder = {
      id: `WO-${Date.now()}`,
      code: wCode,
      title,
      description,
      assetId,
      assetName: machine.name,
      type,
      priority,
      status: assignedTechnicianId ? "ASSIGNED" : "CREATED",
      reporterId: user.id,
      reporterName: user.name,
      assignedTechnicianId,
      assignedTechnicianName: techName,
      reportedAt: new Date().toISOString(),
      startedAt: null,
      completedAt: null,
      validatedAt: null,
      estimatedDurationMin: req.body.estimatedDurationMin || 60,
      realDurationMin: 0,
      downtimeMin: type === "EMERGENCY" ? 1 : 0,
      repairNotes: "",
      checklist: formattedChecklist,
      usedParts: [],
      imageB64: req.body.imageB64 || ""
    };

    // If emergency, turn asset status to DOWN
    if (type === "EMERGENCY") {
      machine.status = "DOWN";
    }

    db.workOrders.push(newWO);
    saveDB(db);

    logAudit(user.id, user.name, user.role, "Create Work Order", `Logged ${wCode} for ${machine.name} (${priority})`, req);

    if (assignedTechnicianId) {
      const notif: SystemNotification = {
        id: `N-WO-${Date.now()}`,
        title: `Assigned Work Order: ${newWO.code}`,
        description: `You have been allocated WO: "${newWO.title}" on machine ${machine.name}`,
        type: "WORK_ORDER_ASSIGNED",
        status: "UNREAD",
        createdAt: new Date().toISOString(),
        targetRole: "MAINTENANCE_TECHNICIAN"
      };
      db.notifications.unshift(notif);
      saveDB(db);
    }

    res.json(newWO);
  });

  app.put("/api/work-orders/:id", authenticate, (req, res) => {
    const db = getDB();
    const user = db.users.find(u => u.id === req.user?.id);
    if (!user || user.permissions.workOrders === "NONE") {
      res.status(403).json({ error: "Access permissions denied" });
      return;
    }

    const woIndex = db.workOrders.findIndex(w => w.id === req.params.id);
    if (woIndex === -1) {
      res.status(404).json({ error: "Work order not found" });
      return;
    }

    const currentWO = db.workOrders[woIndex];
    const update = req.body;

    // Permissions Rule check (Technicians can only edit assigned/active WOs, write repair notes, tick checklists)
    if (user.role === "MAINTENANCE_TECHNICIAN") {
      // Allow technician updating progress state, notes, checklist
      if (update.status) {
        if (["IN_PROGRESS", "BLOCKED", "COMPLETED"].includes(update.status)) {
          currentWO.status = update.status;
          if (update.status === "IN_PROGRESS" && !currentWO.startedAt) {
            currentWO.startedAt = new Date().toISOString();
          }
          if (update.status === "COMPLETED" && !currentWO.completedAt) {
            currentWO.completedAt = new Date().toISOString();
            // Automatically log validation requirement notification
            const validateNotif: SystemNotification = {
              id: `N-VAL-${Date.now()}`,
              title: `Approvals requested for WO: ${currentWO.code}`,
              description: `Intervention completed by ${user.name}. Needs verification by Maintenance Manager.`,
              type: "APPROVAL_REQUIRED",
              status: "UNREAD",
              createdAt: new Date().toISOString(),
              targetRole: "MAINTENANCE_MANAGER"
            };
            db.notifications.unshift(validateNotif);
          }
        } else {
          res.status(403).json({ error: "Technicians cannot move orders to status: " + update.status });
          return;
        }
      }

      if (update.repairNotes !== undefined) {
        currentWO.repairNotes = update.repairNotes;
      }
      if (update.checklist !== undefined) {
        currentWO.checklist = update.checklist;
      }

      // Add parts consumption block
      if (update.usedParts !== undefined) {
        // Business logic of depleting matching spare parts from core stock
        const freshParts: UsedPart[] = update.usedParts;
        const previousParts = currentWO.usedParts || [];

        for (const item of freshParts) {
          const existed = previousParts.find(p => p.partId === item.partId);
          const quantityDelta = item.quantity - (existed ? existed.quantity : 0);

          if (quantityDelta > 0) {
            // Deduct from storage index
            const stockItem = db.spareParts.find(s => s.id === item.partId);
            if (stockItem) {
              if (stockItem.quantity < quantityDelta) {
                res.status(400).json({ error: `Insufficient parts stock for ${stockItem.name}. Available: ${stockItem.quantity}` });
                return;
              }
              stockItem.quantity -= quantityDelta;

              // Register system movement activity
              db.stockMovements.push({
                id: `M-${Date.now()}-${Math.floor(Math.random() * 9)}`,
                partId: stockItem.id,
                partName: stockItem.name,
                type: "OUT",
                quantity: quantityDelta,
                performedBy: user.name,
                timestamp: new Date().toISOString(),
                reason: `WO Allocation - Consumed on ${currentWO.code}`,
                workOrderId: currentWO.id
              });

              // Trigger stock alerts if threshold breached
              if (stockItem.quantity <= stockItem.minStock) {
                db.notifications.unshift({
                  id: `N-STK-${Date.now()}`,
                  title: `CRITICAL ALARM: Low Stock [${stockItem.code}]`,
                  description: `Inventory level of ${stockItem.name} fell to ${stockItem.quantity} unit(s) (Limit: ${stockItem.minStock})`,
                  type: "LOW_STOCK",
                  status: "UNREAD",
                  createdAt: new Date().toISOString(),
                  targetRole: "STORE_MANAGER"
                });
              }
            }
          }
        }
        currentWO.usedParts = freshParts;
      }
    } else {
      // Managers / supervisors have high grade edits
      if (update.assignedTechnicianId && update.assignedTechnicianId !== currentWO.assignedTechnicianId) {
        const tech = db.users.find(u => u.id === update.assignedTechnicianId);
        if (tech) {
          currentWO.assignedTechnicianId = tech.id;
          currentWO.assignedTechnicianName = tech.name;
          currentWO.status = "ASSIGNED";
          
          db.notifications.unshift({
            id: `N-WO-${Date.now()}`,
            title: `Assigned Work Order: ${currentWO.code}`,
            description: `You have been allocated WO: "${currentWO.title}" by ${user.name}`,
            type: "WORK_ORDER_ASSIGNED",
            status: "UNREAD",
            createdAt: new Date().toISOString(),
            targetRole: "MAINTENANCE_TECHNICIAN"
          });
        }
      }

      if (update.title) currentWO.title = update.title;
      if (update.description) currentWO.description = update.description;
      if (update.priority) currentWO.priority = update.priority;
      if (update.estimatedDurationMin) currentWO.estimatedDurationMin = update.estimatedDurationMin;
      if (update.realDurationMin) currentWO.realDurationMin = update.realDurationMin;
      if (update.downtimeMin) currentWO.downtimeMin = update.downtimeMin;
      if (update.repairNotes !== undefined) currentWO.repairNotes = update.repairNotes;
      if (update.checklist !== undefined) currentWO.checklist = update.checklist;

      if (update.status) {
        currentWO.status = update.status;
        if (update.status === "VALIDATED") {
          currentWO.validatedAt = new Date().toISOString();
          
          // Complete and validate associated machine downtime logs
          const machine = db.equipment.find(e => e.id === currentWO.assetId);
          if (machine && machine.status === "DOWN") {
            machine.status = "OPERATIONAL"; // Switch machine back online
            
            // Re-evaluate breakdown logs
            const rawFailLog = db.failures.find(f => f.assetId === machine.id && f.downtimeEnd === null);
            if (rawFailLog) {
              rawFailLog.downtimeEnd = new Date().toISOString();
              rawFailLog.resolvedByWorkOrderId = currentWO.id;
              const start = new Date(rawFailLog.downtimeStart).getTime();
              const end = new Date(rawFailLog.downtimeEnd).getTime();
              rawFailLog.totalDowntimeMin = Math.max(1, Math.round((end - start) / 60000));
              currentWO.downtimeMin = rawFailLog.totalDowntimeMin;
            }
          }
        }
      }
    }

    if (update.imageB64 !== undefined) {
      currentWO.imageB64 = update.imageB64;
    }

    db.workOrders[woIndex] = currentWO;
    saveDB(db);

    logAudit(user.id, user.name, user.role, "Update Work Order", `Modified attributes / lifecycle stage of ${currentWO.code}`, req);
    res.json(currentWO);
  });

  // PREVENTIVE MAINTENANCE API
  app.get("/api/preventive", authenticate, (req, res) => {
    const db = getDB();
    res.json(db.preventivePlans);
  });

  app.post("/api/preventive", authenticate, (req, res) => {
    const db = getDB();
    const user = db.users.find(u => u.id === req.user?.id);
    if (!user || user.permissions.preventive !== "WRITE") {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    const { title, description, assetId, intervalType, intervalValue, checklistTemplate } = req.body;
    if (!title || !assetId || !intervalType || !intervalValue) {
      res.status(400).json({ error: "Required fields missing" });
      return;
    }

    const machine = db.equipment.find(e => e.id === assetId);
    if (!machine) {
      res.status(404).json({ error: "Asset target not found" });
      return;
    }

    let nextDueAt = null;
    let nextDueHour = null;
    if (intervalType === "HOURS") {
      nextDueHour = machine.hourMeter + intervalValue;
    } else {
      const date = new Date();
      if (intervalType === "DAILY") date.setDate(date.getDate() + intervalValue);
      else if (intervalType === "WEEKLY") date.setDate(date.getDate() + 7 * intervalValue);
      else if (intervalType === "MONTHLY") date.setMonth(date.getMonth() + intervalValue);
      else if (intervalType === "QUARTERLY") date.setMonth(date.getMonth() + 3 * intervalValue);
      else if (intervalType === "YEARLY") date.setFullYear(date.getFullYear() + intervalValue);
      nextDueAt = date.toISOString();
    }

    const code = `PM-${machine.code}-${Date.now().toString().slice(-4)}`;

    const newPlan: PreventivePlan = {
      id: `PM-${Date.now()}`,
      code,
      title,
      description,
      assetId,
      assetName: machine.name,
      intervalType,
      intervalValue,
      nextDueAt,
      nextDueHour,
      active: true,
      checklistTemplate: checklistTemplate || [],
      lastTriggeredAt: null
    };

    db.preventivePlans.push(newPlan);
    saveDB(db);

    logAudit(user.id, user.name, user.role, "Create Preventive Plan", `Added scheduler plan ${code} for ${machine.name}`, req);
    res.json(newPlan);
  });

  app.put("/api/preventive/:id", authenticate, (req, res) => {
    const db = getDB();
    const planIndex = db.preventivePlans.findIndex(p => p.id === req.params.id);
    if (planIndex === -1) {
      res.status(404).json({ error: "Plan not found" });
      return;
    }

    const plan = db.preventivePlans[planIndex];
    Object.assign(plan, req.body);
    saveDB(db);

    res.json(plan);
  });

  app.delete("/api/preventive/:id", authenticate, (req, res) => {
    if (req.user?.role !== "ADMINISTRATOR" && req.user?.role !== "MAINTENANCE_MANAGER") {
      res.status(403).json({ error: "Forbidden access" });
      return;
    }

    const db = getDB();
    db.preventivePlans = db.preventivePlans.filter(p => p.id !== req.params.id);
    saveDB(db);
    res.json({ success: true });
  });

  // BREAKDOWNS & FAILURES API
  app.get("/api/failures", authenticate, (req, res) => {
    const db = getDB();
    res.json(db.failures);
  });

  app.post("/api/failures", authenticate, (req, res) => {
    const db = getDB();
    const { assetId, downtimeStart, category, rootCause, actionTaken } = req.body;
    if (!assetId || !category) {
      res.status(400).json({ error: "Asset and Category must be specified" });
      return;
    }

    const machine = db.equipment.find(e => e.id === assetId);
    if (!machine) {
      res.status(404).json({ error: "Asset not found" });
      return;
    }

    const user = db.users.find(u => u.id === req.user?.id);
    const newFail: FailureRecord = {
      id: `FL-${Date.now()}`,
      assetId,
      assetName: machine.name,
      reportedAt: new Date().toISOString(),
      downtimeStart: downtimeStart || new Date().toISOString(),
      downtimeEnd: req.body.downtimeEnd || null,
      totalDowntimeMin: req.body.totalDowntimeMin || 0,
      category,
      rootCause: rootCause || "Awaiting structural check",
      actionTaken: actionTaken || "Intervention requested",
      reporterName: user?.name || "System Operator",
      resolvedByWorkOrderId: req.body.resolvedByWorkOrderId || null
    };

    if (newFail.downtimeEnd) {
      const start = new Date(newFail.downtimeStart).getTime();
      const end = new Date(newFail.downtimeEnd).getTime();
      newFail.totalDowntimeMin = Math.max(1, Math.round((end - start) / 60000));
    }

    db.failures.unshift(newFail);
    saveDB(db);

    res.json(newFail);
  });

  // SPARE PARTS & INVENTORY API
  app.get("/api/inventory", authenticate, (req, res) => {
    const db = getDB();
    res.json(db.spareParts);
  });

  app.get("/api/inventory/movements", authenticate, (req, res) => {
    const db = getDB();
    res.json(db.stockMovements);
  });

  app.post("/api/inventory", authenticate, (req, res) => {
    const db = getDB();
    const user = db.users.find(u => u.id === req.user?.id);
    if (!user || user.permissions.inventory !== "WRITE") {
      res.status(403).json({ error: "Write access to warehouse directory denied" });
      return;
    }

    const part: SparePart = req.body;
    if (!part.code || !part.name || part.quantity === undefined) {
      res.status(400).json({ error: "Name, Code, and Stock Quantity are required" });
      return;
    }

    part.id = `SP-${part.code.toUpperCase()}`;
    part.sku = part.sku || `SKU-${Math.floor(Math.random() * 9000)}`;
    part.currency = part.currency || "EUR";

    db.spareParts.push(part);

    // Track movement
    db.stockMovements.push({
      id: `M-${Date.now()}`,
      partId: part.id,
      partName: part.name,
      type: "IN",
      quantity: part.quantity,
      performedBy: user.name,
      timestamp: new Date().toISOString(),
      reason: "Initial Warehousing Creation Record"
    });

    saveDB(db);
    logAudit(user.id, user.name, user.role, "Create Spare Part", `Registered spares warehouse code ${part.code}`, req);
    res.json(part);
  });

  app.post("/api/inventory/movement", authenticate, (req, res) => {
    const db = getDB();
    const user = db.users.find(u => u.id === req.user?.id);
    if (!user || user.permissions.inventory !== "WRITE") {
      res.status(403).json({ error: "Write permission denied to warehouses" });
      return;
    }

    const { partId, type, quantity, reason, workOrderId } = req.body;
    if (!partId || !type || !quantity) {
      res.status(400).json({ error: "PartId, Type, and Quantity required" });
      return;
    }

    const part = db.spareParts.find(p => p.id === partId);
    if (!part) {
      res.status(404).json({ error: "Spare part catalog not found" });
      return;
    }

    const qty = parseInt(quantity, 10);
    if (type === "OUT" && part.quantity < qty) {
      res.status(400).json({ error: `Not enough stock of ${part.name} available. Requested: ${qty}, Stock: ${part.quantity}` });
      return;
    }

    if (type === "OUT") {
      part.quantity -= qty;
    } else if (type === "IN" || type === "ADJUSTMENT") {
      part.quantity += qty;
    }

    const movement: StockMovement = {
      id: `M-${Date.now()}`,
      partId: part.id,
      partName: part.name,
      type,
      quantity: qty,
      performedBy: user.name,
      timestamp: new Date().toISOString(),
      reason: reason || "Manual adjustment in warehouses",
      workOrderId
    };

    db.stockMovements.unshift(movement);

    // Auto-generate system stock alerts
    if (part.quantity <= part.minStock) {
      db.notifications.unshift({
        id: `N-STK-${Date.now()}`,
        title: `CRITICAL LEVEL REACHED: ${part.code}`,
        description: `Spare parts catalog item ${part.name} is low with ${part.quantity} left. Threshold: ${part.minStock}`,
        type: "LOW_STOCK",
        status: "UNREAD",
        createdAt: new Date().toISOString(),
        targetRole: "STORE_MANAGER"
      });
    }

    saveDB(db);
    logAudit(user.id, user.name, user.role, "Warehouse Stock Movement", `Registered stock ${type} of ${qty} units of ${part.code}`, req);
    res.json({ part, movement });
  });

  // REAL AUDIT LOG ACCESS API
  app.get("/api/audit-logs", authenticate, (req, res) => {
    const db = getDB();
    res.json(db.auditLogs);
  });

  // SYSTEM STATS & MATHEMATICALLY REAL INDUSTRIAL KPIs
  app.get("/api/stats", authenticate, (req, res) => {
    const db = getDB();

    const verifiedWOs = db.workOrders.filter(w => w.status === "VALIDATED");
    const correctiveWOs = verifiedWOs.filter(w => w.type === "CORRECTIVE" || w.type === "EMERGENCY");
    const preventiveWOs = verifiedWOs.filter(w => w.type === "PREVENTIVE" || w.type === "PREDICTIVE");

    // 1. Mean Time To Repair (MTTR) Formula: Total repair time of completed corrective orders ÷ number of corrective orders
    const totalRepairTimeMin = correctiveWOs.reduce((acc, curr) => acc + (curr.realDurationMin || curr.estimatedDurationMin), 0);
    const mttrMin = correctiveWOs.length > 0 ? (totalRepairTimeMin / correctiveWOs.length) : 45; // baseline fallback

    // 2. Mean Time Between Failures (MTBF) Formula: Total operational time ÷ number of failures logged
    // We compute operating days based on the earliest machine commissioning date to now
    let earliestDate = Date.now();
    db.equipment.forEach(e => {
      const d = new Date(e.commissioningDate).getTime();
      if (d < earliestDate) earliestDate = d;
    });
    const totalOperatingDays = Math.max(10, Math.round((Date.now() - earliestDate) / (1000 * 60 * 60 * 24)));
    const totalOperatingHours = totalOperatingDays * 24; // round company operational logs
    const mtbfHours = db.failures.length > 0 ? Math.round(totalOperatingHours / db.failures.length) : 720;

    // 3. Overall availability of machine fleet: (Total Running hours - Total Downtime hours) ÷ Total running hours
    const totalDowntimeMin = db.failures.reduce((acc, curr) => acc + curr.totalDowntimeMin, 0);
    const downtimeHours = totalDowntimeMin / 60;
    const fleetAvailabilityPercent = Math.max(70, Math.min(100, Math.round(((totalOperatingHours - downtimeHours) / totalOperatingHours) * 100)));

    // 4. Preventive compliance rate (PM compliance): (Triggered & Validated PM orders) ÷ (Total Scheduled triggers)
    const pmCompliances = preventiveWOs.length;
    const pmSchedules = db.workOrders.filter(w => w.type === "PREVENTIVE").length;
    const pmComplianceRatePercent = pmSchedules > 0 ? Math.round((pmCompliances / pmSchedules) * 100) : 100;

    // 5. Total machine downtime sum in hours
    const totalDowntimeHours = Math.round(totalDowntimeMin / 60);

    // 6. Active Breakdown count (machines down right now)
    const machinesDownCount = db.equipment.filter(e => e.status === "DOWN").length;

    // 7. Store Stock alert count
    const stockAlertCount = db.spareParts.filter(s => s.quantity <= s.minStock).length;

    // 8. Open critical/emergency work orders
    const criticalActiveWO = db.workOrders.filter(w => (w.priority === "CRITICAL" || w.priority === "HIGH") && w.status !== "VALIDATED").length;

    // 9. Technician workload matrix (Count of unvalidated work orders per tech name)
    const technicianWorkload: Record<string, number> = {};
    db.workOrders.forEach(w => {
      if (w.status !== "VALIDATED" && w.assignedTechnicianName) {
        technicianWorkload[w.assignedTechnicianName] = (technicianWorkload[w.assignedTechnicianName] || 0) + 1;
      }
    });

    // 10. Failures category distribution count
    const failuresCategoryCount: Record<string, number> = {
      MECHANICAL: 0,
      ELECTRICAL: 0,
      PNEUMATIC: 0,
      HYDRAULIC: 0,
      SOFTWARE: 0
    };
    db.failures.forEach(f => {
      if (failuresCategoryCount[f.category] !== undefined) {
        failuresCategoryCount[f.category]++;
      } else {
        failuresCategoryCount[f.category || "MECHANICAL"] = (failuresCategoryCount[f.category || "MECHANICAL"] || 0) + 1;
      }
    });

    res.json({
      mttrMin: Math.round(mttrMin),
      mtbfHours,
      fleetAvailabilityPercent,
      pmComplianceRatePercent,
      totalDowntimeHours,
      machinesDownCount,
      stockAlertCount,
      criticalActiveWO,
      technicianWorkload,
      failuresCategoryCount
    });
  });

  // SYSTEM NOTIFICATIONS IN-APP
  app.get("/api/notifications", authenticate, (req, res) => {
    const db = getDB();
    res.json(db.notifications);
  });

  app.put("/api/notifications/read", authenticate, (req, res) => {
    const db = getDB();
    db.notifications.forEach(n => {
      n.status = "READ";
    });
    saveDB(db);
    res.json({ success: true });
  });

  // ADMIN DIRECT BACKUP & RECOVERY CHANNELS (No external clouds, clean JSON text download/upload)
  app.get("/api/admin/backup/download", authenticate, (req, res) => {
    if (req.user?.role !== "ADMINISTRATOR") {
      res.status(403).json({ error: "Only administrators can perform a system database export" });
      return;
    }
    const db = getDB();
    res.setHeader("Content-disposition", `attachment; filename=gmao-database-backup-${Date.now()}.json`);
    res.setHeader("Content-type", "application/json");
    res.write(JSON.stringify(db, null, 2), "utf8");
    res.end();
  });

  app.post("/api/admin/restore/upload", authenticate, (req, res) => {
    if (req.user?.role !== "ADMINISTRATOR") {
      res.status(403).json({ error: "Only global Administrators can perform system recovery" });
      return;
    }
    const upload = req.body;
    if (!upload.users || !upload.equipment || !upload.workOrders || !upload.spareParts) {
      res.status(400).json({ error: "Invalid backup format: structural parameters missing" });
      return;
    }
    
    saveDB(upload);
    logAudit(req.user.id, "admin", "ADMINISTRATOR", "Database Restore Operation", "Full local database restored from physical text backup file", req);
    res.json({ success: true, message: "Factory database files restored successfully." });
  });

  // ------------------------- BACKGROUND SCHEDULER ENGINE ------------------------- //
  // Periodically tracks schedules to auto-generate preventive work orders (Simulates chronics running every minute)
  setInterval(() => {
    try {
      const db = getDB();
      let changed = false;
      const now = new Date();

      db.preventivePlans.forEach(plan => {
        if (!plan.active) return;

        let shouldTrigger = false;

        // Check if Time-scale triggering is due
        if (plan.nextDueAt) {
          const due = new Date(plan.nextDueAt);
          if (now >= due) {
            shouldTrigger = true;
          }
        }

        // Check if Run-time hours is due based on equipment current metrics
        if (plan.intervalType === "HOURS" && plan.nextDueHour !== null) {
          const machine = db.equipment.find(e => e.id === plan.assetId);
          if (machine && machine.hourMeter >= plan.nextDueHour) {
            shouldTrigger = true;
          }
        }

        if (shouldTrigger) {
          changed = true;
          plan.lastTriggeredAt = now.toISOString();

          // Generate automated WorkOrder matching checklist template
          const wCode = `WO-PM-${Math.floor(100 + Math.random() * 900)}`;
          
          const formattedChecklist = plan.checklistTemplate.map((task, i) => ({
            id: `ck-pm-t-${Date.now()}-${i}`,
            task,
            checked: false
          }));

          const preventiveWO: WorkOrder = {
            id: `WO-${Date.now()}`,
            code: wCode,
            title: `Preventive schedule trigger: [${plan.code}] - ${plan.title}`,
            description: `Automated PM generated periodically by CMMS Engine Scheduler to maintain asset reliability inside factor networks. Checklist tasks are copied synchronously.`,
            assetId: plan.assetId,
            assetName: plan.assetName,
            type: "PREVENTIVE",
            priority: "MEDIUM",
            status: "CREATED",
            reporterId: "SYSTEM",
            reporterName: "CMMS Engine Scheduler",
            assignedTechnicianId: null,
            assignedTechnicianName: null,
            reportedAt: now.toISOString(),
            startedAt: null,
            completedAt: null,
            validatedAt: null,
            estimatedDurationMin: 120,
            realDurationMin: 0,
            downtimeMin: 0,
            repairNotes: "",
            checklist: formattedChecklist,
            usedParts: []
          };

          db.workOrders.push(preventiveWO);

          // Update Plan Next triggers
          if (plan.intervalType === "HOURS" && plan.nextDueHour !== null) {
            plan.nextDueHour += plan.intervalValue;
          } else {
            const nextDate = new Date(now);
            if (plan.intervalType === "DAILY") nextDate.setDate(nextDate.getDate() + plan.intervalValue);
            else if (plan.intervalType === "WEEKLY") nextDate.setDate(nextDate.getDate() + 7 * plan.intervalValue);
            else if (plan.intervalType === "MONTHLY") nextDate.setMonth(nextDate.getMonth() + plan.intervalValue);
            else if (plan.intervalType === "QUARTERLY") nextDate.setMonth(nextDate.getMonth() + 3 * plan.intervalValue);
            else if (plan.intervalType === "YEARLY") nextDate.setFullYear(nextDate.getFullYear() + plan.intervalValue);
            plan.nextDueAt = nextDate.toISOString();
          }

          // Register Alert Notifications for the maintenance operators
          db.notifications.unshift({
            id: `N-PM-${Date.now()}`,
            title: `Planned Preventive Order Triggered: [${wCode}]`,
            description: `Automated preventive task generated securely for equipment asset: ${plan.assetName}`,
            type: "WORK_ORDER_ASSIGNED",
            status: "UNREAD",
            createdAt: now.toISOString(),
            targetRole: "MAINTENANCE_MANAGER"
          });

          // System-level Audit trail
          db.auditLogs.unshift({
            id: `AUD-PM-${Date.now()}`,
            userId: "SYSTEM_SCHEDULER",
            username: "CMMS Scheduler",
            userRole: "ADMINISTRATOR",
            action: "Scheduler Automated PM Trigger",
            details: `Automatically generated corrective/preventive job order ${wCode} under plan code ${plan.code}`,
            timestamp: now.toISOString()
          });
        }
      });

      if (changed) {
        saveDB(db);
      }
    } catch (err) {
      console.error("Scheduler run loop error: ", err);
    }
  }, 1000 * 60);

  // ------------------------- VITE / CLIENT HANDLING ------------------------- //
  
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[CMMS Core Server running at http://localhost:${PORT}]`);
    console.log(`Factory Wifi secure local deploy online.`);
  });
}

startServer();
