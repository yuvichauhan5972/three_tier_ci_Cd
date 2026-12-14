# Three-Tier Student Management CI/CD

A starter project containing:
- React + Vite frontend
- Java 17 + Spring Boot REST API
- MySQL database
- GitHub Actions build/test/deploy workflow
- Ubuntu EC2 bootstrap script, Nginx config, and systemd service

## Architecture

Browser -> Nginx (port 80) -> React static files
                         -> /api/* -> Spring Boot (127.0.0.1:8080) -> MySQL

## 1. GitHub repository

Create an empty GitHub repository and push this project to its `main` branch.

## 2. EC2 prerequisites

Launch Ubuntu 22.04/24.04 EC2. Security group:
- TCP 22: restrict to your administration IP (deployment access must also be allowed)
- TCP 80: 0.0.0.0/0
- TCP 443: 0.0.0.0/0 when HTTPS is configured

Do not expose ports 3306 or 8080 publicly.

Copy the infrastructure directory to EC2, then run the bootstrap script once:
```bash
scp -i YOUR_KEY.pem -r infrastructure ubuntu@YOUR_EC2_IP:/home/ubuntu/
ssh -i YOUR_KEY.pem ubuntu@YOUR_EC2_IP
cd /home/ubuntu/infrastructure
chmod +x bootstrap-ec2.sh
sudo ./bootstrap-ec2.sh
```
The script installs Java, Nginx and MySQL, asks for a database password, creates the database/user, writes `/etc/student-app/app.env`, installs Nginx and systemd configuration, and creates deployment directories. Keep the database password safe. The bootstrap script is intended for a fresh Ubuntu EC2 instance.

## 3. GitHub Actions secrets

Repository -> Settings -> Secrets and variables -> Actions -> New repository secret:
- `EC2_HOST`: EC2 public IP or DNS name
- `EC2_USER`: normally `ubuntu`
- `EC2_SSH_KEY`: entire private key PEM contents

The EC2 SSH security-group rule must permit SSH from your GitHub runner. GitHub-hosted runner IPs change; for production, prefer a self-hosted runner in a private network or AWS Systems Manager rather than opening SSH broadly.

The workflow assumes the EC2 `ubuntu` user can run the required `sudo` commands without an interactive password, as on standard Ubuntu EC2 images.

## 4. Deploy

Commit and push:
```bash
git add .
git commit -m "Add three-tier student application"
git branch -M main
git remote add origin https://github.com/YOUR-USER/YOUR-REPO.git
git push -u origin main
```
Pushes to `main` run `.github/workflows/deploy.yml`. Pull requests to `main` run CI but do not deploy.

## 5. Open the app

Visit `http://YOUR_EC2_PUBLIC_IP`.

Add a student using the form. The React app calls `/api/students`; Nginx proxies that path to Spring Boot; Spring Boot persists records in MySQL.

## 6. Useful EC2 checks

```bash
sudo systemctl status nginx
sudo systemctl status student-api
sudo systemctl status mysql
sudo journalctl -u student-api -n 100 --no-pager
curl http://127.0.0.1:8080/actuator/health
curl -I http://127.0.0.1/
```

## Notes and production hardening

- This is a learning starter, not a production-hardened deployment.
- Database data is persistent; deployments replace application files, not the database.
- `spring.jpa.hibernate.ddl-auto=update` is convenient for this demo. Use Flyway/Liquibase migrations for production.
- Add HTTPS, backups, monitoring, rollback, least-privilege IAM, protected deployment environments, and a safer deployment channel before production use.
- The bootstrap script is a one-time EC2 setup; this workflow automates subsequent application builds and deployments. Terraform can be added to provision AWS infrastructure automatically.
