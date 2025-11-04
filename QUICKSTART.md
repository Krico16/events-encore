# 🚀 Quick Start Guide

## En 3 pasos, tienes tu aplicación corriendo!

### 1️⃣ Instalar Encore CLI

```powershell
# Windows (PowerShell)
iwr https://encore.dev/install.ps1 | iex
```

```bash
# macOS
brew install encoredev/tap/encore

# Linux
curl -L https://encore.dev/install.sh | bash
```

### 2️⃣ Instalar dependencias

```bash
cd event-ticket
bun install
# o
npm install
```

### 3️⃣ Ejecutar la aplicación

```bash
encore run
```

**¡Listo!** 🎉

- **API:** http://localhost:4000
- **Dashboard:** http://localhost:9400

---

## 🧪 Probar la API

### Registrar un usuario organizador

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

Respuesta:
```json
{
  "user": {
    "id": 1,
    "email": "organizer@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "role": "ORGANIZER",
    ...
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Login

```bash
curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "organizer@example.com",
    "password": "password123"
  }'
```

**Guarda el token** que recibes para usarlo en los siguientes requests.

### Crear un evento

```bash
curl -X POST http://localhost:4000/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN_AQUI" \
  -d '{
    "title": "Concierto de Rock 2025",
    "description": "El mejor concierto del año",
    "category": "CONCERT",
    "venue_name": "Estadio Nacional",
    "venue_address": "Av. Principal 123",
    "venue_city": "Ciudad de México",
    "venue_country": "México",
    "start_date": "2025-12-31T20:00:00Z",
    "end_date": "2025-12-31T23:00:00Z",
    "capacity": 5000
  }'
```

### Publicar el evento

```bash
curl -X PUT http://localhost:4000/events/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN_AQUI" \
  -d '{
    "status": "PUBLISHED"
  }'
```

### Crear tipos de tickets

```bash
# VIP
curl -X POST http://localhost:4000/tickets/types \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN_AQUI" \
  -d '{
    "event_id": 1,
    "name": "VIP",
    "description": "Acceso VIP con meet & greet",
    "price": 150.00,
    "quantity": 100,
    "max_per_order": 4
  }'

# General
curl -X POST http://localhost:4000/tickets/types \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN_AQUI" \
  -d '{
    "event_id": 1,
    "name": "General",
    "description": "Entrada general",
    "price": 50.00,
    "quantity": 1000,
    "max_per_order": 10
  }'
```

### Ver eventos públicos

```bash
curl http://localhost:4000/events
```

### Ver tipos de tickets de un evento

```bash
curl http://localhost:4000/tickets/types/event/1
```

### Crear una orden (como usuario)

Primero, registra un usuario normal:

```bash
curl -X POST http://localhost:4000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "first_name": "Jane",
    "last_name": "Smith",
    "role": "USER"
  }'
```

Luego crea la orden:

```bash
curl -X POST http://localhost:4000/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN_DEL_USUARIO" \
  -d '{
    "event_id": 1,
    "items": [
      {
        "ticket_type_id": 1,
        "quantity": 2
      },
      {
        "ticket_type_id": 2,
        "quantity": 4
      }
    ],
    "buyer_email": "user@example.com",
    "buyer_first_name": "Jane",
    "buyer_last_name": "Smith"
  }'
```

### Procesar pago

```bash
curl -X POST http://localhost:4000/orders/1/payment \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN_DEL_USUARIO" \
  -d '{
    "order_id": 1,
    "payment_method": "CREDIT_CARD",
    "payment_reference": "PAY-123456789"
  }'
```

### Ver mis órdenes

```bash
curl http://localhost:4000/orders/my \
  -H "Authorization: Bearer TOKEN_DEL_USUARIO"
```

### Ver mis tickets

```bash
curl http://localhost:4000/tickets/my \
  -H "Authorization: Bearer TOKEN_DEL_USUARIO"
```

---

## 📊 Explorar el Dashboard

Abre http://localhost:9400 y explora:

### 1. **Architecture**
- Ve el diagrama de tu arquitectura de microservicios
- 5 servicios conectados
- Flujo de comunicación

### 2. **Service Catalog**
- Documentación automática de todas tus APIs
- Prueba endpoints directamente
- Ve request/response schemas

### 3. **Traces**
- Ve cada request que se hace
- Debugging visual
- Performance metrics

### 4. **API Explorer**
- Interfaz interactiva para probar APIs
- No necesitas curl ni Postman

---

## 🗄️ Explorar las Bases de Datos

```bash
# Conectar a cualquier base de datos
encore db shell auth
encore db shell events
encore db shell tickets
encore db shell orders
encore db shell notifications

# Dentro de psql, puedes ejecutar queries:
# \dt                    - listar tablas
# SELECT * FROM users;   - ver usuarios
# \q                     - salir
```

---

## 📝 Comandos Útiles

```bash
# Ver logs
encore logs

# Ver logs de un servicio específico
encore logs --service=auth

# Resetear una base de datos (elimina todo!)
encore db reset auth

# Resetear todas las bases de datos
encore db reset --all

# Ver información de la app
encore app show

# Generar cliente TypeScript
encore gen client --lang=typescript

# Build Docker image
encore build docker event-ticket:latest
```

---

## 🎯 Flujo Completo de Usuario

### Flujo del Organizador:
1. ✅ Registrarse como ORGANIZER
2. ✅ Login y obtener token
3. ✅ Crear evento
4. ✅ Crear tipos de tickets
5. ✅ Publicar evento
6. ✅ Ver órdenes de su evento
7. ✅ Validar tickets en el evento

### Flujo del Comprador:
1. ✅ Registrarse como USER
2. ✅ Login y obtener token
3. ✅ Ver eventos disponibles
4. ✅ Ver tipos de tickets
5. ✅ Crear orden
6. ✅ Procesar pago
7. ✅ Recibir tickets (en DB, emails por configurar)
8. ✅ Ver mis tickets

---

## 🐛 Troubleshooting

### "Cannot connect to database"
```bash
# Asegúrate de que Docker esté corriendo
docker ps

# Reinicia Encore
encore run
```

### "Token invalid"
```bash
# Asegúrate de incluir el header correctamente:
-H "Authorization: Bearer tu-token-completo-aqui"
```

### "Migration error"
```bash
# Resetea la base de datos
encore db reset <service-name>
encore run
```

---

## 📚 Siguiente Paso

Lee la documentación completa en:
- **README.md** - Documentación principal
- **DEVELOPMENT.md** - Guía de desarrollo
- **IMPROVEMENTS.md** - Mejoras futuras
- **PROJECT_SUMMARY.md** - Resumen completo

---

## 🎉 ¡Éxito!

Ahora tienes una plataforma de ticketing completa corriendo localmente.

**¿Qué hacer ahora?**

1. Explora el dashboard en http://localhost:9400
2. Prueba todas las APIs
3. Lee `IMPROVEMENTS.md` para ver qué agregar
4. Implementa integración con Stripe/PayPal
5. Agrega un frontend en React/Next.js
6. ¡Despliega a producción!

**¿Necesitas ayuda?**
- Discord de Encore: https://encore.dev/discord
- Docs: https://encore.dev/docs

---

Happy coding! 🚀
