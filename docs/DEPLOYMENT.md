# Enterprise Deployment Guide - AI Personal Time Machine

This guide details the deployment of the AI Personal Time Machine platform across local Docker Compose, AWS Elastic Kubernetes Service (EKS), and Kubernetes environments.

## 1. Local Development Deployment
```bash
# Clone repository
git clone https://github.com/enterprise/ai-personal-time-machine.git
cd ai-personal-time-machine

# Start PostgreSQL and Redis via Docker Compose
docker-compose up -d

# Initialize Backend Virtual Environment & Dependencies
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Run Database Migrations via Alembic
alembic upgrade head

# Start FastAPI Dev Server
uvicorn app.main:app --reload --port 8000
```

## 2. Production Kubernetes & AWS EKS Deployment
```bash
# Create namespace
kubectl create namespace ai-time-machine

# Apply secrets and configmaps
kubectl apply -f infrastructure/k8s/postgres-deployment.yaml
kubectl apply -f infrastructure/k8s/backend-deployment.yaml
kubectl apply -f infrastructure/k8s/hpa-backend.yaml

# Zero-downtime Blue-Green Deployment
kubectl apply -f infrastructure/k8s/blue-green-deploy.yaml
```

## 3. NGINX SSL & Reverse Proxy Setup
- NGINX is configured under `infrastructure/nginx/nginx.conf` to handle SSL/TLS 1.3 termination and WebSocket proxying (`/ws/`).
