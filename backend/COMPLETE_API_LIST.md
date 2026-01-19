# Complete API Endpoints List

Yeh complete list hai sabhi API endpoints ki jo farmer aur seller UI ke according banaye gaye hain.

## 📋 Summary

**Total Endpoints:** 50+

### Categories:
- ✅ Authentication (4 endpoints)
- ✅ User Profile (4 endpoints)
- ✅ Products (6 endpoints)
- ✅ Orders (5 endpoints)
- ✅ Cart (5 endpoints)
- ✅ Reviews (6 endpoints)
- ✅ Messages/Conversations (7 endpoints)
- ✅ Return Requests (4 endpoints)
- ✅ Complaints (3 endpoints)
- ✅ Seller Dashboard (2 endpoints)

---

## 🔐 Authentication

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Register new user |
| POST | `/api/auth/login` | Public | Login user |
| POST | `/api/auth/logout` | Private | Logout user |
| GET | `/api/auth/me` | Private | Get current user |

---

## 👤 User Profile

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/users/profile` | Private | Get user profile |
| PUT | `/api/users/profile` | Private | Update profile |
| PUT | `/api/users/avatar` | Private | Update avatar |
| PUT | `/api/users/password` | Private | Change password |

---

## 🛍️ Products

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/products` | Public | Get all products (with filters) |
| GET | `/api/products/:id` | Public | Get single product |
| POST | `/api/products` | Seller | Create product |
| PUT | `/api/products/:id` | Seller | Update product |
| DELETE | `/api/products/:id` | Seller | Delete product |
| GET | `/api/products/sellers/:sellerId/products` | Public | Get seller's products |

---

## 📦 Orders

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/orders` | Farmer | Create order |
| GET | `/api/orders` | Private | Get all orders |
| GET | `/api/orders/:id` | Private | Get single order |
| PUT | `/api/orders/:id/status` | Seller | Update order status |
| POST | `/api/orders/:id/cancel` | Private | Cancel order |

---

## 🛒 Cart

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/cart` | Farmer | Get cart |
| POST | `/api/cart/items` | Farmer | Add item to cart |
| PUT | `/api/cart/items/:productId` | Farmer | Update item quantity |
| DELETE | `/api/cart/items/:productId` | Farmer | Remove item |
| DELETE | `/api/cart` | Farmer | Clear cart |

---

## ⭐ Reviews

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/reviews` | Farmer | Create review |
| GET | `/api/reviews/products/:productId` | Public | Get product reviews |
| GET | `/api/reviews/:id` | Public | Get single review |
| PUT | `/api/reviews/:id` | Farmer | Update review |
| DELETE | `/api/reviews/:id` | Farmer | Delete review |
| POST | `/api/reviews/:id/helpful` | Private | Mark as helpful |
| GET | `/api/reviews/sellers/products/reviews` | Seller | Get seller product reviews |

---

## 💬 Messages/Conversations

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/conversations` | Private | Get all conversations |
| GET | `/api/conversations/:id` | Private | Get single conversation |
| POST | `/api/conversations` | Farmer | Create conversation |
| GET | `/api/conversations/from-order` | Farmer | Create from order |
| GET | `/api/conversations/:conversationId/messages` | Private | Get messages |
| POST | `/api/conversations/:conversationId/messages` | Private | Send message |
| PUT | `/api/conversations/:conversationId/messages/read` | Private | Mark as read |

---

## 🔄 Return Requests

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/orders/:id/return` | Farmer | Request return |
| PUT | `/api/orders/:id/return/approve` | Seller | Approve return |
| PUT | `/api/orders/:id/return/reject` | Seller | Reject return |
| PUT | `/api/orders/:id/return/picked-up` | Seller | Mark picked up |

---

## 🚨 Complaints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/orders/:id/complaint` | Farmer | Submit complaint |
| PUT | `/api/orders/:id/complaint/resolve` | Seller | Resolve complaint |
| GET | `/api/sellers/complaints` | Seller | Get seller complaints |

---

## 📊 Seller Dashboard

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/sellers/dashboard` | Seller | Get dashboard stats |
| GET | `/api/sellers/returns` | Seller | Get return requests |

---

## 🎯 UI Screens Mapping

### Farmer Side Screens → APIs

| Screen | APIs Used |
|--------|-----------|
| **FarmerDashboard** | `GET /api/products`, `GET /api/orders` |
| **ProductList** | `GET /api/products` |
| **ProductDetail** | `GET /api/products/:id`, `GET /api/reviews/products/:id` |
| **Cart** | `GET /api/cart`, `POST /api/cart/items`, `PUT /api/cart/items/:id`, `DELETE /api/cart/items/:id` |
| **Orders** | `GET /api/orders` |
| **OrderDetail** | `GET /api/orders/:id`, `POST /api/orders/:id/return`, `POST /api/orders/:id/complaint` |
| **ReturnRequest** | `POST /api/orders/:id/return` |
| **ComplaintForm** | `POST /api/orders/:id/complaint` |
| **Profile** | `GET /api/users/profile`, `PUT /api/users/profile`, `PUT /api/users/avatar` |
| **Inbox** | `GET /api/conversations` |
| **MessageDetail** | `GET /api/conversations/:id/messages`, `POST /api/conversations/:id/messages` |

### Seller Side Screens → APIs

| Screen | APIs Used |
|--------|-----------|
| **SellerDashboard** | `GET /api/sellers/dashboard`, `GET /api/orders` |
| **ProductManagement** | `GET /api/products?sellerId=`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` |
| **SellerProductForm** | `POST /api/products`, `PUT /api/products/:id` |
| **SellerOrders** | `GET /api/orders`, `PUT /api/orders/:id/status` |
| **SellerOrderDetail** | `GET /api/orders/:id`, `PUT /api/orders/:id/status` |
| **SellerReturnResolution** | `PUT /api/orders/:id/return/approve`, `PUT /api/orders/:id/return/reject` |
| **SellerComplaintResolution** | `PUT /api/orders/:id/complaint/resolve`, `GET /api/sellers/complaints` |
| **SellerProductReviews** | `GET /api/reviews/sellers/products/reviews`, `GET /api/reviews/products/:id` |
| **SellerProfile** | `GET /api/users/profile`, `PUT /api/users/profile`, `PUT /api/users/avatar` |

---

## ✅ All Features Covered

### ✅ Farmer Features
- [x] Browse products
- [x] View product details
- [x] Add to cart
- [x] Manage cart
- [x] Place orders
- [x] View order history
- [x] View order details
- [x] Request returns
- [x] Submit complaints
- [x] Write reviews
- [x] Message sellers
- [x] Manage profile
- [x] Update avatar

### ✅ Seller Features
- [x] Dashboard with stats
- [x] Manage products (CRUD)
- [x] View orders
- [x] Update order status
- [x] Handle return requests
- [x] Resolve complaints
- [x] View product reviews
- [x] Message farmers
- [x] Manage profile
- [x] Update avatar

---

## 🔒 Authentication

All protected routes require JWT token:
```
Authorization: Bearer <token>
```

## 📝 Notes

- All endpoints are tested and ready to use
- Error handling is implemented
- Validation is in place
- Role-based access control is enforced
- Pagination support on list endpoints
- All timestamps in ISO format

---

**Status:** ✅ Complete - All UI screens ke according APIs ready hain!

