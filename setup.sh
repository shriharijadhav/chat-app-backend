#!/bin/bash

# ===========================================
# CHAT APP BACKEND - SETUP SCRIPT
# ===========================================

echo "🚀 Setting up Chat App Backend..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Node.js and npm are installed"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Create .env file from example
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp env.example .env
    echo "✅ .env file created. Please update the values in .env file."
else
    echo "⚠️  .env file already exists. Skipping creation."
fi

# Check if MongoDB is running
echo "🍃 Checking MongoDB connection..."
if command -v mongod &> /dev/null; then
    echo "✅ MongoDB is installed"
    echo "💡 Make sure MongoDB is running: sudo systemctl start mongod"
else
    echo "⚠️  MongoDB not found. Please install MongoDB:"
    echo "   - macOS: brew install mongodb-community"
    echo "   - Ubuntu: sudo apt-get install mongodb"
    echo "   - Or use Docker: docker run -d -p 27017:27017 --name mongodb mongo:latest"
fi

# Create uploads directory
echo "📁 Creating uploads directory..."
mkdir -p uploads

# Create logs directory
echo "📁 Creating logs directory..."
mkdir -p logs

echo ""
echo "🎉 Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Update the .env file with your configuration"
echo "2. Start MongoDB (if not already running)"
echo "3. Run: npm run seed (to populate database with demo data)"
echo "4. Run: npm run dev (to start the development server)"
echo ""
echo "🔗 The server will be available at: http://localhost:8000"
echo "📚 API documentation will be available at: http://localhost:8000/api-docs"
echo ""
echo "📧 Demo accounts (after seeding):"
echo "   - demo@example.com / password"
echo "   - alice@example.com / password"
echo "   - bob@example.com / password"
echo "   - charlie@example.com / password"
