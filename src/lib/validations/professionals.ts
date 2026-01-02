import { z } from 'zod';

export const createProfessionalSchema = z.object({
  full_name: z.string()
    .min(2, 'Nome deve ter no mínimo 2 caracteres')
    .max(100, 'Nome deve ter no máximo 100 caracteres'),
  phone: z.string()
    .min(10, 'Telefone deve ter no mínimo 10 caracteres')
    .max(20, 'Telefone deve ter no máximo 20 caracteres'),
  email: z.string()
    .email('Email inválido'),
  specialty: z.string()
    .min(2, 'Especialidade é obrigatória')
    .max(100, 'Especialidade deve ter no máximo 100 caracteres'),
  is_active: z.boolean().default(true),
});

export type CreateProfessionalInput = z.infer<typeof createProfessionalSchema>;

export const updateProfessionalSchema = createProfessionalSchema.partial().extend({
  id: z.string().uuid('ID inválido'),
});

export type UpdateProfessionalInput = z.infer<typeof updateProfessionalSchema>;

// Professional specialties
export const PROFESSIONAL_SPECIALTIES = [
  { value: 'técnico HVAC', label: 'Técnico HVAC' },
  { value: 'eletricista', label: 'Eletricista' },
  { value: 'encanador', label: 'Encanador' },
  { value: 'soldador', label: 'Soldador' },
  { value: 'instalador', label: 'Instalador' },
  { value: 'manutentor', label: 'Manutentor' },
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'outro', label: 'Outro' },
] as const;
