#!/bin/bash
set -e

echo "Setting up Server..."
if [ ! -d ".venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv .venv
fi

source .venv/bin/activate
echo "Installing server dependencies..."
pip install -r server/requirements.txt

echo "Setting up Client..."
cd client
echo "Installing client dependencies..."
npm install

echo "Setup complete!"
