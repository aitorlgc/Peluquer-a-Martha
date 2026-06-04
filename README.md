# 💧 Aqua Salón — Web Premium

Aplicación web completa para peluquería femenina. Stack: Node.js + Express.js + HTML/CSS/JS + JSON storage.

## 🚀 Inicio Rápido

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Edita .env con tus valores

# 3. Arrancar en desarrollo
npm run dev

# 4. Ver en navegador
# Web: http://localhost:3000
# Admin: http://localhost:3000/admin/login
```

**Credenciales admin por defecto:**
- Usuario: `admin`
- Contraseña: `Aqua2024Admin!` (cambiar en `.env`)

---

## 📁 Estructura

```
aqua-salon/
├── data/              ← Datos JSON (servicios, citas, contactos, etc.)
├── public/            ← Assets estáticos (CSS, JS, imágenes)
├── views/
│   ├── pages/         ← Páginas públicas
│   ├── admin/         ← Panel de administración
│   └── partials/      ← Fragmentos reutilizables
├── routes/            ← Rutas Express
├── middleware/        ← Auth, seguridad, uploads
├── utils/             ← Gestión datos, backups
├── backups/           ← Backups automáticos diarios
├── server.js          ← Entrada principal
├── ecosystem.config.js← PM2 config
└── nginx.conf         ← Nginx config
```

---

## 🌐 Despliegue en VPS Hostinger (Ubuntu)

### 1. Preparar el servidor

```bash
# Conectar por SSH
ssh root@TU_IP_VPS

# Actualizar sistema
apt update && apt upgrade -y

# Instalar Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# Instalar PM2 globalmente
npm install -g pm2

# Instalar Nginx
apt install -y nginx

# Instalar Certbot para SSL
apt install -y certbot python3-certbot-nginx
```

### 2. Subir el proyecto

```bash
# En tu máquina local, desde el directorio del proyecto:
scp -r . root@TU_IP_VPS:/var/www/aqua-salon

# O clonar desde Git:
# git clone https://github.com/TU_USUARIO/aqua-salon /var/www/aqua-salon
```

### 3. Configurar el proyecto

```bash
cd /var/www/aqua-salon

# Instalar dependencias de producción
npm install --omit=dev

# Configurar variables de entorno
cp .env.example .env
nano .env
# Editar: NODE_ENV=production, SESSION_SECRET, ADMIN_PASSWORD, SITE_URL
```

### 4. Configurar Nginx

```bash
# Copiar configuración
cp nginx.conf /etc/nginx/sites-available/aquasalon

# Editar con tu dominio real
nano /etc/nginx/sites-available/aquasalon
# Cambiar 'aquasalon.es' por tu dominio

# Habilitar sitio
ln -s /etc/nginx/sites-available/aquasalon /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

### 5. SSL con Let's Encrypt

```bash
# Obtener certificado SSL gratuito
certbot --nginx -d tudominio.es -d www.tudominio.es

# Renovación automática (ya se configura automáticamente)
systemctl status certbot.timer
```

### 6. Iniciar con PM2

```bash
cd /var/www/aqua-salon

# Iniciar aplicación
pm2 start ecosystem.config.js --env production

# Guardar para arranque automático
pm2 save
pm2 startup

# Ver estado
pm2 status
pm2 logs aqua-salon
```

### 7. Permisos de archivos

```bash
# Dar permisos de escritura para uploads y datos
chmod -R 755 /var/www/aqua-salon
chown -R www-data:www-data /var/www/aqua-salon/data
chown -R www-data:www-data /var/www/aqua-salon/public/images/uploads
chown -R www-data:www-data /var/www/aqua-salon/backups
```

---

## ⚙️ Variables de entorno (.env)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `NODE_ENV` | Entorno | `production` |
| `PORT` | Puerto | `3000` |
| `SESSION_SECRET` | Clave de sesión (larga y aleatoria) | `random-secret-key-here` |
| `ADMIN_USERNAME` | Usuario admin | `admin` |
| `ADMIN_PASSWORD` | Contraseña admin | `TuPasswordSegura!` |
| `SITE_URL` | URL del sitio | `https://tudominio.es` |

---

## 🔧 Comandos PM2

```bash
pm2 status            # Ver estado
pm2 restart aqua-salon # Reiniciar
pm2 stop aqua-salon   # Parar
pm2 logs aqua-salon   # Ver logs
pm2 monit             # Monitor en tiempo real
```

---

## 📊 Panel de Administración

Accede en: `https://tudominio.es/admin/login`

**Funcionalidades:**
- 📊 Dashboard con estadísticas
- 📅 Gestión de citas (crear, editar, cambiar estado)
- ✉️ Mensajes de contacto (leer, eliminar)
- 🖼️ Portfolio de trabajos (con imágenes)
- ✂️ Catálogo de servicios
- ⭐ Testimonios de clientes
- ⚙️ Configuración general y SEO

---

## 🔒 Seguridad implementada

- Helmet (cabeceras de seguridad)
- Rate limiting (formularios y admin)
- Sanitización de inputs (XSS)
- Sesiones seguras con httpOnly cookies
- Contraseñas en variables de entorno
- Uploads restringidos (solo imágenes)
- Backups automáticos diarios

---

## 📈 SEO

- Sitemap XML: `/sitemap.xml`
- Robots.txt: `/robots.txt`
- Schema.org LocalBusiness
- Open Graph / Twitter Cards
- Meta tags dinámicos

---

## 🆘 Soporte

Si tienes algún problema durante el despliegue, revisa:
1. `pm2 logs aqua-salon` para errores de Node.js
2. `nginx -t` para errores de Nginx
3. `systemctl status nginx` para estado de Nginx
4. Que el `.env` esté correctamente configurado
5. Que los permisos de carpetas sean correctos
