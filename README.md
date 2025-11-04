# 🎟️ Event Ticketing Platform

Una plataforma completa de venta de tickets para eventos construida con **Encore.ts**, siguiendo una arquitectura de microservicios orientada a eventos.

## 📋 Tabla de Contenidos

- [Características](#-características)
- [Arquitectura](#-arquitectura)
- [Servicios](#-servicios)
- [Tecnologías](#-tecnologías)
- [Instalación](#-instalación)
- [Uso](#-uso)
- [API Endpoints](#-api-endpoints)
- [Eventos Pub/Sub](#-eventos-pubsub)

## ✨ Características

- 🔐 **Autenticación y autorización** con roles (Admin, Organizer, User)
- 🎭 **Gestión de eventos** completa (CRUD)
- 🎫 **Sistema de tickets** con tipos, precios y disponibilidad
- 🛒 **Sistema de órdenes** con proceso de pago
- 📧 **Notificaciones automáticas** por email
- 🔄 **Arquitectura orientada a eventos** con Pub/Sub
- 💾 **Bases de datos PostgreSQL** por servicio
- 🚀 **API REST** bien documentada

## 🏗️ Arquitectura

Esta aplicación utiliza una **arquitectura de microservicios orientada a eventos**:

```
┌─────────────┐     ┌─────────────┐      ┌─────────────┐
│    Auth     │     │   Events    │      │   Tickets   │
│  Service    │     │  Service    │      │  Service    │
└──────┬──────┘     └──────┬──────┘      └──────┬──────┘
       │                   │                    │
       └───────────────────┴────────────────────┘
                           │
                    ┌──────▼──────┐
                    │   Pub/Sub   │
                    │   Topics    │
                    └──────┬──────┘
                           │
       ┌───────────────────┴────────────────────┐
       │                   │                    │
┌──────▼──────┐     ┌──────▼──────┐     
│   Orders    │     │Notifications│     
│  Service    │     │  Service    │     
└─────────────┘     └─────────────┘     
```

### Ventajas de esta arquitectura:

- ✅ **Escalabilidad independiente** de cada servicio
- ✅ **Desacoplamiento** entre servicios mediante Pub/Sub
- ✅ **Resiliencia** - si un servicio falla, otros continúan
- ✅ **Desarrollo paralelo** por equipos
- ✅ **Deploy independiente** de cada servicio

## 🔧 Servicios

### 1. **Auth Service** (`/auth`)

Maneja autenticación, autorización y gestión de usuarios.

**Características:**
- Registro y login de usuarios
- Roles: `ADMIN`, `ORGANIZER`, `USER`
- JWT tokens para autenticación
- Gestión de perfiles de usuario

**Base de datos:** `auth`
- Tablas: `users`, `refresh_tokens`

### 2. **Events Service** (`/events`)

Gestión completa de eventos.

**Características:**
- CRUD de eventos
- Categorías: Conference, Concert, Workshop, Sports, Theater, Other
- Estados: Draft, Published, Cancelled, Completed
- Búsqueda por ciudad, categoría, estado
- Gestión por organizadores

**Base de datos:** `events`
- Tabla: `events`

### 3. **Tickets Service** (`/tickets`)

Gestión de tipos de tickets e inventario.

**Características:**
- Tipos de tickets con precios y cantidades
- Control de disponibilidad en tiempo real
- Reserva temporal de tickets
- Validación de tickets (QR codes)
- Gestión de periodos de venta

**Base de datos:** `tickets`
- Tablas: `ticket_types`, `tickets`

### 4. **Orders Service** (`/orders`)

Proceso de compra y gestión de órdenes.

**Características:**
- Creación de órdenes con múltiples items
- Estados: Pending, Confirmed, Cancelled, Refunded
- Proceso de pago
- Historial de órdenes por usuario
- Vista de órdenes por evento (organizadores)

**Base de datos:** `orders`
- Tablas: `orders`, `order_items`

### 5. **Notifications Service** (`/notifications`)

Sistema de notificaciones por email.

**Características:**
- Notificaciones automáticas por eventos
- Confirmación de órdenes
- Tickets por email
- Recordatorios de eventos
- Historial de notificaciones

**Base de datos:** `notifications`
- Tabla: `notifications`

## 🛠️ Tecnologías

- **Framework:** [Encore.ts](https://encore.dev)
- **Runtime:** Bun
- **Lenguaje:** TypeScript
- **Base de datos:** PostgreSQL
- **Mensajería:** Pub/Sub de Encore
- **Autenticación:** JWT
- **API:** REST

## 📦 Instalación

### Prerrequisitos

- [Encore CLI](https://encore.dev/docs/install)
- [Docker](https://docker.com) (para las bases de datos)

**Install Encore:**
- **macOS:** `brew install encoredev/tap/encore`
- **Linux:** `curl -L https://encore.dev/install.sh | bash`
- **Windows:** `iwr https://encore.dev/install.ps1 | iex`

### Pasos

1. **Clonar el repositorio**

```bash
git clone <repository-url>
cd event-ticket
```

2. **Instalar dependencias**

```bash
bun install
# o
npm install
```

3. **Ejecutar la aplicación**

```bash
encore run
```

La aplicación estará disponible en `http://localhost:4000`

El panel de desarrollo de Encore estará en `http://localhost:9400`

## 🚀 Uso

### Desarrollo Local

```bash
# Ejecutar en modo desarrollo con hot reload
encore run

# Ejecutar con debug
encore run --debug

# Ver logs
encore logs
```

### Base de Datos

```bash
# Conectar a una base de datos específica
encore db shell auth

# Ver string de conexión
encore db conn-uri auth

# Resetear base de datos (desarrollo)
encore db reset auth
```

### Local Development Dashboard

Mientras `encore run` está corriendo, abre [http://localhost:9400/](http://localhost:9400/) para acceder al [dashboard de desarrollo local](https://encore.dev/docs/observability/dev-dash) de Encore.

Aquí puedes ver:
- Traces de todas las peticiones
- Diagrama de arquitectura
- Documentación de API en el Service Catalog
- Estado de las bases de datos
- Pub/Sub topics y subscriptions

## 📚 API Endpoints

### Authentication (`/auth`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | No | Registrar nuevo usuario |
| POST | `/auth/login` | No | Iniciar sesión |
| GET | `/auth/profile` | ✅ | Obtener perfil |
| PUT | `/auth/profile` | ✅ | Actualizar perfil |
| GET | `/auth/users` | ✅ (Admin) | Listar usuarios |
| PUT | `/auth/users/:id/role` | ✅ (Admin) | Actualizar rol |

### Events (`/events`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/events` | No | Listar eventos públicos |
| GET | `/events/:id` | No | Obtener evento |
| POST | `/events` | ✅ (Organizer) | Crear evento |
| PUT | `/events/:id` | ✅ (Organizer) | Actualizar evento |
| DELETE | `/events/:id` | ✅ (Organizer) | Eliminar evento |
| GET | `/events/my` | ✅ (Organizer) | Mis eventos |

### Tickets (`/tickets`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/tickets/types/event/:event_id` | No | Tipos de tickets por evento |
| GET | `/tickets/types/:id` | No | Obtener tipo de ticket |
| POST | `/tickets/types` | ✅ (Organizer) | Crear tipo de ticket |
| PUT | `/tickets/types/:id` | ✅ (Organizer) | Actualizar tipo |
| DELETE | `/tickets/types/:id` | ✅ (Organizer) | Eliminar tipo |
| POST | `/tickets/reserve` | ✅ | Reservar tickets |
| GET | `/tickets/my` | ✅ | Mis tickets |
| GET | `/tickets/code/:code` | ✅ | Buscar por código |
| POST | `/tickets/validate/:code` | ✅ (Organizer) | Validar ticket |

### Orders (`/orders`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/orders` | ✅ | Crear orden |
| POST | `/orders/:order_id/payment` | ✅ | Procesar pago |
| GET | `/orders/:id` | ✅ | Obtener orden |
| GET | `/orders/my` | ✅ | Mis órdenes |
| POST | `/orders/:id/cancel` | ✅ | Cancelar orden |
| GET | `/orders/event/:event_id` | ✅ (Organizer) | Órdenes por evento |

## 🔄 Eventos Pub/Sub

La aplicación utiliza los siguientes topics para comunicación asíncrona:

### Topics

1. **`order-created`**
   - Publicado cuando se crea una orden
   - Suscriptor: Notifications (envía email de confirmación)

2. **`order-confirmed`**
   - Publicado cuando se confirma el pago
   - Suscriptor: Notifications (envía tickets por email)

3. **`event-created`**
   - Publicado cuando se crea un evento
   - Para futuras integraciones

4. **`event-published`**
   - Publicado cuando un evento se publica
   - Para notificar usuarios interesados

5. **`ticket-purchased`**
   - Publicado cuando se compra un ticket
   - Suscriptor: Notifications (envía ticket)

## 🔐 Autenticación

La aplicación usa JWT tokens con el siguiente flujo:

1. Usuario se registra o inicia sesión
2. Recibe un JWT token
3. Incluye el token en el header `Authorization: Bearer <token>`
4. El auth handler valida el token en cada request

### Roles

- **ADMIN**: Acceso completo a todas las funciones
- **ORGANIZER**: Puede crear y gestionar eventos y tickets
- **USER**: Puede comprar tickets y ver sus órdenes

## 📝 Ejemplos de Uso

### Registrar un usuario

```bash
curl -X POST http://localhost:4000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "organizer@example.com",
    "password": "password123",
    "first_name": "John",
    "last_name": "Doe",
    "role": "ORGANIZER"
  }'
```

### Crear un evento

```bash
curl -X POST http://localhost:4000/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Rock Concert 2025",
    "description": "Amazing rock concert",
    "category": "CONCERT",
    "venue_name": "Madison Square Garden",
    "venue_address": "4 Pennsylvania Plaza",
    "venue_city": "New York",
    "venue_country": "USA",
    "start_date": "2025-12-31T20:00:00Z",
    "end_date": "2025-12-31T23:00:00Z",
    "capacity": 5000
  }'
```

### Crear tipos de tickets

```bash
curl -X POST http://localhost:4000/tickets/types \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "event_id": 1,
    "name": "VIP",
    "description": "VIP access with meet and greet",
    "price": 150.00,
    "quantity": 100,
    "max_per_order": 4
  }'
```

### Crear una orden

```bash
curl -X POST http://localhost:4000/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "event_id": 1,
    "items": [
      {
        "ticket_type_id": 1,
        "quantity": 2
      }
    ],
    "buyer_email": "buyer@example.com",
    "buyer_first_name": "Jane",
    "buyer_last_name": "Smith"
  }'
```

## 🚀 Deployment

### Self-hosting

```bash
# Build Docker image
encore build docker event-ticket:latest

# Push to registry
docker push event-ticket:latest
```

### Encore Cloud Platform

Deploy your application to a free staging environment in Encore's development cloud using `git push encore`:

```bash
git add -A .
git commit -m 'Commit message'
git push encore
```

You can also open your app in the [Cloud Dashboard](https://app.encore.dev) to integrate with GitHub, or connect your AWS/GCP account, enabling Encore to automatically handle cloud deployments for you.

## 🤝 Contribuir

Las contribuciones son bienvenidas! Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT.

## 🔮 Roadmap

- [ ] Integración con proveedores de pago reales (Stripe, PayPal)
- [ ] Generación de QR codes para tickets
- [ ] Sistema de reembolsos
- [ ] Notificaciones push
- [ ] Dashboard de analytics para organizadores
- [ ] Sistema de reviews y ratings
- [ ] Integración con redes sociales
- [ ] API pública para terceros
- [ ] Mobile app (React Native)

---

Hecho con ❤️ usando [Encore.ts](https://encore.dev)
