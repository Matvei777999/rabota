# 🚀 Руководство по развертыванию

Это руководство поможет вам развернуть приложение "Жалобы жителей" на различных хостинг-платформах.

## 📋 Подготовка к развертыванию

### 1. Настройка для продакшена

Перед развертыванием обновите файл `main.py`:

```python
if __name__ == '__main__':
    app.run(debug=False)  # Измените debug=True на debug=False
```

### 2. Настройка секретного ключа

В `app/__init__.py` замените или используйте переменную окружения:

```python
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'ваш-сильный-секретный-ключ-здесь')
```

**Сгенерируйте сильный секретный ключ:**
```python
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

### 3. Проверка зависимостей

Убедитесь что все зависимости в `requirements.txt` актуальны:

```bash
pip freeze > requirements.txt
```

## 🌐 PythonAnywhere

### Шаг 1: Создание аккаунта
1. Зарегистрируйтесь на [pythonanywhere.com](https://www.pythonanywhere.com)
2. Выберите бесплатный или платный тариф

### Шаг 2: Загрузка файлов
1. В панели управления нажмите "Files"
2. Создайте новую директорию для проекта
3. Загрузите все файлы проекта

### Шаг 3: Настройка виртуального окружения
```bash
# В консоли PythonAnywhere
cd ~/ваша-директория
python3.12 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Шаг 4: Настройка веб-приложения
1. На вкладке "Web" нажмите "Add a new web app"
2. Выберите "Manual configuration"
3. Укажите путь к виртуальному окружению
4. В файле WSGI добавьте:

```python
import sys
path = '/home/ваш-логин/ваша-директория'
if path not in sys.path:
    sys.path.append(path)

from main import app as application
```

### Шаг 5: Настройка статических файлов
1. В настройках веб-приложения укажите:
   - URL: `/static/`
   - Путь: `/home/ваш-логин/ваша-директория/app/static`

### Шаг 6: Перезапуск
Нажмите кнопку "Reload" в панели управления.

## 🚀 Heroku

### Шаг 1: Установка Heroku CLI
```bash
# Windows
winget install Heroku.Heroku

# macOS
brew install heroku

# Linux
curl https://cli-assets.heroku.com/install.sh | sh
```

### Шаг 2: Создание файлов для Heroku
**Procfile:**
```
web: gunicorn main:app
```

**runtime.txt:**
```
python-3.12.0
```

### Шаг 3: Инициализация Git
```bash
git init
git add .
git commit -m "Initial commit"
```

### Шаг 4: Создание Heroku приложения
```bash
heroku login
heroku create ваше-название-приложения
heroku addons:create heroku-postgresql:hobby-dev
```

### Шаг 5: Настройка переменных окружения
```bash
heroku config:set SECRET_KEY="ваш-секретный-ключ"
heroku config:set SQLALCHEMY_DATABASE_URI="postgresql://..."
```

### Шаг 6: Развертывание
```bash
git push heroku main
heroku open
```

## 🛤️ Railway

### Шаг 1: Подключение GitHub
1. Зарегистрируйтесь на [railway.app](https://railway.app)
2. Подключите GitHub репозиторий

### Шаг 2: Настройка проекта
1. Railway автоматически определит что это Python проект
2. Укажите команду запуска: `python main.py`

### Шаг 3: Настройка переменных окружения
В панели управления Railway добавьте:
- `SECRET_KEY`
- `PORT` (Railway установит автоматически)

### Шаг 4: База данных
1. Добавьте плагин PostgreSQL
2. Railway автоматически настроит `DATABASE_URL`

### Шаг 5: Развертывание
Railway автоматически развернет приложение при пуше в GitHub.

## ☁️ Vercel

### Шаг 1: Подготовка проекта
Vercel поддерживает Python через serverless functions.

Создайте `api/index.py`:
```python
from main import app
from mangum import Mangum

handler = Mangum(app)
```

Обновите `requirements.txt`:
```
mangum==0.18.0
```

### Шаг 2: Настройка `vercel.json`
```json
{
  "functions": {
    "api/index.py": {
      "runtime": "python3.12"
    }
  },
  "rewrites": [
    { "source": "/(.*)", "destination": "/api/index.py" }
  ]
}
```

### Шаг 3: Развертывание
1. Подключите GitHub репозиторий в Vercel
2. Vercel автоматически развернет проект

## 🖥️ Собственный VPS (Ubuntu/Debian)

### Шаг 1: Настройка сервера
```bash
# Обновление системы
sudo apt update && sudo apt upgrade -y

# Установка Python и зависимостей
sudo apt install python3.12 python3.12-venv python3-pip nginx

# Установка Git
sudo apt install git
```

### Шаг 2: Клонирование проекта
```bash
cd /var/www
sudo git clone https://github.com/ваш-аккаунт/city-complaints-system.git
sudo chown -R $USER:$USER city-complaints-system
cd city-complaints-system
```

### Шаг 3: Настройка виртуального окружения
```bash
python3.12 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pip install gunicorn
```

### Шаг 4: Настройка systemd сервиса
Создайте файл `/etc/systemd/system/complaints.service`:

```ini
[Unit]
Description=Gunicorn для приложения Жалобы жителей
After=network.target

[Service]
User=ваш-пользователь
Group=www-data
WorkingDirectory=/var/www/city-complaints-system
Environment="PATH=/var/www/city-complaints-system/venv/bin"
Environment="SECRET_KEY=ваш-секретный-ключ"
ExecStart=/var/www/city-complaints-system/venv/bin/gunicorn --workers 3 --bind unix:complaints.sock -m 007 main:app

[Install]
WantedBy=multi-user.target
```

Запустите сервис:
```bash
sudo systemctl start complaints
sudo systemctl enable complaints
```

### Шаг 5: Настройка Nginx
Создайте файл `/etc/nginx/sites-available/complaints`:

```nginx
server {
    listen 80;
    server_name ваш-домен.com www.ваш-домен.com;

    location / {
        include proxy_params;
        proxy_pass http://unix:/var/www/city-complaints-system/complaints.sock;
    }

    location /static {
        alias /var/www/city-complaints-system/app/static;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /uploads {
        alias /var/www/city-complaints-system/uploads;
        expires 30d;
        add_header Cache-Control "public";
    }
}
```

Активируйте конфигурацию:
```bash
sudo ln -s /etc/nginx/sites-available/complaints /etc/nginx/sites-enabled
sudo nginx -t
sudo systemctl restart nginx
```

### Шаг 6: SSL сертификат (Let's Encrypt)
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d ваш-домен.com -d www.ваш-домен.com
```

## 🐳 Docker развертывание

### Dockerfile
```dockerfile
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN useradd -m -u 1000 user
USER user

EXPOSE 5000

ENV FLASK_APP=main.py
ENV FLASK_ENV=production
ENV SECRET_KEY=ваш-секретный-ключ

CMD ["gunicorn", "--bind", "0.0.0.0:5000", "main:app"]
```

### Docker Compose
```yaml
version: '3.8'

services:
  web:
    build: .
    ports:
      - "5000:5000"
    environment:
      - SECRET_KEY=${SECRET_KEY}
      - DATABASE_URL=sqlite:///app.db
    volumes:
      - ./instance:/app/instance
      - ./uploads:/app/uploads
    restart: unless-stopped
```

### Запуск
```bash
docker build -t complaints-system .
docker run -p 5000:5000 complaints-system
```

Или с Docker Compose:
```bash
docker-compose up -d
```

## 🔧 Общие настройки для всех платформ

### 1. Настройка базы данных
Для продакшена рекомендуется использовать PostgreSQL или MySQL:

```python
# PostgreSQL
app.config['SQLALCHEMY_DATABASE_URI'] = 'postgresql://user:password@localhost/dbname'

# MySQL
app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql://user:password@localhost/dbname'
```

### 2. Настройка загрузки файлов
Убедитесь что папка `uploads` существует и доступна для записи:

```bash
mkdir -p uploads
chmod 755 uploads
```

### 3. Настройка логирования
Добавьте в `main.py`:

```python
import logging
logging.basicConfig(
    level=logging.WARNING,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
```

### 4. Оптимизация производительности
```python
# В app/__init__.py
app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
    'pool_recycle': 299,
    'pool_pre_ping': True,
}
```

## 🧪 Тестирование развертывания

После развертывания проверьте:

1. **Доступность приложения:**
```bash
curl -I https://ваш-домен.com
```

2. **Статические файлы:**
```bash
curl -I https://ваш-домен.com/static/css/modern.css
```

3. **API эндпоинты:**
```bash
curl https://ваш-домен.com/api/complaints/markers
```

4. **База данных:** Проверьте что демо пользователи созданы.

## 🚨 Устранение неполадок

### Проблема: Приложение не запускается
**Решение:**
```bash
# Проверьте логи
journalctl -u complaints.service

# Проверьте порты
sudo netstat -tlnp | grep :5000
```

### Проблема: Статические файлы не загружаются
**Решение:**
```bash
# Проверьте права
ls -la /var/www/city-complaints-system/app/static/

# Проверьте конфигурацию Nginx
sudo nginx -t
```

### Проблема: Ошибки базы данных
**Решение:**
```bash
# Создайте резервную копию
cp instance/app.db instance/app.db.backup

# Пересоздайте базу данных
rm instance/app.db
python main.py
```

### Проблема: Медленная работа
**Решение:**
1. Включите кэширование статических файлов в Nginx
2. Используйте CDN для статических ресурсов
3. Оптимизируйте запросы к базе данных

## 📊 Мониторинг

### Основные метрики для отслеживания:
1. **Нагрузка CPU и памяти**
2. **Количество активных пользователей**
3. **Количество жалоб в день**
4. **Время ответа сервера**
5. **Ошибки 4xx/5xx**

### Инструменты для мониторинга:
- **UptimeRobot** - мониторинг доступности
- **Google Analytics** - аналитика пользователей
- **Sentry** - отслеживание ошибок
- **Prometheus + Grafana** - метрики сервера

## 🔒 Безопасность

### Обязательные меры:
1. **HTTPS** - всегда используйте SSL
2. **Firewall** - настройте правила доступа
3. **Обновления** - регулярно обновляйте систему
4. **Бэкапы** - регулярное резервное копирование
5. **Мониторинг** - отслеживайте подозрительную активность

## 📈 Масштабирование

### Для роста нагрузки:
1. **Балансировщик нагрузки** - используйте несколько экземпляров приложения
2. **Кэширование** - Redis для сессий и кэша
3. **CDN** - для статических файлов
4. **База данных** - репликация и шардинг

## 🆘 Получение помощи

Если возникли проблемы:
1. Проверьте логи приложения
2. Проверьте документацию платформы хостинга
3. Создайте issue на GitHub
4. Обратитесь в поддержку хостинг-провайдера

---

**🎯 Успешного развертывания!**

**🔧 Помните:** Всегда тестируйте на staging окружении перед продакшеном.

**📚 Дополнительные ресурсы:**
- [Документация Flask](https://flask.palletsprojects.com/)
- [Документация Gunicorn](https://docs.gunicorn.org/)
- [Документация Nginx](https://nginx.org/en/docs/)