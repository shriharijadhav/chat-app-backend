# Deployment Guide

## Overview

This guide covers deploying the Chat App backend to various platforms and environments. It includes production configurations, security considerations, and monitoring setup.

## Prerequisites

### Required Knowledge
- Basic understanding of Node.js and Express
- Familiarity with MongoDB
- Knowledge of environment variables and configuration
- Understanding of SSL/TLS certificates
- Basic server administration skills

### Required Tools
- **Node.js** (v16 or higher)
- **MongoDB** (v4.4 or higher)
- **PM2** (Process Manager)
- **Nginx** (Reverse Proxy)
- **SSL Certificate** (Let's Encrypt recommended)

## Environment Setup

### Production Environment Variables

Create a `.env` file with production values:

```env
# Server Configuration
NODE_ENV=production
PORT=8000

# Database Configuration
MONGODB_URI=mongodb://username:password@host:port/database
# Or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database

# JWT Configuration
JWT_SECRET=your-super-secure-jwt-secret-key-here
JWT_EXPIRES_IN=7d

# CORS Configuration
FRONTEND_URL=https://your-frontend-domain.com
SOCKET_CORS_ORIGIN=https://your-frontend-domain.com

# Security Configuration
BCRYPT_SALT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# File Upload Configuration
MAX_FILE_SIZE=10485760
UPLOAD_DIR=uploads

# Logging Configuration
LOG_LEVEL=info
LOG_FILE=logs/app.log

# Optional: Redis Configuration
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=your-redis-password

# Optional: Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL=noreply@yourdomain.com
```

### Security Considerations

1. **Generate Strong Secrets:**
   ```bash
   # Generate JWT secret
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   
   # Generate session secret
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

2. **Database Security:**
   - Use strong passwords
   - Enable authentication
   - Use SSL/TLS connections
   - Restrict network access
   - Regular backups

3. **Server Security:**
   - Keep system updated
   - Use firewall (UFW/iptables)
   - Disable root login
   - Use SSH keys
   - Regular security audits

## Deployment Options

### Option 1: VPS/Cloud Server (Recommended)

#### 1. Server Setup

**Ubuntu/Debian:**
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org

# Install PM2
sudo npm install -g pm2

# Install Nginx
sudo apt install nginx -y
```

#### 2. Application Deployment

```bash
# Clone repository
git clone <your-repo-url> /var/www/chat-app-backend
cd /var/www/chat-app-backend

# Install dependencies
npm install --production

# Create environment file
cp env.example .env
nano .env  # Edit with production values

# Create necessary directories
mkdir -p logs uploads

# Set permissions
sudo chown -R www-data:www-data /var/www/chat-app-backend
sudo chmod -R 755 /var/www/chat-app-backend
```

#### 3. PM2 Configuration

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'chat-app-backend',
    script: 'index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development',
      PORT: 8000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 8000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024'
  }]
};
```

Start with PM2:
```bash
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup
```

#### 4. Nginx Configuration

Create `/etc/nginx/sites-available/chat-app-backend`:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req zone=api burst=20 nodelay;

    # API routes
    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Socket.IO
    location /socket.io/ {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:8000;
        access_log off;
    }

    # Static files
    location /uploads/ {
        alias /var/www/chat-app-backend/uploads/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/chat-app-backend /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### 5. SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Obtain certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### Option 2: Docker Deployment

#### 1. Dockerfile

```dockerfile
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Create necessary directories
RUN mkdir -p logs uploads
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Start application
CMD ["node", "index.js"]
```

#### 2. Docker Compose

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "8000:8000"
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://mongo:27017/chat-app
      - JWT_SECRET=${JWT_SECRET}
      - FRONTEND_URL=${FRONTEND_URL}
    depends_on:
      - mongo
      - redis
    volumes:
      - ./uploads:/app/uploads
      - ./logs:/app/logs
    restart: unless-stopped

  mongo:
    image: mongo:6.0
    environment:
      - MONGO_INITDB_ROOT_USERNAME=${MONGO_USERNAME}
      - MONGO_INITDB_ROOT_PASSWORD=${MONGO_PASSWORD}
      - MONGO_INITDB_DATABASE=chat-app
    volumes:
      - mongo_data:/data/db
      - ./mongo-init.js:/docker-entrypoint-initdb.d/mongo-init.js:ro
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - app
    restart: unless-stopped

volumes:
  mongo_data:
  redis_data:
```

#### 3. Deploy with Docker

```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f app

# Scale application
docker-compose up -d --scale app=3
```

### Option 3: Cloud Platforms

#### Heroku

1. **Create Heroku App:**
   ```bash
   heroku create your-chat-app-backend
   ```

2. **Set Environment Variables:**
   ```bash
   heroku config:set NODE_ENV=production
   heroku config:set MONGODB_URI=your-mongodb-uri
   heroku config:set JWT_SECRET=your-jwt-secret
   ```

3. **Deploy:**
   ```bash
   git push heroku main
   ```

#### Railway

1. **Connect Repository:**
   - Connect your GitHub repository
   - Set environment variables in dashboard

2. **Deploy:**
   - Automatic deployment on push to main branch

#### DigitalOcean App Platform

1. **Create App:**
   - Connect GitHub repository
   - Configure build settings
   - Set environment variables

2. **Deploy:**
   - Automatic deployment on push

## Monitoring and Logging

### Application Monitoring

#### PM2 Monitoring
```bash
# Monitor processes
pm2 monit

# View logs
pm2 logs

# Restart application
pm2 restart chat-app-backend

# Reload application (zero-downtime)
pm2 reload chat-app-backend
```

#### Health Checks

Create `healthcheck.js`:
```javascript
const http = require('http');

const options = {
  hostname: 'localhost',
  port: 8000,
  path: '/health',
  method: 'GET'
};

const req = http.request(options, (res) => {
  if (res.statusCode === 200) {
    process.exit(0);
  } else {
    process.exit(1);
  }
});

req.on('error', () => {
  process.exit(1);
});

req.end();
```

### Log Management

#### Log Rotation
```bash
# Install logrotate
sudo apt install logrotate -y

# Create logrotate config
sudo nano /etc/logrotate.d/chat-app-backend
```

Logrotate config:
```
/var/www/chat-app-backend/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 www-data www-data
    postrotate
        pm2 reloadLogs
    endscript
}
```

### Performance Monitoring

#### System Monitoring
```bash
# Install monitoring tools
sudo apt install htop iotop nethogs -y

# Monitor system resources
htop
iotop
nethogs
```

#### Application Metrics
- **Response times**
- **Memory usage**
- **CPU usage**
- **Database connections**
- **Error rates**

## Backup and Recovery

### Database Backup

#### MongoDB Backup
```bash
# Create backup script
nano /usr/local/bin/backup-mongodb.sh
```

Backup script:
```bash
#!/bin/bash
BACKUP_DIR="/var/backups/mongodb"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="chat-app"

mkdir -p $BACKUP_DIR

# Create backup
mongodump --db $DB_NAME --out $BACKUP_DIR/$DATE

# Compress backup
tar -czf $BACKUP_DIR/$DATE.tar.gz -C $BACKUP_DIR $DATE
rm -rf $BACKUP_DIR/$DATE

# Remove old backups (keep 30 days)
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete

echo "Backup completed: $DATE.tar.gz"
```

Make executable:
```bash
chmod +x /usr/local/bin/backup-mongodb.sh
```

Schedule backup:
```bash
# Add to crontab
crontab -e
# Add: 0 2 * * * /usr/local/bin/backup-mongodb.sh
```

### Application Backup

```bash
# Backup application files
tar -czf /var/backups/chat-app-backend-$(date +%Y%m%d).tar.gz \
  --exclude=node_modules \
  --exclude=logs \
  --exclude=uploads \
  /var/www/chat-app-backend
```

## Security Hardening

### Server Security

1. **Firewall Configuration:**
   ```bash
   # Enable UFW
   sudo ufw enable
   
   # Allow SSH
   sudo ufw allow ssh
   
   # Allow HTTP/HTTPS
   sudo ufw allow 80
   sudo ufw allow 443
   
   # Deny all other traffic
   sudo ufw default deny incoming
   sudo ufw default allow outgoing
   ```

2. **SSH Security:**
   ```bash
   # Edit SSH config
   sudo nano /etc/ssh/sshd_config
   
   # Set: PermitRootLogin no
   # Set: PasswordAuthentication no
   # Set: PubkeyAuthentication yes
   
   sudo systemctl restart ssh
   ```

3. **Fail2Ban:**
   ```bash
   # Install fail2ban
   sudo apt install fail2ban -y
   
   # Configure
   sudo nano /etc/fail2ban/jail.local
   ```

### Application Security

1. **Dependencies Audit:**
   ```bash
   npm audit
   npm audit fix
   ```

2. **Security Headers:**
   - Already configured in Nginx
   - Helmet.js middleware in application

3. **Input Validation:**
   - Joi validation schemas
   - Sanitization middleware

## Troubleshooting

### Common Issues

1. **Application Won't Start:**
   ```bash
   # Check logs
   pm2 logs chat-app-backend
   
   # Check environment variables
   pm2 env 0
   
   # Restart application
   pm2 restart chat-app-backend
   ```

2. **Database Connection Issues:**
   ```bash
   # Check MongoDB status
   sudo systemctl status mongod
   
   # Check connection
   mongo --eval "db.adminCommand('ismaster')"
   ```

3. **High Memory Usage:**
   ```bash
   # Monitor memory
   pm2 monit
   
   # Restart if needed
   pm2 restart chat-app-backend
   ```

4. **SSL Certificate Issues:**
   ```bash
   # Check certificate
   sudo certbot certificates
   
   # Renew certificate
   sudo certbot renew
   ```

### Performance Optimization

1. **Database Optimization:**
   - Add indexes
   - Optimize queries
   - Use connection pooling

2. **Application Optimization:**
   - Enable gzip compression
   - Use CDN for static files
   - Implement caching

3. **Server Optimization:**
   - Increase server resources
   - Use load balancing
   - Implement auto-scaling

## Maintenance

### Regular Tasks

1. **Weekly:**
   - Check application logs
   - Monitor system resources
   - Review security updates

2. **Monthly:**
   - Update dependencies
   - Review and rotate logs
   - Test backup restoration

3. **Quarterly:**
   - Security audit
   - Performance review
   - Disaster recovery test

### Updates

1. **Application Updates:**
   ```bash
   # Pull latest changes
   git pull origin main
   
   # Install new dependencies
   npm install --production
   
   # Restart application
   pm2 reload chat-app-backend
   ```

2. **System Updates:**
   ```bash
   # Update system packages
   sudo apt update && sudo apt upgrade -y
   
   # Restart services if needed
   sudo systemctl restart mongod
   sudo systemctl restart nginx
   ```

This deployment guide provides comprehensive instructions for deploying the Chat App backend in various environments with proper security, monitoring, and maintenance practices.
