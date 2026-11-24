#!/bin/bash
echo "=== Stopping overAi Services ==="

# 1. Stop Spring Boot Backend on port 8081
if lsof -ti :8081 > /dev/null 2>&1; then
  echo "Stopping Backend (port 8081)..."
  lsof -ti :8081 | xargs kill -9 2>/dev/null
  echo "Backend stopped."
else
  echo "Backend is not running."
fi

# 2. Stop Frontend dev server on port 5173
if lsof -ti :5173 > /dev/null 2>&1; then
  echo "Stopping Frontend (port 5173)..."
  lsof -ti :5173 | xargs kill -9 2>/dev/null
  echo "Frontend stopped."
else
  echo "Frontend is not running."
fi

# 3. Optional: Stop PostgreSQL Docker container
read -p "Do you also want to stop the PostgreSQL container? (y/N): " stop_docker
if [[ "$stop_docker" =~ ^[Yy]$ ]]; then
  echo "Stopping PostgreSQL container..."
  docker compose down
  echo "PostgreSQL container stopped."
else
  echo "PostgreSQL container left running."
fi

echo "=== All requested services stopped! ==="
