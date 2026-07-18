-- Añade Facturas al control de secciones por asignación.
ALTER TABLE branch_processor_assignments
  ADD COLUMN IF NOT EXISTS can_facturas boolean NOT NULL DEFAULT true;

INSERT INTO document_types (code, name, description) VALUES
  ('FACTURA', 'Factura', 'Facturas de proveedores')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;
