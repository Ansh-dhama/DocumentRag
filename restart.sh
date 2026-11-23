#!/bin/bash
echo "=== Restarting overAi Services ==="

# 1. Kill any existing instances on port 8081 (Backend) and 5173 (Frontend)
echo "Stopping existing Backend (8081) and Frontend (5173)..."
lsof -ti :8081 | xargs kill -9 2>/dev/null
lsof -ti :5173 | xargs kill -9 2>/dev/null

# 2. Ensure PostgreSQL pgvector container is running
echo "Ensuring PostgreSQL pgvector container is up..."
docker compose up -d

# 3. Start Spring Boot Backend
echo "Starting Spring Boot Backend on port 8081..."
nohup ./mvnw spring-boot:run > backend.log 2>&1 &

echo "Waiting for Backend to start..."
for i in {1..30}; do
  if curl -s http://localhost:8081/document > /dev/null 2>&1; then
    echo " Backend is ready at http://localhost:8081"
    break
  fi
  sleep 1
done

# 4. Start Vite Frontend
echo "Starting overAi Frontend on port 5173..."
cd overai-frontend
nohup npm run dev -- --port 5173 --host > frontend.log 2>&1 &
cd ..

echo "Waiting for Frontend to start..."
for i in {1..15}; do
  if lsof -i :5173 > /dev/null 2>&1; then
    echo " Frontend is ready at http://localhost:5173"
    break
  fi
  sleep 1
done

echo ""
echo "=== All services restarted successfully! ==="
echo " Web App:     http://localhost:5173"
echo " API Docs:    http://localhost:8081/swagger-ui.html"
echo " Backend API: http://localhost:8081"
