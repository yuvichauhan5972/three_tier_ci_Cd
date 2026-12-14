#!/usr/bin/env bash
set -euo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run with: sudo ./bootstrap-ec2.sh"
  exit 1
fi

if [[ -f /etc/student-app/app.env ]]; then
  echo "/etc/student-app/app.env already exists. Refusing to overwrite database credentials."
  exit 1
fi

read -r -s -p "Enter a strong MySQL password for studentuser: " DB_PASSWORD
echo
if [[ ${#DB_PASSWORD} -lt 12 ]]; then
  echo "Use a password with at least 12 characters."
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y nginx mysql-server openjdk-17-jre-headless rsync curl

mysql <<SQL
CREATE DATABASE IF NOT EXISTS student_db;
CREATE USER IF NOT EXISTS 'studentuser'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
ALTER USER 'studentuser'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX
ON student_db.* TO 'studentuser'@'localhost';
FLUSH PRIVILEGES;
SQL

install -d -o ubuntu -g ubuntu /opt/student-app
install -d -o www-data -g www-data /var/www/student-app
install -d -m 700 /etc/student-app

cat > /etc/student-app/app.env <<EOF
DB_URL=jdbc:mysql://localhost:3306/student_db
DB_USERNAME=studentuser
DB_PASSWORD=${DB_PASSWORD}
EOF
chmod 600 /etc/student-app/app.env
chown root:root /etc/student-app/app.env
unset DB_PASSWORD

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
install -m 644 "${SCRIPT_DIR}/nginx.conf" /etc/nginx/sites-available/student-app
ln -sfn /etc/nginx/sites-available/student-app /etc/nginx/sites-enabled/student-app
rm -f /etc/nginx/sites-enabled/default

cat > /etc/systemd/system/student-api.service <<'SERVICE'
[Unit]
Description=Student Management Spring Boot API
After=network.target mysql.service

[Service]
User=ubuntu
WorkingDirectory=/opt/student-app
EnvironmentFile=/etc/student-app/app.env
ExecStart=/usr/bin/java -jar /opt/student-app/app.jar
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
SERVICE

systemctl daemon-reload
systemctl enable nginx mysql student-api
nginx -t
systemctl restart mysql nginx

echo "EC2 bootstrap completed. Deploy the first application build from GitHub Actions."
