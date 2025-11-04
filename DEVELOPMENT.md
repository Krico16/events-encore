# Development Scripts

Este documento contiene comandos útiles para desarrollo diario.

## 🚀 Desarrollo

```bash
# Iniciar la aplicación
encore run

# Iniciar en modo debug
encore run --debug

# Ver logs en tiempo real
encore logs

# Ver logs filtrados por servicio
encore logs --service=auth
encore logs --service=events
```

## 💾 Base de Datos

```bash
# Conectar a una base de datos
encore db shell auth
encore db shell events
encore db shell tickets
encore db shell orders
encore db shell notifications

# Ver string de conexión
encore db conn-uri auth

# Proxy de conexión (para herramientas GUI)
encore db proxy

# Resetear base de datos (CUIDADO: elimina todos los datos)
encore db reset auth
encore db reset --all

# Crear migración nueva (manual)
# 1. Crear archivo en <service>/migrations/
# 2. Nombrar: <numero>_<descripcion>.up.sql
# 3. Ejecutar: encore run (aplica automáticamente)
```

## 🧪 Testing

```bash
# Ejecutar tests
bun test

# Tests con watch
bun test --watch

# Tests con coverage
bun test --coverage

# Tests específicos
bun test auth
bun test events
```

## 🔧 Generación de Código

```bash
# Generar cliente TypeScript
encore gen client --lang=typescript --output=./client

# Generar cliente Go
encore gen client --lang=go --output=./go-client

# Generar OpenAPI spec
encore gen client --lang=openapi --output=./openapi.json
```

## 📊 Monitoreo

```bash
# Abrir dashboard local
open http://localhost:9400

# Ver arquitectura del sistema
# Dashboard > Architecture

# Ver Service Catalog (documentación API)
# Dashboard > Service Catalog

# Ver traces de requests
# Dashboard > Traces
```

## 🔐 Secrets

```bash
# Configurar secret local
encore secret set --type=local JWT_SECRET

# Configurar secret de desarrollo
encore secret set --type=dev JWT_SECRET

# Configurar secret de producción
encore secret set --type=prod JWT_SECRET

# Listar secrets
encore secret list
```

## 🌐 Deploy

```bash
# Link app con Encore Cloud
encore app link

# Deploy a staging
git push encore main

# Ver deploys
encore app show

# Logs de producción
encore logs --env=prod

# Conectar a BD de producción (solo lectura)
encore db shell auth --env=prod
```

## 🔍 Debug

```bash
# Ver información de la app
encore app show

# Ver metadata del sistema
encore daemon env

# Reiniciar daemon si hay problemas
encore daemon

# Ver versión
encore version

# Actualizar Encore CLI
encore version update
```

## 📦 Docker

```bash
# Build imagen Docker
encore build docker event-ticket:latest

# Build con configuración específica
encore build docker event-ticket:v1.0.0 --push

# Ver imagen generada
docker images | grep event-ticket

# Ejecutar localmente
docker run -p 8080:8080 event-ticket:latest
```

## 🔄 Git Workflow

```bash
# Workflow recomendado
git checkout -b feature/nueva-funcionalidad
# ... hacer cambios ...
git add .
git commit -m "feat: agregar nueva funcionalidad"
git push origin feature/nueva-funcionalidad

# Después de merge a main
git checkout main
git pull
git push encore main  # Deploy automático
```

## 📝 Comandos Útiles para Testing

```bash
# Registrar usuario de prueba
curl -X POST http://localhost:4000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "first_name": "Test",
    "last_name": "User",
    "role": "ORGANIZER"
  }'

# Login y guardar token
TOKEN=$(curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }' | jq -r '.token')

# Usar token en requests
curl -X GET http://localhost:4000/auth/profile \
  -H "Authorization: Bearer $TOKEN"

# Crear evento de prueba
curl -X POST http://localhost:4000/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "Test Event",
    "description": "Test Description",
    "category": "CONCERT",
    "venue_name": "Test Venue",
    "venue_address": "123 Test St",
    "venue_city": "Test City",
    "venue_country": "Test Country",
    "start_date": "2025-12-31T20:00:00Z",
    "end_date": "2025-12-31T23:00:00Z",
    "capacity": 100
  }'
```

## 🛠️ Troubleshooting

```bash
# Si las migraciones no se aplican
encore db reset <service>
encore run

# Si el daemon no responde
encore daemon
ps aux | grep encore  # verificar procesos

# Si Docker no inicia las BDs
docker ps  # verificar contenedores
docker logs <container-id>

# Limpiar caché de Encore
rm -rf .encore/

# Ver logs detallados
encore run --debug
```

## 📚 Recursos de Desarrollo

### URLs Importantes

- Dashboard Local: http://localhost:9400
- API Base: http://localhost:4000
- Encore Docs: https://encore.dev/docs/ts

### Archivos Importantes

- `encore.app` - Configuración de la app
- `package.json` - Dependencias
- `tsconfig.json` - TypeScript config
- `*/encore.service.ts` - Definición de servicios
- `*/migrations/*.up.sql` - Migraciones de BD

### Estructura de Carpetas

```
event-ticket/
├── auth/              # Servicio de autenticación
├── events/            # Servicio de eventos
├── tickets/           # Servicio de tickets
├── orders/            # Servicio de órdenes
├── notifications/     # Servicio de notificaciones
├── shared/            # Código compartido (topics)
└── encore.gen/        # Código generado (no editar)
```

## 🎯 Checklist Pre-Deploy

Antes de deployar a producción:

- [ ] Todos los tests pasan
- [ ] Secrets configurados en producción
- [ ] Migraciones revisadas
- [ ] CORS configurado correctamente
- [ ] Rate limiting implementado
- [ ] Logs apropiados en todos los servicios
- [ ] Manejo de errores completo
- [ ] Documentación actualizada
- [ ] Variables de entorno documentadas
- [ ] Backup de BD configurado

## 💡 Tips

1. **Usa el dashboard local constantemente** - es tu mejor amigo para debug
2. **Revisa los traces** - te muestran exactamente qué está pasando
3. **Los secrets locales** se guardan en `.secrets.local.cue`
4. **Hot reload** funciona automáticamente con `encore run`
5. **Las migraciones** se aplican automáticamente al iniciar
6. **Los Pub/Sub topics** son perfectos para desacoplar servicios
7. **Usa Service Catalog** para documentación automática de APIs
