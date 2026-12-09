# Propuestas para clientes

Cada proyecto vive en `volc4n.com/propuestas/<proyecto>` y es solo una carpeta con un archivo de datos y sus imágenes. El visor (`visor.html`) es el mismo para todos.

## Proyecto nuevo

1. Copia la carpeta `_plantilla` y ponle el nombre que irá en el link, en minúsculas y sin espacios (por ejemplo `buen-salvaje`).
2. Edita `proyecto.json`: título, cliente, una línea de descripción y tu correo.
3. Mete las imágenes en `img/`. Sirven JPG, PNG, WEBP o video MP4. Para pósters, exporta a 1080 px de ancho en JPG al 85 %.
4. Sube los cambios a `main`. El link queda en `volc4n.com/propuestas/buen-salvaje`.

## Nueva entrega

Agrega un bloque al principio de `"rondas"` con su fecha (`AAAA-MM-DD`). El visor las ordena solas por fecha, abre siempre la más reciente y marca esa como "Última". Las anteriores se quedan en el índice de la izquierda para que el cliente compare.

```json
{
  "id": "poster-2",
  "fecha": "2026-12-16",
  "titulo": "Póster · segunda ronda",
  "nota": "Ajustes después de los comentarios del 12 de diciembre.",
  "piezas": [
    { "id": "A", "titulo": "Hoja de contactos, versión 2", "imagenes": ["img/2026-12-16-a.jpg"] }
  ]
}
```

1. `id` de la ronda: corto y sin espacios. Sirve como link directo: `volc4n.com/propuestas/dramatismo#poster-2`.
2. `id` de la pieza: la letra que verá el cliente (A, B, C…).
3. `imagenes`: si pones varias, el cliente las recorre en la vista completa (por ejemplo póster + detalle).
4. `"oculta": true` en una ronda la esconde sin borrarla.
5. `ancho_min` (en el proyecto o en una ronda) cambia el tamaño de las tarjetas: 320 para pósters, 480 o más para intertítulos 16:9.

## Contraseña (opcional)

Pon en `contrasena_sha256` el SHA-256 de la contraseña. En la Terminal: `printf 'micontraseña' | shasum -a 256`. Déjalo vacío para que entre cualquiera con el link. Es una cortina, no candado: las imágenes siguen teniendo dirección pública.

## Comentarios del cliente

El cliente marca "Me gusta", "No va" o escribe un comentario en cada pieza; se guarda en su navegador hasta que pulsa "Enviar comentarios". Te llega un correo a `andrea@volc4n.com` (mismo SMTP que el formulario de cotización). Si el envío falla, se le ofrece mandarlo por correo con el texto ya escrito.

Las páginas de `/propuestas` no aparecen en buscadores (`noindex`).
