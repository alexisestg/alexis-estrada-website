# Actualizar la colección

La web y el organizador son independientes. No hay sincronización automática.

1. En el organizador selecciona las fichas o fotos que quieras preparar y pulsa Exportar selección JSON. Exportar no autoriza publicar: decide expresamente cuáles se harán públicas.
2. Guarda el JSON en `alexis_site/sources/` (privado, excluido de Git y del despliegue). Resuelve cualquier ambigüedad de identidad antes de importar.
3. Prepara únicamente las fotos aprobadas como derivados web en `assets/web/`. Aplica en la copia los recortes/giros aprobados, respetando el orden elegido y sin modificar originales. No copies rutas de Windows ni fotos apartadas por defecto. Revisa visualmente color, orientación y encuadre; añade variantes pequeñas/grandes al manifiesto `data/images.json`.
4. Crea en `sources/` un manifiesto de aprobación con `publicationApproved: true` y `works`: cada entrada incluye `selection_id` del exportado, `id` público estable (A01…A99), `slug`, `identityReviewed: true`, `projectIds` aprobados y `images` en orden con `image_id`, `file` (clave de images.json) y `alt`. La primera imagen será la portada. No inventar pertenencia a series. Las series nuevas requieren datos confirmados en site.json.
5. Ejecuta `node scripts/import-selection.mjs sources/export.json sources/approval.json`. Revisa `sources/import-preview.json`. El importador mantiene las obras anteriores y solo actualiza la selección explícita; no importa metadatos privados ni toda la colección.
6. Cuando la revisión sea correcta, añade `--apply`. Se conserva una copia previa local. Comprueba `npm test`, `npm run audit:repo`, `npm run build:pages` y `npm run audit:pages`, además de vista móvil y escritorio.
7. Revisa `git diff` y los archivos preparados para no incluir material privado. Haz commit y push a `main` del repositorio alexisestg/alexis-estrada-website. GitHub Actions publica exclusivamente `_site`; comprueba el workflow y la URL pública antes de dar la actualización por terminada.

La preparación de nuevas fotos y el manifiesto se hacen deliberadamente con Luna/Codex; no es un botón de publicación automática. Las imágenes ya públicas pueden actualizar su ficha sin volver a copiar todos los originales. Mantener los slugs preserva los enlaces compartidos.

Para volver a la versión anterior, revierte el commit web y vuelve a publicar. El organizador no cambia. El respaldo previo completo del repositorio está en Desktop/WEB_ARTISTICA_PUBLICACION_20261112/before-publication.bundle.
