# Green Harvest Backend API

Backend API for Green Harvest - Farmer and Seller Platform built with Node.js, Express, and MongoDB.

## Features

- ✅ User Authentication (JWT)
- ✅ Role-based Access Control (Farmer, Seller, Mentor)
- ✅ Product Management
- ✅ Order Management
- ✅ Shopping Cart
- ✅ Reviews & Ratings
- ✅ Messaging System
- ✅ Complaints & Returns

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing

## Installation

1. Install dependencies:
```bash
cd backend
npm install
```

2. Create `.env` file:
```bash
cp .env.example .env
```

3. Update `.env` with your configuration:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/green_harvest
JWT_SECRET=your_secret_key
```

4. Start the server:
```bash
# Development
npm run dev

# Production
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get single product
- `POST /api/products` - Create product (Seller)
- `PUT /api/products/:id` - Update product (Seller)
- `DELETE /api/products/:id` - Delete product (Seller)

### Orders
- `POST /api/orders` - Create order (Farmer)
- `GET /api/orders` - Get all orders
- `GET /api/orders/:id` - Get single order
- `PUT /api/orders/:id/status` - Update order status (Seller)
- `POST /api/orders/:id/cancel` - Cancel order

### Cart
- `GET /api/cart` - Get cart (Farmer)
- `POST /api/cart/items` - Add item to cart
- `PUT /api/cart/items/:productId` - Update item quantity
- `DELETE /api/cart/items/:productId` - Remove item
- `DELETE /api/cart` - Clear cart

## Project Structure

```
backend/
├── config/
│   └── database.js          # MongoDB connection
├── controllers/
│   ├── authController.js
│   ├── productController.js
│   ├── orderController.js
│   └── cartController.js
├── middleware/
│   ├── auth.js             # Authentication middleware
│   └── errorHandler.js      # Error handling
├── models/
│   ├── User.js
│   ├── Product.js
│   ├── Order.js
│   ├── Cart.js
│   ├── Review.js
│   ├── Conversation.js
│   └── Message.js
├── routes/
│   ├── auth.js
│   ├── products.js
│   ├── orders.js
│   └── cart.js
├── utils/
│   ├── asyncHandler.js
│   └── ErrorResponse.js
├── server.js               # Entry point
└── package.json
```

## Environment Variables

- `PORT` - Server port (default: 5000)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - JWT secret key
- `JWT_EXPIRE` - JWT expiration time
- `CORS_ORIGIN` - CORS allowed origin

## Authentication

All protected routes require JWT token in header:
```
Authorization: Bearer <token>
```

## Error Handling

All errors are returned in this format:
```json
{
  "success": false,
  "error": "Error message"
}
```

## License

ISC

