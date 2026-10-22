🌐 [English](README.md) · **Español**

# Kiosko System

[![CI](https://github.com/Mrcipo/KIOSKO-SISTEM/actions/workflows/ci.yml/badge.svg)](https://github.com/Mrcipo/KIOSKO-SISTEM/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-003B57?logo=sqlite&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Estado](https://img.shields.io/badge/estado-beta-orange)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Sistema integral de ventas, tienda online, punto de venta e inventario para kioskos y pequeños comercios.

## Problema Que Resuelve

Muchos kioskos y negocios de mostrador todavía administran ventas, stock y pedidos con una mezcla de cuadernos, planillas, mensajes de WhatsApp y memoria operativa. Ese esquema funciona al principio, pero se vuelve frágil cuando crece el catálogo, aumenta el movimiento diario o se incorporan pedidos online.

Los problemas más comunes son:

- Stock desactualizado después de ventas, cancelaciones o ajustes manuales.
- Dificultad para saber qué productos están en estado crítico.
- Ventas de mostrador lentas cuando hay muchos productos.
- Falta de historial claro de pedidos y movimientos.
- Catálogo online separado de la operación real del local.
- Poca visibilidad de métricas comerciales básicas.
- Dependencia de tareas manuales para controlar caja, inventario y reposición.

Kiosko System propone una solución unificada para operar un kiosko desde una sola plataforma: vender en mostrador, publicar productos en tienda, gestionar pedidos, controlar stock y revisar métricas.

## La Solución

Kiosko System centraliza las operaciones principales de un kiosko en una aplicación web moderna, responsive y pensada para uso real en mostrador.

El sistema incluye:

- Un panel administrativo para productos, pedidos, stock, usuarios y métricas.
- Un POS rápido para ventas de mostrador.
- Una tienda pública para que clientes puedan comprar online.
- Control de stock conectado a ventas y cancelaciones.
- Gestión de productos activos e inactivos.
- Gestión de categorías.
- Historial de movimientos de inventario.
- Exportación de pedidos para análisis externo.
- Configuración básica del negocio, IVA y nombre comercial.

Está desarrollado para una prueba piloto o fase beta en un local real. No busca ser todavía un SaaS multi-tenant, sino una base sólida para validar operación, experiencia y necesidades comerciales antes de escalar.

## Estado Del Proyecto

El sistema se encuentra en fase beta/piloto.

Está preparado para:

- Demo comercial.
- Prueba interna en un local.
- Piloto controlado con mantenimiento técnico.
- Validación de mercado.

Todavía no está pensado como SaaS completo. En una etapa posterior podría evolucionar con:

- Recuperación de claves con `/forgot-password`.
- Almacenamiento de imágenes y archivos en la nube con AWS S3.
- Servidor SMTP real para emails transaccionales.
- Facturación electrónica.
- Multi-sucursal o multi-tenant.
- Monitoreo productivo y observabilidad avanzada.

## Funcionalidades

### Punto De Venta

El POS está diseñado para uso rápido en mostrador.

Incluye:

- Buscador prominente por nombre o código.
- Campo preparado para escáner o carga manual de código.
- Filtros por categoría.
- Grilla compacta de productos.
- Carrito fijo con cantidades, eliminación y total.
- Atajos de teclado:
  - `/` enfoca búsqueda.
  - `F2` enfoca código.
  - `F9` inicia o confirma cobro.
  - `Esc` cierra o limpia estados.
- Confirmación profesional de venta.
- Comprobante/resumen posterior.
- Impresión con `window.print()`.
- Descuento manual.
- Cálculo visual de subtotal, IVA y total.

### Tienda Cliente

La tienda pública permite que clientes vean productos y realicen pedidos.

Incluye:

- Catálogo responsive.
- Cards de producto con estado de stock.
- Filtros y búsqueda.
- Carrito drawer.
- Checkout.
- Historial de pedidos del cliente.
- Estados de pedido.
- Experiencia mobile-first.

### Gestión De Productos

El panel de productos permite administrar el catálogo operativo.

Incluye:

- Crear y editar productos.
- Precio, stock, stock mínimo, descripción e imagen.
- Filtros por categoría, stock y estado.
- Productos activos e inactivos.
- Reactivación de productos desactivados.
- Preview de imagen.
- Upload local de imágenes para piloto.
- Validaciones frontend y backend.

### Gestión De Categorías

El sistema permite administrar categorías del catálogo.

Incluye:

- Crear categorías.
- Editar nombre y descripción.
- Desactivar categorías.
- Reactivar categorías.
- Conteo de productos por categoría.
- Uso compartido entre tienda, POS y administración.

### Inventario Y Stock

El módulo de inventario permite controlar movimientos y criticidad.

Incluye:

- Ajustes de stock.
- Entradas.
- Salidas.
- Ajustes exactos.
- Vista de stock bajo.
- Historial de movimientos.
- Filtros por tipo.
- Preview del stock resultante.
- Confirmación para movimientos sensibles.
- Restauración automática de stock al cancelar pedidos.

### Pedidos Admin

La administración de pedidos permite controlar el ciclo operativo.

Incluye:

- Filtros por estado.
- Filtros por fecha.
- Filtros por método de pago.
- Búsqueda por cliente, email o ID.
- Paginación.
- Detalle de pedido.
- Timeline de estado.
- Cambio de estado con reglas válidas.
- Confirmación para completar o cancelar.
- Exportación CSV.

### Usuarios

El panel de usuarios permite gestionar cuentas del sistema.

Incluye:

- Lista de usuarios.
- Roles de admin y cliente.
- Estado activo/inactivo.
- Activar o desactivar usuarios.
- Protección para que un admin no se desactive a sí mismo.

### Dashboard Ejecutivo

El dashboard resume el estado del negocio.

Incluye:

- KPIs comerciales.
- Métricas de ventas.
- Pedidos.
- Productos más vendidos.
- Alertas de stock bajo.
- Gráficos.
- Estados de carga y error.

### Seguridad

El backend incorpora medidas mínimas necesarias para una beta controlada.

Incluye:

- JWT obligatorio por variable de entorno.
- Sin secret hardcodeado.
- Password hashing con bcrypt.
- Rutas protegidas por autenticación y rol admin.
- Rate limiting básico en endpoints de autenticación.
- CORS configurable por entorno.
- Validación de contraseña fuerte.
- Queries parametrizadas.

### Operación

El sistema incluye herramientas básicas para operar una prueba piloto.

Incluye:

- Backup de SQLite con `npm run backup`.
- Variables de entorno documentadas.
- Logging básico de eventos importantes.
- Configuración pública del negocio vía `/api/config`.
- Nombre del negocio configurable.
- IVA configurable.

## Arquitectura

```mermaid
flowchart LR
    subgraph Frontend [React + Vite]
        POS[POS mostrador]
        ADM[Panel admin<br/>productos · stock · pedidos · usuarios · dashboard]
        STORE[Tienda pública<br/>catálogo · carrito · checkout]
    end
    POS & ADM & STORE -->|Axios + JWT| API[API Express<br/>/api/auth · products · orders · stock · metrics]
    API --> DB[(SQLite<br/>better-sqlite3)]
    API --> UP[/uploads/ imágenes/]
    DB -.->|npm run backup| BK[/backups/]
```

### Frontend

Aplicación React con Vite.

Tecnologías principales:

- React 18.
- React Router.
- Tailwind CSS.
- Axios.
- Recharts.
- Vitest.
- React Testing Library.

Estructura destacada:

- `frontend/src/pages`: pantallas administrativas.
- `frontend/src/store`: tienda cliente.
- `frontend/src/context`: autenticación, carrito, toasts y configuración.
- `frontend/src/components/ui`: componentes reutilizables.

### Backend

API Node.js con Express y SQLite.

Tecnologías principales:

- Express.
- better-sqlite3.
- JWT.
- bcryptjs.
- multer.
- node:test.

Estructura destacada:

- `backend/src/routes`: rutas de auth, productos, pedidos, stock y métricas.
- `backend/src/database`: conexión e inicialización de SQLite.
- `backend/src/middleware`: auth y rate limiting.
- `backend/scripts/backup.js`: backup local de base de datos.

## Variables De Entorno

Tomar como referencia `.env.example`.

Variables principales:

```env
JWT_SECRET=change-me-with-a-long-random-secret
ADMIN_EMAIL=admin@kiosko.com
ADMIN_PASSWORD=
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
BUSINESS_NAME=Kiosko System
BUSINESS_TAX_ID=
IVA_RATE=0.19
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
MAIL_FROM=
```

`JWT_SECRET` es obligatorio para iniciar el backend. El backend lee el `.env` desde la carpeta `backend/`
(`cp .env.example backend/.env`).

Al iniciar por primera vez se crea un usuario administrador. Por defecto es `admin@kiosko.com` /
`admin123`, pensado solo para demo: para un piloto real definí `ADMIN_EMAIL` y `ADMIN_PASSWORD` antes del
primer arranque.

Las variables SMTP están previstas para una integración futura. En esta fase beta el envío de emails no debe bloquear ventas ni pedidos.

## Instalación Y Uso Local

### Backend

```bash
cp .env.example backend/.env    # completar JWT_SECRET
cd backend
npm install
npm run dev
```

Servidor por defecto:

```txt
http://localhost:3001
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Aplicación por defecto:

```txt
http://localhost:5173
```

## Scripts Útiles

Backend:

```bash
npm test
npm run backup
npm run dev
npm start
```

Frontend:

```bash
npm test
npm run test:watch
npm run test:coverage
npm run build
npm run dev
```

## Tests

- Backend: 9 tests de integración con `node:test` que levantan la API sobre una base SQLite temporal
  (registro y login, permisos de admin, alta de productos y ajustes de stock, pedidos que descuentan y
  restauran stock, métricas, rate limiting).
- Frontend: 12 tests con Vitest + React Testing Library (contextos de auth y carrito, catálogo, checkout,
  POS, administración de productos y usuarios, guards de rutas).

El CI corre ambas suites y el build de producción del frontend en cada push.

## Alcance De La Beta

Esta versión busca validar:

- Si el flujo POS es cómodo para mostrador.
- Si la tienda online se integra correctamente con el stock real.
- Si el panel administrativo cubre la operación diaria.
- Si las métricas ayudan a tomar decisiones.
- Si el modelo de inventario es suficiente para un local.

No busca resolver todavía:

- Multiempresa o multi-sucursal.
- Recuperación de contraseña.
- Almacenamiento cloud.
- SMTP productivo.
- Facturación electrónica.
- Pagos online reales.
- Auditoría avanzada.

## Próximos Pasos Para SaaS

Para evolucionar el sistema hacia un SaaS comercial, los siguientes pasos recomendados son:

1. Agregar recuperación de claves con `/forgot-password`.
2. Implementar almacenamiento cloud con AWS S3 para imágenes y comprobantes.
3. Conectar un servidor SMTP real para emails de confirmación y recuperación.
4. Agregar multi-tenant para separar datos por negocio.
5. Incorporar roles y permisos más granulares.
6. Agregar facturación electrónica según normativa local.
7. Implementar monitoreo, logs persistentes y alertas.
8. Crear procesos automáticos de backup y restore.
9. Incorporar pagos online.
10. Preparar despliegue productivo con HTTPS, dominio y CI/CD.

## Conclusión

Kiosko System es una base sólida para una prueba piloto real: integra ventas de mostrador, tienda online, inventario, pedidos, productos, usuarios y métricas en una sola herramienta.

La solución apunta a ordenar la operación diaria de un kiosko y reducir errores manuales, especialmente en stock, ventas y seguimiento de pedidos. La fase actual permite validar el producto con usuarios reales antes de invertir en capacidades SaaS más complejas.

## Licencia

Publicado bajo la [Licencia MIT](LICENSE).
