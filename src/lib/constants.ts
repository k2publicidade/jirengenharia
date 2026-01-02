// Enums e constantes da aplicação

export const USER_ROLES = {
  OWNER: "owner",
  ADMIN: "admin",
  SUPERVISOR: "supervisor",
  TECHNICIAN: "technician",
  CLIENT: "client",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const WORK_ORDER_STATUS = {
  CREATED: "created",
  SCHEDULED: "scheduled",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
} as const;

export type WorkOrderStatus = (typeof WORK_ORDER_STATUS)[keyof typeof WORK_ORDER_STATUS];

export const WORK_ORDER_PRIORITY = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  URGENT: "urgent",
} as const;

export type WorkOrderPriority = (typeof WORK_ORDER_PRIORITY)[keyof typeof WORK_ORDER_PRIORITY];

export const SERVICE_CATEGORIES = {
  INSTALLATION: "instalação",
  PREVENTIVE: "manutenção preventiva",
  CORRECTIVE: "manutenção corretiva",
  OTHER: "outro",
} as const;

export const MAINTENANCE_FREQUENCY = {
  WEEKLY: "weekly",
  BIWEEKLY: "biweekly",
  MONTHLY: "monthly",
  QUARTERLY: "quarterly",
  SEMIANNUAL: "semiannual",
  ANNUAL: "annual",
} as const;

export type MaintenanceFrequency = (typeof MAINTENANCE_FREQUENCY)[keyof typeof MAINTENANCE_FREQUENCY];

export const PURCHASE_ORDER_STATUS = {
  DRAFT: "draft",
  SENT: "sent",
  RECEIVED: "received",
  CANCELLED: "cancelled",
} as const;

export type PurchaseOrderStatus = (typeof PURCHASE_ORDER_STATUS)[keyof typeof PURCHASE_ORDER_STATUS];

export const STOCK_MOVEMENT_TYPES = {
  PURCHASE: "purchase",
  CONSUMPTION: "consumption",
  ADJUSTMENT: "adjustment",
} as const;

export type StockMovementType = (typeof STOCK_MOVEMENT_TYPES)[keyof typeof STOCK_MOVEMENT_TYPES];

// Permissões por papel
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  owner: ["*"], // Acesso total
  admin: [
    "view_users",
    "create_user",
    "edit_user",
    "delete_user",
    "view_reports",
    "view_audit",
  ],
  supervisor: [
    "view_work_orders",
    "create_work_order",
    "edit_work_order",
    "assign_technician",
    "view_reports",
  ],
  technician: [
    "view_own_work_orders",
    "update_work_order_status",
    "view_materials",
  ],
  client: [
    "view_own_work_orders",
    "view_own_assets",
  ],
};
