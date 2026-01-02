// Tipos gerados do Supabase
export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_at: string;
          settings: Record<string, any> | null;
        };
        Insert: Omit<Database["public"]["Tables"]["organizations"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["organizations"]["Insert"]>;
      };
      users: {
        Row: {
          id: string;
          organization_id: string;
          email: string;
          full_name: string;
          role: "owner" | "admin" | "supervisor" | "technician" | "client";
          avatar_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["users"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["users"]["Insert"]>;
      };
      services: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          description: string | null;
          category: string;
          estimated_duration_hours: number | null;
          default_price: number | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["services"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["services"]["Insert"]>;
      };
      professionals: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string | null;
          full_name: string;
          phone: string | null;
          email: string;
          specialty: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["professionals"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["professionals"]["Insert"]>;
      };
      materials: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          description: string | null;
          unit: string;
          category: string | null;
          current_stock: number;
          minimum_stock: number;
          unit_cost: number | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["materials"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["materials"]["Insert"]>;
      };
      clients: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          document: string | null;
          email: string | null;
          phone: string | null;
          address: Record<string, any> | null;
          contact_person: string | null;
          notes: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["clients"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["clients"]["Insert"]>;
      };
      client_locations: {
        Row: {
          id: string;
          organization_id: string;
          client_id: string;
          name: string;
          address: Record<string, any> | null;
          contact_person: string | null;
          contact_phone: string | null;
          notes: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["client_locations"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["client_locations"]["Insert"]>;
      };
      assets: {
        Row: {
          id: string;
          organization_id: string;
          client_id: string;
          location_id: string;
          asset_type: string;
          brand: string | null;
          model: string | null;
          serial_number: string | null;
          installation_date: string | null;
          warranty_expiration: string | null;
          specifications: Record<string, any> | null;
          notes: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["assets"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["assets"]["Insert"]>;
      };
      work_orders: {
        Row: {
          id: string;
          organization_id: string;
          wo_number: string;
          client_id: string;
          location_id: string;
          service_id: string;
          asset_id: string | null;
          status: "created" | "scheduled" | "in_progress" | "completed" | "cancelled";
          priority: "low" | "medium" | "high" | "urgent";
          scheduled_date: string | null;
          started_at: string | null;
          completed_at: string | null;
          description: string | null;
          internal_notes: string | null;
          created_by: string;
          updated_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["work_orders"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["work_orders"]["Insert"]>;
      };
      work_order_assignments: {
        Row: {
          id: string;
          work_order_id: string;
          professional_id: string;
          assigned_at: string;
          assigned_by: string;
        };
        Insert: Omit<Database["public"]["Tables"]["work_order_assignments"]["Row"], "id">;
        Update: Partial<Database["public"]["Tables"]["work_order_assignments"]["Insert"]>;
      };
      work_order_materials: {
        Row: {
          id: string;
          work_order_id: string;
          material_id: string;
          quantity_used: number;
          logged_at: string;
          logged_by: string;
        };
        Insert: Omit<Database["public"]["Tables"]["work_order_materials"]["Row"], "id">;
        Update: Partial<Database["public"]["Tables"]["work_order_materials"]["Insert"]>;
      };
      work_order_photos: {
        Row: {
          id: string;
          work_order_id: string;
          file_path: string;
          file_size: number;
          description: string | null;
          uploaded_by: string;
          uploaded_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["work_order_photos"]["Row"], "id">;
        Update: Partial<Database["public"]["Tables"]["work_order_photos"]["Insert"]>;
      };
      work_order_checklists: {
        Row: {
          id: string;
          work_order_id: string;
          item: string;
          is_checked: boolean;
          checked_by: string | null;
          checked_at: string | null;
          order_index: number;
        };
        Insert: Omit<Database["public"]["Tables"]["work_order_checklists"]["Row"], "id">;
        Update: Partial<Database["public"]["Tables"]["work_order_checklists"]["Insert"]>;
      };
      audit_logs: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          action: string;
          entity_type: string;
          entity_id: string;
          changes: Record<string, any> | null;
          ip_address: string | null;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["audit_logs"]["Row"], "id">;
        Update: never;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
