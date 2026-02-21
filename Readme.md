# 🎬 YouTube-like Backend Project

*A Scalable YouTube-Like Backend API built with Node.js & Express*

---

## 📌 Project Overview

YouTube-like Backend Project is a RESTful backend API inspired by YouTube.
It supports user authentication, video management, subscriptions, likes, comments, and secure media handling.

This project demonstrates:

* Backend architecture design
* JWT Authentication & Authorization
* File upload handling
* REST API development
* Database schema design
* Production-ready error handling

---

## 🚀 Tech Stack

* **Node.js**
* **Express.js**
* **MongoDB**
* **Mongoose**
* **JWT (JSON Web Tokens)**
* **Multer (File Uploads)**
* **Cloudinary (Media Storage)**
* **bcrypt (Password Hashing)**
* **cookie-parser**
* **cors**
* **dotenv**
* **mongoose-aggregate-paginate-v2**
---

## 🔐 Features

### 👤 User Features

* Register User
* Login User
* Logout User
* Update Profile
* Upload Avatar
* JWT-based Authentication

### 🎥 Video Features

* Upload Video
* Update Video
* Delete Video
* Like / Unlike Video
* View Count Handling

### 💬 Comment Features

* Add Comment
* Update Comment
* Delete Comment

### 🔔 Subscription System

* Subscribe to Channel
* Unsubscribe
* Get Subscriber List

---

## 🔑 Authentication Flow

1. User logs in.
2. Server generates:

   * Access Token (short expiry)
   * Refresh Token (long expiry)
3. Tokens are stored securely.
4. Protected routes verify JWT using middleware.

---

## ⚡ Error Handling

* Custom `ApiError` class
* Centralized error middleware
* `asyncHandler` to avoid try-catch repetition
* Structured API responses using `ApiResponse`

---

## 🧠 What I Learned

* Designing scalable backend architecture
* JWT authentication system
* Secure password hashing
* File handling using Multer
* Cloud storage integration
* Clean code structuring
* Production-level error handling

---