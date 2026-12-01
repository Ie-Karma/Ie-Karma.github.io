# Brota Estudio Floral

## Cambiar las fotografías

En config.js pega las URL de Instagram en publicaciones, entre comillas, separadas por comas. El orden de los enlaces es el orden del carrusel. Puedes añadir, mover o quitar posts y reels públicos. Cada enlace aporta la portada de una publicación. Los campos de contacto están en el mismo archivo.

## Publicación automática en GitHub Pages

1. Sube el contenido del ZIP a la raíz del repositorio en la rama main. Incluye la carpeta .github/workflows.
2. En Settings → Pages → Build and deployment, selecciona GitHub Actions. En Actions puedes lanzar «Publicar Brota» mediante Run workflow para la primera publicación.
3. Para cambiar el archivo floral, edita y guarda config.js en main. El flujo obtiene las portadas nuevas, reutiliza las anteriores y publica la web cuando todas están listas.

La extracción depende de la vista pública que sirve Instagram. Un post privado, eliminado, con inserción restringida o un bloqueo de red puede impedir la actualización. Si falla, la versión anterior sigue publicada. En Actions → Publicar Brota se indica el enlace que ha fallado. Puedes corregirlo o reintentar el flujo.

## Vista previa local

El ZIP trae las diez portadas actuales. Para verlas, abre index.html con doble clic, incluso sin conexión.

Para probar enlaces nuevos en Windows, con Node.js 22 o posterior instalado, abre «Vista previa.cmd» y deja su ventana abierta. Guarda config.js, espera al mensaje «Puedes recargar la web» y actualiza la pestaña. En macOS o Linux, ejecuta `node actualizar.mjs --vigilar` desde la carpeta y abre index.html. Para una sola actualización usa `node actualizar.mjs`.

El actualizador guarda las fotos y genera portadas.js. Solo config.js requiere edición. El visor de la publicación original necesita conexión.
