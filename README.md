# Culturiside AI Studio

MVP full-stack en español para gestionar proyectos audiovisuales, guiones versionados, revisiones humanas, calendario editorial, agentes configurables y auditoría.

## Alcance de la fase 1

- **Cuentas privadas:** correo y contraseña, Google y Lovable. Cada usuario solo puede leer y modificar sus propios datos.
- **Panel:** indicadores calculados a partir de proyectos, versiones y eventos guardados.
- **Proyectos:** creación, edición, eliminación, búsqueda y filtros.
- **Guiones:** editor, fuentes por versión, historial y creación de nuevas versiones.
- **Revisiones:** borrador → en revisión → cambios solicitados o aprobado. La aprobación guarda usuario, fecha y versión.
- **Calendario:** vistas de mes y lista; eventos editables vinculados a proyectos y guiones.
- **Agentes:** siete roles configurables, instrucciones, estados y tareas. No ejecutan IA ni afirman generar contenido.
- **Auditoría:** registro automático de altas, cambios y eliminaciones, con búsqueda y filtros.
- **Demo opcional:** se carga solo mediante acción explícita, se etiqueta como `DEMO` y puede eliminarse por separado.

No hay publicaciones automáticas, credenciales de YouTube/TikTok ni integraciones de generación de contenido en esta fase.

## Configuración

1. Instala dependencias con `bun install`.
2. Lovable Cloud ya proporciona la base de datos y la autenticación. El archivo `.env` contiene únicamente la configuración pública necesaria para conectar el cliente; no añadas claves privadas.
3. Ejecuta `bun run dev` para desarrollo y `bun run test` para las pruebas.
4. El esquema se aplica mediante las migraciones gestionadas de Lovable Cloud. No edites manualmente los archivos generados.

## Reglas de seguridad editorial

- Las políticas de acceso limitan cada tabla al propietario autenticado.
- Las funciones de servidor vuelven a comprobar la sesión; la protección de las páginas no sustituye a esas comprobaciones.
- Solo una versión `in_review` puede aprobarse o marcarse como `changes_requested`.
- La aprobación se ejecuta mediante una función de base de datos que bloquea la versión durante la operación y registra la decisión.
- El cliente no puede insertar aprobaciones ni modificar directamente el estado de una versión.
- Editar un guion crea una versión `draft`; nunca hereda la aprobación de una versión anterior.

## Próximos pasos sugeridos

1. Conectar proveedores de IA mediante Lovable AI Gateway y registrar ejecuciones reales, proveedor, modelo, coste y resultado.
2. Añadir equipos y roles si varias personas deben revisar el mismo proyecto.
3. Incorporar almacenamiento de archivos y fuentes documentales.
4. Añadir comentarios por fragmento y comparación visual entre versiones.
5. Integrar publicación externa solo después de definir permisos, credenciales y una aprobación final específica.
