# Alexis Estrada · Colección artística

Sitio público: https://alexisestg.github.io/alexis-estrada-website/

Continúa el prototipo de octubre de 2026. Contiene Inicio, Obra, Series / proyectos, Sobre mí, CV y Contacto. Las páginas se generan desde `alexis_site/data`; las fotografías publicadas son derivados web, no originales.

## Desarrollo y publicación

```
cd alexis_site
npm test
npm run audit:repo
npm run build:pages
npm run audit:pages
npm start
```

GitHub Actions publica únicamente `alexis_site/_site` al hacer push a `main`. El workflow valida tests, enlaces y lista positiva del artefacto. El repositorio existente es público y utiliza GitHub Pages gratuito. No hay servicios de pago ni dependencia de que la laptop esté encendida.

Consultar [ACTUALIZAR_WEB.md](ACTUALIZAR_WEB.md) para incorporar selecciones del organizador. La publicación requiere revisión y push deliberados; no existe sincronización automática.

## Privacidad y conservación

`sources/`, `verification/`, raw, PDF, respaldos y variables privadas no se publican. El build no copia el árbol del proyecto: solo HTML, CSS, JavaScript, favicon y los derivados de imágenes de las obras visibles. No modifica el organizador ni los originales.

La selección inicial mantiene 15 obras que ya estaban públicamente disponibles. Nueve fichas se cotejaron visualmente con el organizador actual y se actualizaron con los metadatos confirmados. Cinco collages se relacionan con Struggle por su vínculo explícito. Los datos desconocidos se omiten. CERVEZAS y MOUNTAINS conservan su documentación pública previa, sin inventar fotografías o integrantes.

Se mantienen directivas `noindex` de la versión anterior. No son controles de acceso: el sitio es público. La indexación en buscadores puede decidirse por separado.

## Pruebas

Pruebas Node y auditorías de repositorio/artefacto. `scripts/editorial-ui-check.cjs` verifica el sitio en un navegador local aislado a 360, 390, 768 y 1280 px. La validación pública debe comprobar el commit, el workflow y la carga de imágenes después de cada despliegue.
