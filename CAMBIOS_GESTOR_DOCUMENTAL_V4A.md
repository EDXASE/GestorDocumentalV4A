# GestorDocumentalV4A

- Corrige guardado de asignaciones cuando la columna `can_facturas` aún no está aplicada en Supabase, con compatibilidad local y reintento sin romper el flujo.
- Habilita Facturas para el rol Procesador.
- Permite aprobar o rechazar facturas con comentario del procesador.
- Muestra el historial y detalle de facturas en Seguimiento Documental.
- Elimina definitivamente las facturas de demostración.
- Conserva todos los archivos de la versión anterior.

> Para persistencia completa entre dispositivos, ejecutar la migración `20260717010000_add_facturas_to_assignments.sql` en Supabase.
