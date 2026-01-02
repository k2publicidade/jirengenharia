import { z } from 'zod';

// Maintenance frequency enum
export const MAINTENANCE_FREQUENCY = [
  { value: 'weekly', label: 'Semanal', days: 7 },
  { value: 'biweekly', label: 'Quinzenal', days: 14 },
  { value: 'monthly', label: 'Mensal', days: 30 },
  { value: 'quarterly', label: 'Trimestral', days: 90 },
  { value: 'semiannual', label: 'Semestral', days: 180 },
  { value: 'annual', label: 'Anual', days: 365 },
] as const;

// Create Maintenance Plan schema
export const createMaintenancePlanSchema = z.object({
  client_id: z.string().uuid('Cliente é obrigatório'),
  location_id: z.string().uuid('Local é obrigatório'),
  service_id: z.string().uuid('Serviço é obrigatório'),
  asset_id: z.string().uuid().optional().nullable(),
  name: z.string().min(1, 'Nome é obrigatório').max(255),
  frequency: z.enum(['weekly', 'biweekly', 'monthly', 'quarterly', 'semiannual', 'annual']),
  next_execution_date: z.string().date('Data é obrigatória'),
  is_active: z.boolean().default(true),
});

export type CreateMaintenancePlanInput = z.infer<typeof createMaintenancePlanSchema>;

// Update Maintenance Plan schema
export const updateMaintenancePlanSchema = createMaintenancePlanSchema.partial();

export type UpdateMaintenancePlanInput = z.infer<typeof updateMaintenancePlanSchema>;

/**
 * Calculate next execution date based on frequency
 * @param currentDate Base date to calculate from
 * @param frequency One of the MAINTENANCE_FREQUENCY values
 * @returns New date as ISO string
 */
export function calculateNextExecutionDate(currentDate: Date, frequency: string): string {
  const freqConfig = MAINTENANCE_FREQUENCY.find((f) => f.value === frequency);
  if (!freqConfig) {
    throw new Error(`Invalid frequency: ${frequency}`);
  }

  const nextDate = new Date(currentDate);
  nextDate.setDate(nextDate.getDate() + freqConfig.days);

  return nextDate.toISOString().split('T')[0];
}

/**
 * Get frequency label
 */
export function getFrequencyLabel(frequency: string): string {
  return MAINTENANCE_FREQUENCY.find((f) => f.value === frequency)?.label || frequency;
}

/**
 * Get frequency days
 */
export function getFrequencyDays(frequency: string): number {
  return MAINTENANCE_FREQUENCY.find((f) => f.value === frequency)?.days || 0;
}
