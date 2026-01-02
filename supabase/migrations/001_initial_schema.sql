-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create organizations table
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  settings JSONB DEFAULT '{}',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create users table
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'supervisor', 'technician', 'client')),
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create services table
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  estimated_duration_hours DECIMAL(10, 2),
  default_price DECIMAL(12, 2),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create professionals table
CREATE TABLE professionals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  email TEXT NOT NULL,
  specialty TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create materials table
CREATE TABLE materials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  unit TEXT NOT NULL,
  category TEXT,
  current_stock DECIMAL(12, 2) DEFAULT 0 CHECK (current_stock >= 0),
  minimum_stock DECIMAL(12, 2) DEFAULT 0,
  unit_cost DECIMAL(12, 2),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create stock_movements table
CREATE TABLE stock_movements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES materials (id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('purchase', 'consumption', 'adjustment')),
  quantity DECIMAL(12, 2) NOT NULL,
  reference_id UUID,
  reference_type TEXT,
  notes TEXT,
  created_by UUID NOT NULL REFERENCES users (id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create clients table
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  document TEXT,
  email TEXT,
  phone TEXT,
  address JSONB,
  contact_person TEXT,
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create client_locations table
CREATE TABLE client_locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address JSONB,
  contact_person TEXT,
  contact_phone TEXT,
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create assets table
CREATE TABLE assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES client_locations (id) ON DELETE CASCADE,
  asset_type TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  serial_number TEXT,
  installation_date DATE,
  warranty_expiration DATE,
  specifications JSONB,
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create work_order_sequences table (for generating OS numbers)
CREATE TABLE work_order_sequences (
  organization_id UUID PRIMARY KEY REFERENCES organizations (id) ON DELETE CASCADE,
  current_year INTEGER NOT NULL,
  current_sequence INTEGER NOT NULL DEFAULT 0
);

-- Create work_orders table
CREATE TABLE work_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  wo_number TEXT NOT NULL UNIQUE,
  client_id UUID NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES client_locations (id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES services (id) ON DELETE CASCADE,
  asset_id UUID REFERENCES assets (id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'scheduled', 'in_progress', 'completed', 'cancelled')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  scheduled_date DATE,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  description TEXT,
  internal_notes TEXT,
  created_by UUID NOT NULL REFERENCES users (id) ON DELETE SET NULL,
  updated_by UUID NOT NULL REFERENCES users (id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create work_order_assignments table
CREATE TABLE work_order_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  work_order_id UUID NOT NULL REFERENCES work_orders (id) ON DELETE CASCADE,
  professional_id UUID NOT NULL REFERENCES professionals (id) ON DELETE CASCADE,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  assigned_by UUID NOT NULL REFERENCES users (id) ON DELETE SET NULL
);

-- Create work_order_materials table
CREATE TABLE work_order_materials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  work_order_id UUID NOT NULL REFERENCES work_orders (id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES materials (id) ON DELETE CASCADE,
  quantity_used DECIMAL(12, 2) NOT NULL,
  logged_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  logged_by UUID NOT NULL REFERENCES users (id) ON DELETE SET NULL
);

-- Create work_order_photos table
CREATE TABLE work_order_photos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  work_order_id UUID NOT NULL REFERENCES work_orders (id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  description TEXT,
  uploaded_by UUID NOT NULL REFERENCES users (id) ON DELETE SET NULL,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create work_order_checklists table
CREATE TABLE work_order_checklists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  work_order_id UUID NOT NULL REFERENCES work_orders (id) ON DELETE CASCADE,
  item TEXT NOT NULL,
  is_checked BOOLEAN DEFAULT false,
  checked_by UUID REFERENCES users (id) ON DELETE SET NULL,
  checked_at TIMESTAMP WITH TIME ZONE,
  order_index INTEGER NOT NULL
);

-- Create maintenance_plans table
CREATE TABLE maintenance_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
  location_id UUID REFERENCES client_locations (id) ON DELETE SET NULL,
  asset_id UUID REFERENCES assets (id) ON DELETE SET NULL,
  service_id UUID NOT NULL REFERENCES services (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  frequency TEXT NOT NULL CHECK (frequency IN ('weekly', 'biweekly', 'monthly', 'quarterly', 'semiannual', 'annual')),
  next_execution_date DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create suppliers table
CREATE TABLE suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  document TEXT,
  email TEXT,
  phone TEXT,
  address JSONB,
  contact_person TEXT,
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create purchase_orders table
CREATE TABLE purchase_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  po_number TEXT NOT NULL UNIQUE,
  supplier_id UUID NOT NULL REFERENCES suppliers (id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'received', 'cancelled')),
  ordered_date DATE NOT NULL,
  received_date DATE,
  notes TEXT,
  created_by UUID NOT NULL REFERENCES users (id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create purchase_order_items table
CREATE TABLE purchase_order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  purchase_order_id UUID NOT NULL REFERENCES purchase_orders (id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES materials (id) ON DELETE CASCADE,
  quantity DECIMAL(12, 2) NOT NULL,
  unit_price DECIMAL(12, 2) NOT NULL,
  received_quantity DECIMAL(12, 2) DEFAULT 0
);

-- Create audit_logs table
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  changes JSONB,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_users_organization_id ON users(organization_id);
CREATE INDEX idx_services_organization_id ON services(organization_id);
CREATE INDEX idx_professionals_organization_id ON professionals(organization_id);
CREATE INDEX idx_materials_organization_id ON materials(organization_id);
CREATE INDEX idx_clients_organization_id ON clients(organization_id);
CREATE INDEX idx_client_locations_client_id ON client_locations(client_id);
CREATE INDEX idx_assets_client_id ON assets(client_id);
CREATE INDEX idx_assets_location_id ON assets(location_id);
CREATE INDEX idx_work_orders_organization_id ON work_orders(organization_id);
CREATE INDEX idx_work_orders_client_id ON work_orders(client_id);
CREATE INDEX idx_work_orders_status ON work_orders(status);
CREATE INDEX idx_work_orders_wo_number ON work_orders(wo_number);
CREATE INDEX idx_work_order_assignments_work_order_id ON work_order_assignments(work_order_id);
CREATE INDEX idx_work_order_materials_work_order_id ON work_order_materials(work_order_id);
CREATE INDEX idx_work_order_photos_work_order_id ON work_order_photos(work_order_id);
CREATE INDEX idx_maintenance_plans_organization_id ON maintenance_plans(organization_id);
CREATE INDEX idx_purchase_orders_organization_id ON purchase_orders(organization_id);
CREATE INDEX idx_audit_logs_organization_id ON audit_logs(organization_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_order_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_order_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_order_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_order_checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view users in their organization"
  ON users FOR SELECT
  USING (organization_id = (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));

CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Only owners/admins can insert users"
  ON users FOR INSERT
  WITH CHECK (
    organization_id = (SELECT organization_id FROM users WHERE id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.role IN ('owner', 'admin')
    )
  );

-- RLS Policies for services table (similar for all org-scoped tables)
CREATE POLICY "Users can view services in their organization"
  ON services FOR SELECT
  USING (organization_id = (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));

CREATE POLICY "Admins/supervisors can insert services"
  ON services FOR INSERT
  WITH CHECK (
    organization_id = (SELECT organization_id FROM users WHERE id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.role IN ('owner', 'admin', 'supervisor')
    )
  );

CREATE POLICY "Admins/supervisors can update services"
  ON services FOR UPDATE
  USING (organization_id = (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ))
  WITH CHECK (
    organization_id = (SELECT organization_id FROM users WHERE id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.role IN ('owner', 'admin', 'supervisor')
    )
  );

-- RLS Policies for professionals
CREATE POLICY "Users can view professionals in their organization"
  ON professionals FOR SELECT
  USING (organization_id = (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));

CREATE POLICY "Admins can manage professionals"
  ON professionals FOR INSERT
  WITH CHECK (
    organization_id = (SELECT organization_id FROM users WHERE id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Admins can update professionals"
  ON professionals FOR UPDATE
  USING (organization_id = (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));

-- RLS Policies for materials
CREATE POLICY "Users can view materials in their organization"
  ON materials FOR SELECT
  USING (organization_id = (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));

CREATE POLICY "Admins/supervisors can manage materials"
  ON materials FOR INSERT
  WITH CHECK (
    organization_id = (SELECT organization_id FROM users WHERE id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.role IN ('owner', 'admin', 'supervisor')
    )
  );

-- RLS Policies for clients
CREATE POLICY "Users can view clients in their organization"
  ON clients FOR SELECT
  USING (organization_id = (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));

-- RLS Policies for client_locations
CREATE POLICY "Users can view client locations in their organization"
  ON client_locations FOR SELECT
  USING (organization_id = (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));

-- RLS Policies for assets
CREATE POLICY "Users can view assets in their organization"
  ON assets FOR SELECT
  USING (organization_id = (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));

-- RLS Policies for work_orders
CREATE POLICY "Users can view work orders in their organization"
  ON work_orders FOR SELECT
  USING (organization_id = (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));

CREATE POLICY "Technicians can only view their assigned orders"
  ON work_orders FOR SELECT
  USING (
    organization_id = (SELECT organization_id FROM users WHERE id = auth.uid())
    AND (
      (SELECT role FROM users WHERE id = auth.uid()) != 'technician'
      OR EXISTS (
        SELECT 1 FROM work_order_assignments woa
        WHERE woa.work_order_id = work_orders.id
        AND woa.professional_id IN (
          SELECT id FROM professionals WHERE user_id = auth.uid()
        )
      )
    )
  );

-- RLS Policies for work_order_assignments
CREATE POLICY "Users can view work order assignments in their organization"
  ON work_order_assignments FOR SELECT
  USING (
    work_order_id IN (
      SELECT id FROM work_orders
      WHERE organization_id = (SELECT organization_id FROM users WHERE id = auth.uid())
    )
  );

-- RLS Policies for work_order_materials
CREATE POLICY "Users can view work order materials in their organization"
  ON work_order_materials FOR SELECT
  USING (
    work_order_id IN (
      SELECT id FROM work_orders
      WHERE organization_id = (SELECT organization_id FROM users WHERE id = auth.uid())
    )
  );

-- RLS Policies for audit_logs
CREATE POLICY "Admins can view audit logs in their organization"
  ON audit_logs FOR SELECT
  USING (
    organization_id = (SELECT organization_id FROM users WHERE id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.role IN ('owner', 'admin')
    )
  );

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to generate work order number
CREATE OR REPLACE FUNCTION generate_wo_number(p_organization_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_year INTEGER := EXTRACT(YEAR FROM NOW());
  v_sequence INTEGER;
  v_wo_number TEXT;
BEGIN
  INSERT INTO work_order_sequences (organization_id, current_year, current_sequence)
  VALUES (p_organization_id, v_year, 1)
  ON CONFLICT (organization_id) DO UPDATE
  SET current_sequence = CASE
    WHEN work_order_sequences.current_year = v_year
    THEN work_order_sequences.current_sequence + 1
    ELSE 1
  END,
  current_year = v_year
  RETURNING current_sequence INTO v_sequence;

  v_wo_number := 'OS-' || v_year || '-' || LPAD(v_sequence::TEXT, 3, '0');
  RETURN v_wo_number;
END;
$$ LANGUAGE plpgsql;

-- Function to generate purchase order number
CREATE OR REPLACE FUNCTION generate_po_number(p_organization_id UUID)
RETURNS TEXT AS $$
BEGIN
  RETURN 'OC-' || TO_CHAR(NOW(), 'YYYY') || '-' ||
         LPAD((
           SELECT COUNT(*) + 1 FROM purchase_orders
           WHERE organization_id = p_organization_id
           AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM NOW())
         )::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- Function to log audit events
CREATE OR REPLACE FUNCTION log_audit(
  p_user_id UUID,
  p_organization_id UUID,
  p_action TEXT,
  p_entity_type TEXT,
  p_entity_id UUID,
  p_changes JSONB DEFAULT NULL,
  p_ip_address TEXT DEFAULT NULL
)
RETURNS void AS $$
BEGIN
  INSERT INTO audit_logs (user_id, organization_id, action, entity_type, entity_id, changes, ip_address)
  VALUES (p_user_id, p_organization_id, p_action, p_entity_type, p_entity_id, p_changes, p_ip_address);
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- SEED DATA (opcional - para desenvolvimento)
-- ============================================================================

-- Note: Execute este bloco separadamente em desenvolvimento se necessário
/*
-- Seed organizations
INSERT INTO organizations (name, slug) VALUES ('Demo Company', 'demo-company');

-- Seed users (requer auth.users criados)
-- INSERT INTO users (id, organization_id, email, full_name, role) VALUES ...

-- Seed services
-- INSERT INTO services (organization_id, name, description, category) VALUES ...
*/
