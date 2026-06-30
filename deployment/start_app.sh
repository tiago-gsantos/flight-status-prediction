#!/bin/bash

# Function to kill background processes on exit
cleanup() {
    echo "Stopping all services..."
    kill $(jobs -p) 2>/dev/null
    exit
}

trap cleanup SIGINT SIGTERM

echo "Starting Server..."
if [ -d ".venv" ]; then
    source .venv/bin/activate
else
    echo "Virtual environment not found. Please run setup_app.sh first."
    exit 1
fi

# Start Server
cd server
uvicorn main:app --reload --host 0.0.0.0 --port 8000 &
SERVER_PID=$!
echo "Server started with PID: $SERVER_PID"
cd ..

# Start Client
echo "Starting Client..."
cd client
npm run dev &
CLIENT_PID=$!
echo "Client started with PID: $CLIENT_PID"
cd ..

echo "App is running!"
echo "Front-end: http://localhost:5173"
echo "Back-end: http://localhost:8000/docs"
echo "Press Ctrl+C to stop."

wait
