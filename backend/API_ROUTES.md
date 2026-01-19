# Complete API Routes Documentation

Yeh document sabhi available API endpoints ki complete list hai jo farmer aur seller UI ke according banaye gaye hain.

## Base URL
```
http://localhost:5000/api
```

## Authentication

### Register
- **POST** `/auth/register`
- **Body:** `{ name, email, password, phone, gender, role, farmerProfile/sellerProfile/mentorProfile }`

### Login
- **POST** `/auth/login`
- **Body:** `{ email, password }`

### Logout
- **POST** `/auth/logout`
- **Headers:** `Authorization: Bearer <token>`

### Get Current User
- **GET** `/auth/me`
- **Headers:** `Authorization: Bearer <token>`

---

## User Profile

### Get Profile
- **GET** `/users/profile`
- **Headers:** `Authorization: Bearer <token>`

### Update Profile
- **PUT** `/users/profile`
- **Headers:** `Authorization: Bearer <token>`
- **Body:** `{ name, phone, gender, farmerProfile/sellerProfile }`

### Update Avatar
- **PUT** `/users/avatar`
- **Headers:** `Authorization: Bearer <token>`
- **Body:** `{ avatar: "url" }`

### Change Password
- **PUT** `/users/password`
- **Headers:** `Authorization: Bearer <token>`
- **Body:** `{ currentPassword, newPassword }`

---

## Products

### Get All Products
- **GET** `/products?sellerId=&category=&status=&search=&page=&limit=`
- **Public**

### Get Single Product
- **GET** `/products/:id`
- **Public**

### Create Product
- **POST** `/products`
- **Headers:** `Authorization: Bearer <token>` (Seller only)
- **Body:** `{ name, description, price, unit, quantity, category, images, emoji, tags }`

### Update Product
- **PUT** `/products/:id`
- **Headers:** `Authorization: Bearer <token>` (Seller only)

### Delete Product
- **DELETE** `/products/:id`
- **Headers:** `Authorization: Bearer <token>` (Seller only)

### Get Seller Products
- **GET** `/products/sellers/:sellerId/products`
- **Public**

---

## Orders

### Create Order
- **POST** `/orders`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)
- **Body:** `{ sellerId, items, deliveryAddress, paymentMethod, notes }`

### Get All Orders
- **GET** `/orders?status=&page=&limit=`
- **Headers:** `Authorization: Bearer <token>`

### Get Single Order
- **GET** `/orders/:id`
- **Headers:** `Authorization: Bearer <token>`

### Update Order Status
- **PUT** `/orders/:id/status`
- **Headers:** `Authorization: Bearer <token>` (Seller only)
- **Body:** `{ status, notes }`

### Cancel Order
- **POST** `/orders/:id/cancel`
- **Headers:** `Authorization: Bearer <token>`
- **Body:** `{ reason }`

---

## Cart

### Get Cart
- **GET** `/cart`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)

### Add Item to Cart
- **POST** `/cart/items`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)
- **Body:** `{ productId, quantity }`

### Update Item Quantity
- **PUT** `/cart/items/:productId`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)
- **Body:** `{ quantity }`

### Remove Item from Cart
- **DELETE** `/cart/items/:productId`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)

### Clear Cart
- **DELETE** `/cart`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)

---

## Reviews

### Create Review
- **POST** `/reviews`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)
- **Body:** `{ productId, orderId, rating, text }`

### Get Product Reviews
- **GET** `/reviews/products/:productId?status=&rating=&sort=&page=&limit=`
- **Public**

### Get Single Review
- **GET** `/reviews/:id`
- **Public**

### Update Review
- **PUT** `/reviews/:id`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)

### Delete Review
- **DELETE** `/reviews/:id`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)

### Mark Review as Helpful
- **POST** `/reviews/:id/helpful`
- **Headers:** `Authorization: Bearer <token>`

### Get Seller Product Reviews
- **GET** `/reviews/sellers/products/reviews`
- **Headers:** `Authorization: Bearer <token>` (Seller only)

---

## Messages/Conversations

### Get All Conversations
- **GET** `/conversations?type=&status=`
- **Headers:** `Authorization: Bearer <token>`

### Get Single Conversation
- **GET** `/conversations/:id`
- **Headers:** `Authorization: Bearer <token>`

### Create Conversation
- **POST** `/conversations`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)
- **Body:** `{ sellerId, type, orderId, subject }`

### Create Conversation from Order
- **GET** `/conversations/from-order?orderId=&type=`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)

### Get Conversation Messages
- **GET** `/conversations/:conversationId/messages?page=&limit=`
- **Headers:** `Authorization: Bearer <token>`

### Send Message
- **POST** `/conversations/:conversationId/messages`
- **Headers:** `Authorization: Bearer <token>`
- **Body:** `{ text }`

### Mark Messages as Read
- **PUT** `/conversations/:conversationId/messages/read`
- **Headers:** `Authorization: Bearer <token>`

---

## Return Requests

### Request Return
- **POST** `/orders/:id/return`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)
- **Body:** `{ reason, details, items }`

### Approve Return
- **PUT** `/orders/:id/return/approve`
- **Headers:** `Authorization: Bearer <token>` (Seller only)
- **Body:** `{ pickupDate, pickupAddress }`

### Reject Return
- **PUT** `/orders/:id/return/reject`
- **Headers:** `Authorization: Bearer <token>` (Seller only)
- **Body:** `{ rejectionReason }`

### Mark Return as Picked Up
- **PUT** `/orders/:id/return/picked-up`
- **Headers:** `Authorization: Bearer <token>` (Seller only)

---

## Complaints

### Submit Complaint
- **POST** `/orders/:id/complaint`
- **Headers:** `Authorization: Bearer <token>` (Farmer only)
- **Body:** `{ subject, details, category, priority }`

### Resolve Complaint
- **PUT** `/orders/:id/complaint/resolve`
- **Headers:** `Authorization: Bearer <token>` (Seller only)
- **Body:** `{ resolution }`

### Get Seller Complaints
- **GET** `/sellers/complaints?status=&priority=&page=&limit=`
- **Headers:** `Authorization: Bearer <token>` (Seller only)

---

## Seller Dashboard

### Get Dashboard Stats
- **GET** `/sellers/dashboard`
- **Headers:** `Authorization: Bearer <token>` (Seller only)

### Get Seller Returns
- **GET** `/sellers/returns?status=&page=&limit=`
- **Headers:** `Authorization: Bearer <token>` (Seller only)

---

## Response Format

### Success Response
```json
{
  "success": true,
  "data": { /* resource data */ },
  "message": "Operation successful"
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message"
}
```

---

## Notes

- All protected routes require JWT token in header: `Authorization: Bearer <token>`
- Role-based access control is enforced (farmer, seller, mentor)
- Pagination is available on list endpoints (page, limit)
- All timestamps are in ISO format
- File uploads (avatars, product images) should be handled via multipart/form-data

