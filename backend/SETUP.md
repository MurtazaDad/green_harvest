# Backend Setup Guide

## Quick Start

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Setup Environment Variables
Create `.env` file in backend folder:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/green_harvest
JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRE=24h
JWT_REFRESH_SECRET=your_refresh_token_secret
JWT_REFRESH_EXPIRE=7d
CORS_ORIGIN=http://localhost:3000
```

### 3. Start MongoDB
Make sure MongoDB is running on your system:
```bash
# Windows
mongod

# Mac/Linux
sudo systemctl start mongod
# or
brew services start mongodb-community
```

### 4. Run Server
```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

Server will start on `http://localhost:5000`

## Testing API

### Register User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Ramesh Kumar",
    "email": "ramesh@example.com",
    "password": "password123",
    "phone": "+92 300 0000000",
    "gender": "Male",
    "role": "farmer",
    "farmerProfile": {
      "farmName": "Green Harvest Farm",
      "location": "Nashik, Maharashtra"
    }
  }'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ramesh@example.com",
    "password": "password123"
  }'
```

### Get Products (Public)
```bash
curl http://localhost:5000/api/products
```

### Create Product (Seller - Requires Auth)
```bash
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "Organic Tomatoes",
    "description": "Fresh organic tomatoes",
    "price": 30,
    "unit": "kg",
    "quantity": 50,
    "category": "Vegetables",
    "emoji": "🍅"
  }'
```

## API Base URL
```
http://localhost:5000/api
```

## Health Check
```bash
curl http://localhost:5000/api/health
```

## Next Steps

1. ✅ Backend is ready
2. Update React Native app to use this API
3. Replace mock data in contexts with API calls
4. Test all endpoints
5. Deploy backend to production

## Notes

- All protected routes require JWT token
- Token expires in 24 hours (configurable)
- Refresh token expires in 7 days
- Rate limiting: 100 requests per 15 minutes per IP

