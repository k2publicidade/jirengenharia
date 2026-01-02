import { z } from 'zod';

export const createServiceSchema = z.object({
  name: z.string()
    .min(2, 'Nome deve ter no mínimo 2 caracteres')
    .max(100, 'Nome deve ter no máximo 100 caracteres'),
  description: z.string()
    .max(500, 'Descrição deve ter no máximo 500 caracteres')
    .optional()
    .nullable(),
  category: z.string()
    .min(1, 'Categoria é obrigatória'),
  estimated_duration_hours: z.coerce.number()
    .positive('Duração deve ser maior que 0')
    .optional()
    .nullable(),
  default_price: z.coerce.number()
    .positive('Preço deve ser maior que 0')
    .optional()
    .nullable(),
  is_active: z.boolean().default(true),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;

export const updateServiceSchema = createServiceSchema.partial().extend({
  id: z.string().uuid('ID inválido'),
});

export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;

// Service categories
export const SERVICE_CATEGORIES = [
  { value: 'instalação', label: 'Instalação' },
  { value: 'manutenção preventiva', label: 'Manutenção Preventiva' },
  { value: 'manutenção corretiva', label: 'Manutenção Corretiva' },
  { value: 'outro', label: 'Outro' },
] as const;
