# GestorDocumentalV3A

Cambios aplicados sin eliminar archivos originales:

- Facturas integradas en Mis Documentos.
- Facturas integradas en Seguimiento Documental.
- Facturas integradas en Descargas Masivas y sus filtros.
- Sección Facturas añadida a las asignaciones por sucursal/procesador.
- Migración nueva para `can_facturas` y tipo documental `FACTURA`.
- Los PDF de facturas locales se descargan desde IndexedDB.

## Importante
Ejecutar la migración `20260717010000_add_facturas_to_assignments.sql` en Supabase antes de usar el nuevo selector de Facturas en Asignaciones.
