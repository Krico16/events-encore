# Guía de Mejoras y TODOs

Este documento contiene las mejoras pendientes y recomendaciones para el proyecto.

## 🔒 Seguridad

### Auth Service

- [ ] **Implementar bcrypt para hashing de contraseñas**
  ```bash
  bun add bcrypt
  bun add -d @types/bcrypt
  ```
  - Reemplazar el simple hash SHA256 con bcrypt
  - Configurar rounds adecuados (10-12)

- [ ] **Implementar JWT real con jsonwebtoken**
  ```bash
  bun add jsonwebtoken
  bun add -d @types/jsonwebtoken
  ```
  - Usar secreto configurado via `secret()`
  - Implementar refresh tokens correctamente
  - Agregar expiración de tokens

- [ ] **Rate limiting**
  - Implementar middleware de rate limiting
  - Proteger endpoints de login/register

- [ ] **Validación de email**
  - Enviar email de verificación al registrarse
  - Implementar endpoint de verificación

## 💳 Pagos

### Orders Service

- [ ] **Integrar Stripe**
  ```bash
  bun add stripe
  ```
  - Crear Payment Intents
  - Webhooks para confirmación
  - Manejo de reembolsos

- [ ] **Integrar PayPal**
  ```bash
  bun add @paypal/checkout-server-sdk
  ```

## 📧 Notificaciones

### Notifications Service

- [ ] **Integrar servicio de email real**
  
  **Opción 1: SendGrid**
  ```bash
  bun add @sendgrid/mail
  ```
  
  **Opción 2: AWS SES**
  ```bash
  bun add @aws-sdk/client-ses
  ```
  
  **Opción 3: Resend** (recomendado para desarrollo)
  ```bash
  bun add resend
  ```

- [ ] **Templates de email**
  - Crear templates HTML profesionales
  - Usar sistema de templates (Handlebars, EJS)
  - Incluir branding

- [ ] **Notificaciones push**
  - Integrar Firebase Cloud Messaging
  - Web push notifications

## 🎫 Tickets

### Tickets Service

- [ ] **Generar QR codes**
  ```bash
  bun add qrcode
  bun add -d @types/qrcode
  ```
  - Generar QR con ticket_code
  - Adjuntar en email

- [ ] **PDFs de tickets**
  ```bash
  bun add pdfkit
  ```
  - Generar PDF profesional
  - Incluir QR code
  - Información del evento

- [ ] **Validación de tickets en tiempo real**
  - Implementar endpoint de validación
  - App móvil para escanear
  - Prevenir doble entrada

## 📊 Analytics y Reportes

### Events Service

- [ ] **Dashboard de organizadores**
  - Estadísticas de ventas
  - Gráficos de ventas por día
  - Ingresos totales

- [ ] **Exportar reportes**
  - CSV de ventas
  - PDF de resumen del evento
  - Lista de asistentes

## 🔍 Búsqueda y Filtros

### Events Service

- [ ] **Búsqueda full-text**
  - Implementar búsqueda en título y descripción
  - PostgreSQL full-text search
  - O integrar Elasticsearch/Algolia

- [ ] **Filtros avanzados**
  - Por rango de fechas
  - Por rango de precios
  - Por distancia (geolocalización)

## 🌐 Internacionalización

- [ ] **i18n**
  ```bash
  bun add i18next
  ```
  - Soporte multi-idioma
  - Fechas y monedas localizadas
  - Emails en idioma del usuario

## 🎨 Frontend

- [ ] **Crear aplicación frontend**
  
  **Opción 1: Next.js**
  ```bash
  npx create-next-app@latest frontend
  ```
  
  **Opción 2: Vite + React**
  ```bash
  npm create vite@latest frontend -- --template react-ts
  ```

- [ ] **Generar cliente TypeScript**
  ```bash
  encore gen client --lang=typescript
  ```

## 📱 Mobile

- [ ] **App móvil React Native**
  - Para compradores
  - Para organizadores (validar tickets)

## 🧪 Testing

- [ ] **Tests unitarios**
  ```bash
  bun add -d vitest
  ```
  - Tests para cada servicio
  - Tests de integración

- [ ] **Tests E2E**
  ```bash
  bun add -d playwright
  ```
  - Flujo completo de compra
  - Creación de eventos

## 📈 Performance

- [ ] **Caching**
  - Implementar Redis para cache
  - Cache de eventos populares
  - Cache de tickets disponibles

- [ ] **Optimización de queries**
  - Indexes adicionales
  - Queries optimizadas
  - Connection pooling

## 🔄 Resiliencia

- [ ] **Retry logic para Pub/Sub**
  - Configurar retry policies
  - Dead letter queues
  - Monitoring de fallos

- [ ] **Circuit breakers**
  - Para servicios externos
  - Fallbacks

## 🛡️ Compliance

- [ ] **GDPR**
  - Endpoint para exportar datos de usuario
  - Endpoint para eliminar cuenta
  - Privacy policy

- [ ] **PCI DSS**
  - Si procesas pagos directamente
  - O delega a Stripe/PayPal

## 📝 Documentación

- [ ] **OpenAPI/Swagger**
  ```bash
  encore gen client --lang=openapi
  ```
  - Generar documentación automática
  - Publicar en GitHub Pages

- [ ] **Ejemplos de código**
  - Postman collection
  - Ejemplos en múltiples lenguajes

## 🚀 DevOps

- [ ] **CI/CD**
  - GitHub Actions
  - Tests automáticos
  - Deploy automático

- [ ] **Monitoring**
  - Integrar Sentry para errors
  - Métricas custom
  - Alertas

- [ ] **Logging estructurado**
  - Mejorar logs existentes
  - Agregar correlation IDs
  - Centralizar logs

## 🔧 Configuración

- [ ] **Variables de entorno**
  - Configurar todos los secrets necesarios
  - Diferentes configs por ambiente

  Secrets a configurar:
  ```bash
  encore secret set --type prod JWT_SECRET
  encore secret set --type prod STRIPE_SECRET_KEY
  encore secret set --type prod SENDGRID_API_KEY
  ```

## 🎯 Features Nuevos

- [ ] **Sistema de cupones y descuentos**
  - Códigos promocionales
  - Descuentos por early bird
  - Descuentos por cantidad

- [ ] **Sistema de reviews**
  - Reviews de eventos pasados
  - Rating de organizadores

- [ ] **Favoritos y wishlist**
  - Guardar eventos favoritos
  - Notificaciones de eventos similares

- [ ] **Social features**
  - Compartir eventos en redes sociales
  - Ver quién asiste
  - Grupos de compra

- [ ] **Recurring events**
  - Eventos recurrentes
  - Series de eventos
  - Season passes

- [ ] **Transferencia de tickets**
  - Permitir transferir tickets a otros usuarios
  - Marketplace secundario

- [ ] **Seating selection**
  - Mapas de asientos
  - Selección de asientos específicos

## 💡 Optimizaciones de Código

- [ ] **Refactorizar queries SQL**
  - Crear una capa de repositorio
  - Queries reutilizables

- [ ] **Manejo de errores consistente**
  - Error types personalizados
  - Mensajes de error más descriptivos

- [ ] **Validación más robusta**
  - Usar librería como Zod o Yup
  - Validaciones custom

- [ ] **Middleware común**
  - Logging middleware
  - Error handling middleware
  - Request ID middleware

## 📚 Recursos Útiles

### Librerías Recomendadas

- **Validación**: `zod`, `yup`
- **Dates**: `date-fns`, `dayjs`
- **Testing**: `vitest`, `playwright`
- **Emails**: `resend`, `nodemailer`
- **Pagos**: `stripe`, `@paypal/checkout-server-sdk`
- **QR**: `qrcode`, `qr-image`
- **PDF**: `pdfkit`, `puppeteer`

### Servicios Externos

- **Email**: Resend, SendGrid, AWS SES
- **Pagos**: Stripe, PayPal
- **Storage**: AWS S3, Cloudflare R2
- **CDN**: Cloudflare, AWS CloudFront
- **Monitoring**: Sentry, DataDog

## 🎓 Learning Resources

- [Encore.ts Documentation](https://encore.dev/docs/ts)
- [PostgreSQL Best Practices](https://wiki.postgresql.org/wiki/Don't_Do_This)
- [REST API Design](https://restfulapi.net/)
- [Event-Driven Architecture](https://martinfowler.com/articles/201701-event-driven.html)

---

Prioriza las mejoras según tus necesidades:
1. **Crítico**: Seguridad (bcrypt, JWT real)
2. **Alto**: Pagos reales, Email service
3. **Medio**: QR codes, Analytics
4. **Bajo**: Features adicionales, Mobile app
