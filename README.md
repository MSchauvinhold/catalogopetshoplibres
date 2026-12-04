# Libres Pet Shop — Tienda online (catálogo)

Página pública donde los clientes ven productos, arman un carrito y envían el pedido por WhatsApp (sin registrarse y sin
cobro online). Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase.

**Se administra desde el sistema del petshop** (`librespetshop`, módulo **Catálogo web**): ahí se elige qué productos se
publican, los destacados, las descripciones, el WhatsApp, el banner y si la tienda está activa. Esta app no tiene panel
propio ni guarda nada: lee la misma base de Supabase del sistema (mismos productos, precios, stock, fotos y precios de envío).

## Cómo se conecta con el sistema

```
Sistema (librespetshop)                               Tienda (este proyecto)
───────────────────────                               ──────────────────────
Inventario: productos (precio, stock, foto) ──┐
Configuración: precios de envío ──────────────┤──► catalogo_publico()  ──► portada (caché 30 s)
Catálogo web: publicación, ajustes ───────────┘──► catalogo_cotizar() ──► validar pedido ──► wa.me
        │
        └── al guardar ──► POST /api/revalidar (clave compartida) ──► la portada se actualiza al instante
```

- La tienda usa la clave **anon**: no puede leer ninguna tabla (ni costos, ni ventas, ni clientes). Solo ejecuta dos
  funciones de solo lectura, definidas en `librespetshop/supabase/migrations/20261125120000_catalogo_web.sql`:
  - `catalogo_publico()`: productos publicados y activos (sin costo ni SKU), ajustes públicos y precios de envío.
  - `catalogo_cotizar(items, zona)`: valida un carrito contra **precio y stock reales** y suma el envío configurado.
- La tienda **nunca escribe stock ni crea ventas**. El pedido llega por WhatsApp como *pendiente de confirmación*; la
  venta se carga en la Caja del sistema cuando el comercio la confirma.
- Antes de abrir WhatsApp, el servidor vuelve a validar precio, stock y envío, y arma el mensaje con esos valores: lo que
  mande el navegador (precios, totales) se ignora.

## Puesta en marcha

1. La base ya tiene que tener la migración del catálogo (es parte del sistema: `librespetshop/supabase/migrations`).
2. Copiá `.env.example` a `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`: los mismos del sistema. **Nunca** la `service_role`.
   - `CATALOGO_REVALIDAR_SECRETO`: la misma clave que en el sistema (para que los cambios se vean al instante).
   - `NEXT_PUBLIC_SITE_URL`: la dirección pública (cuando tengas el dominio).
3. `npm install` y `npm run dev` → http://localhost:3010
4. En el sistema, **Catálogo web**: publicá productos, cargá el WhatsApp y activá la tienda (nace en pausa).

## Rutas

| Ruta | Qué hace |
|---|---|
| `/` | Tienda: banner, categorías, más vendidos, destacados, catálogo con búsqueda, filtros y orden. Carrito (guardado en el navegador) y checkout. |
| `GET /api/catalogo` | Catálogo fresco (sin caché). Se usa cuando cambian precios o stock durante una compra. |
| `POST /api/pedido/cotizar` | Valida carrito + zona contra la base. No guarda nada. |
| `POST /api/pedido` | Valida datos del cliente, revalida carrito y envío, y devuelve el enlace `wa.me` con el mensaje. |
| `POST /api/revalidar` | Solo con la clave compartida: el sistema avisa que algo cambió y la portada se regenera. |

## Reglas

| Regla | Dónde |
|---|---|
| Solo se ven productos publicados **y** activos en el inventario **y** con precio > 0 | `catalogo_publico()` |
| *Disponible* / *Últimas unidades* (quedan N o menos; N por producto o general) / *Sin stock* (menos de 1 unidad, misma tolerancia que `crear_pedido`) | `catalogo_publico()` |
| Sin stock: se ve pero no se puede agregar; el servidor también lo rechaza | tarjeta + `catalogo_cotizar()` |
| Envío Centro = `delivery_centro`, Barrio = `delivery_barrios` (Configuración del sistema). Si falta, esa zona no se ofrece y no se inventa un costo | `catalogo_cotizar()` |
| Si cambia stock o precio durante la compra, se ajusta el carrito y se avisa | checkout |
| Plata en centavos enteros (sin errores de redondeo) | `src/lib/dinero.ts` |
| Texto del cliente sin caracteres de control/invisibles y con largo máximo | `src/lib/texto.ts`, `src/lib/pedido.ts` |
| Límite de pedidos por IP (en memoria) | `src/lib/limite.ts` |

## Pruebas

```bash
npm test     # lógica: totales, carrito, validaciones, filtros y mensaje de WhatsApp
npm run lint
npm run build
```

Las pruebas de la base (funciones, permisos del rol anónimo, que el sistema siga funcionando) están en el sistema:
`librespetshop/tests/sql/catalogo-web.mjs`.

### Probar sin tocar la base real

```bash
npm run dev:simulado   # tienda en :3010 + Supabase simulado en :54329 con datos de prueba
```

El simulador levanta en memoria el esquema real del sistema (`../librespetshop/supabase/migrations`, o la ruta en
`INVENTARIO_MIGRACIONES`) y responde como la API de Supabase con el rol `anon`.

## Producción

- Dominio sugerido: la tienda en **petshoplibres.com.ar** y el sistema en un subdominio (ej. `sistema.petshoplibres.com.ar`).
- Vercel: un proyecto para cada repositorio.
  - **Tienda:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `CATALOGO_REVALIDAR_SECRETO`.
  - **Sistema:** además de sus variables, `CATALOGO_URL` (la dirección de la tienda) y el mismo `CATALOGO_REVALIDAR_SECRETO`.
- Las variables `NEXT_PUBLIC_*` se fijan al construir: si cambian, hay que volver a desplegar.
