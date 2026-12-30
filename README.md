# Parfum Society — sitio web

Sitio estático preparado para GitHub Pages, con tienda, carrito, checkout por WhatsApp y panel privado conectado a Supabase.

## Antes de publicarlo

1. Crea un repositorio GitHub nuevo llamado `parfum-society` (o el nombre que prefieras).
2. Sube todos los archivos y carpetas de este proyecto manteniendo la estructura.
3. Crea un proyecto Supabase NUEVO para Parfum Society.
4. En Supabase, abre **SQL Editor**, pega `supabase/schema.sql` y ejecútalo.
5. En Supabase > Project Settings > API, copia el Project URL y la Publishable key.
6. Pega esos valores en `assets/config.js`. Usa únicamente la Publishable key (o la antigua anon key), nunca la service_role/secret key.
7. Completa `WHATSAPP_NUMBER` con el número del negocio en formato internacional sin `+` ni espacios y `INSTAGRAM_URL` con el Instagram real.
8. En Supabase > Authentication > Users, crea las cuentas de Marco y Franco. Copia cada UUID y añádelo en `public.admin_users` usando el SQL comentado al final de `supabase/schema.sql`.
9. En GitHub: **Settings > Pages > Deploy from a branch > main > /(root) > Save**.
10. Espera la publicación y abre la URL que GitHub Pages muestre.

## URLs

- Tienda: `https://TU-USUARIO.github.io/TU-REPOSITORIO/`
- Panel privado: `https://TU-USUARIO.github.io/TU-REPOSITORIO/admin.html`

El panel no aparece en el menú de la tienda y requiere inicio de sesión de Supabase más pertenencia a `admin_users`. No compartas la URL del panel como si fuera una contraseña: la protección real está en Supabase y RLS.

## Cómo añadir perfumes

Inicia sesión en `admin.html` y abre **Productos**. Añade nombre, marca, precio, stock, tamaño, descripción y URL de imagen. La imagen debe estar alojada en una URL pública HTTPS. Puedes usar Supabase Storage más adelante para gestionar fotos directamente desde el panel.

## Estados y ventas

Los estados disponibles son `Pendiente`, `Entregado` y `Cancelado`. El resumen de ventas suma únicamente pedidos marcados como `Entregado`.

## Importante antes de recibir pedidos reales

Esta es una primera versión funcional de la interfaz, no una tienda lista para cobrar sin configuración. Configura y prueba Supabase, WhatsApp y permisos antes de anunciarla. En esta primera versión el precio y el detalle del pedido se envían desde el navegador; para producción conviene añadir una función de servidor que vuelva a validar precios y stock y cree pedido + líneas de forma atómica, además de descontar inventario con seguridad. No uses esta versión para procesar pagos en línea.
