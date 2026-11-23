#!/bin/bash
echo "Starting PostgreSQL container if not running..."
docker compose up -d

echo "Starting Spring Boot backend..."
nohup ./mvnw spring-boot:run > backend.log 2>&1 &

echo "Waiting for Spring Boot to be healthy on port 8081..."
for i in {1..30}; do
  if curl -s http://localhost:8081/document > /dev/null 2>&1; then
    echo "Backend is UP on http://localhost:8081!"
    break
  fi
  sleep 1
done

echo "Starting Frontend dev server..."
cd overai-frontend
nohup npm run dev -- --port 5173 --host > frontend.log 2>&1 &

echo "Waiting for Frontend on port 5173..."
for i in {1..15}; do
  if lsof -i :5173 > /dev/null 2>&1; then
    echo "Frontend is UP on http://localhost:5173!"
    break
  fi
  sleep 1
done

echo "=== All services are running! ==="
echo "Frontend: http://localhost:5173"
echo "Backend:  http://localhost:8081"
echo "Swagger:  http://localhost:8081/swagger-ui.html"
