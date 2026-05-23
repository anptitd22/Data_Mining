# syntax=docker/dockerfile:1

#############################
# 1) Build Frontend (Vite)
#############################
FROM node:20-alpine AS fe-build

WORKDIR /app/FE
COPY FE/package.json FE/package-lock.json* ./
RUN npm ci

COPY FE/ ./
RUN npm run build


#############################
# 2) Backend + runtime
#############################
FROM python:3.11-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# System deps (minimal). Some ML deps may need extra libs; keep this lean and add only if build fails.
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    nginx \
    supervisor \
    gcc \
    g++ \
    python3-dev \
  && rm -rf /var/lib/apt/lists/*

# Install backend deps
COPY BE/requirements.txt /app/BE/requirements.txt
RUN pip install --no-cache-dir -r /app/BE/requirements.txt

# Copy backend source
COPY BE/ /app/BE/

# Copy built frontend
COPY --from=fe-build /app/FE/dist /app/FE/dist

# Nginx config (serves FE and reverse-proxy /api -> BE)
COPY deploy/nginx-app.conf /etc/nginx/conf.d/default.conf

# Supervisord config (runs nginx + uvicorn)
COPY deploy/supervisord.conf /etc/supervisor/conf.d/supervisord.conf

# Ensure nginx runtime dirs exist
RUN mkdir -p /run/nginx

EXPOSE 80

# Runtime knobs
ENV API_HOST=127.0.0.1 \
    API_PORT=8000 \
    UVICORN_WORKERS=1

CMD ["/usr/bin/supervisord", "-n"]
