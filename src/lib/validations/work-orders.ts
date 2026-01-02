import { z } from 'zod';

// Work Order status enum
export const WORK_ORDER_STATUS = [
  { value: 'created', label: 'Criado' },
  { value: 'scheduled', label: 'Agendado' },
  { value: 'in_progress', label: 'Em Execução' },
  { value: 'completed', label: 'Concluído' },
  { value: 'cancelled', label: 'Cancelado' },
] as const;

// Work Order priority enum
export const WORK_ORDER_PRIORITY = [
  { value: 'low', label: 'Baixa' },
  { value: 'medium', label: 'Média' },
  { value: 'high', label: 'Alta' },
  { value: 'urgent', label: 'Urgente' },
] as const;

// Checklist item schema
export const checklistItemSchema = z.object({
  id: z.string().optional(),
  item: z.string().min(1, 'Item do checklist é obrigatório'),
  is_checked: z.boolean().default(false),
  order_index: z.number().int().default(0),
});

export type ChecklistItem = z.infer<typeof checklistItemSchema>;

// Create Work Order schema
export const createWorkOrderSchema = z.object({
  client_id: z.string().uuid('Cliente é obrigatório'),
  location_id: z.string().uuid('Local é obrigatório'),
  service_id: z.string().uuid('Serviço é obrigatório'),
  asset_id: z.string().uuid().optional().nullable(),
  status: z.enum(['created', 'scheduled', 'in_progress', 'completed', 'cancelled']).default('created'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  scheduled_date: z.string().date().optional().nullable(),
  description: z.string().min(1, 'Descrição é obrigatória').max(2000),
  internal_notes: z.string().max(2000).optional(),
  professional_ids: z.array(z.string().uuid()).min(1, 'Selecione pelo menos um profissional'),
  checklist_items: z.array(checklistItemSchema).default([]),
});

export type CreateWorkOrderInput = z.infer<typeof createWorkOrderSchema>;

// Update Work Order status schema (simpler, for status changes)
export const updateWorkOrderStatusSchema = z.object({
  status: z.enum(['created', 'scheduled', 'in_progress', 'completed', 'cancelled']),
  internal_notes: z.string().max(2000).optional(),
});

export type UpdateWorkOrderStatusInput = z.infer<typeof updateWorkOrderStatusSchema>;

// Material consumption schema
export const consumeMaterialSchema = z.object({
  material_id: z.string().uuid('Material é obrigatório'),
  quantity_used: z.number().positive('Quantidade deve ser maior que zero'),
});

export type ConsumeMaterialInput = z.infer<typeof consumeMaterialSchema>;
