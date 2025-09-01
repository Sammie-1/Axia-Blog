# Axia Blog Platform

A full-featured blogging platform built with Node.js, Express, and MongoDB. Features user authentication, blog post management, commenting system, and role-based permissions.

## Features

- **User Management**: Registration, login, and profile management
- **Blog Posts**: CRUD operations with draft/published status
- **Comment System**: Nested comments with moderation
- **Role-Based Access**: Admin and regular user permissions
- **Search & Filtering**: Text search and tag-based filtering
- **Pagination**: Efficient data loading for large datasets
- **Security**: JWT authentication, rate limiting, and input validation

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Express-validator
- **Security**: Helmet, CORS, Rate limiting
- **Password Hashing**: bcryptjs

## Project Structure

```
axia-blog/
├── models/           # MongoDB schemas
│   ├── User.js      # User model with authentication
│   ├── Blog.js      # Blog post model
│   └── Comment.js   # Comment model
├── routes/           # API route handlers
│   ├── auth.js      # Authentication routes
│   ├── blogs.js     # Blog post routes
│   └── comments.js  # Comment routes
├── middleware/       # Custom middleware
│   ├── auth.js      # JWT authentication
│   └── validation.js # Input validation
├── server.js        # Main server file
├── package.json     # Dependencies
└── env.example      # Environment variables template
```

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd axia-blog
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment Configuration**

   ```bash
   cp env.example .env
   ```

   Edit `.env` file with your configuration:

   ```env
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/axia-blog
   JWT_SECRET=your-super-secret-jwt-key-here
   JWT_EXPIRES_IN=7d
   ```

4. **Start MongoDB**

   ```bash
   # Local MongoDB
   mongod

   # Or use MongoDB Atlas cloud service
   ```

5. **Run the application**

   ```bash
   # Development mode
   npm run dev

   # Production mode
   npm start
   ```

The server will start on `http://localhost:3000`

## API Endpoints

### Authentication

| Method | Endpoint             | Description         | Auth Required |
| ------ | -------------------- | ------------------- | ------------- |
| POST   | `/api/auth/register` | User registration   | No            |
| POST   | `/api/auth/login`    | User login          | No            |
| GET    | `/api/auth/profile`  | Get user profile    | Yes           |
| PUT    | `/api/auth/profile`  | Update user profile | Yes           |

### Blog Posts

| Method | Endpoint                   | Description         | Auth Required      |
| ------ | -------------------------- | ------------------- | ------------------ |
| POST   | `/api/blogs`               | Create blog post    | Yes (User/Admin)   |
| GET    | `/api/blogs`               | Get published posts | No                 |
| GET    | `/api/blogs/:id`           | Get single post     | No (for published) |
| PUT    | `/api/blogs/:id`           | Update post         | Yes (Author/Admin) |
| DELETE | `/api/blogs/:id`           | Delete post         | Yes (Author/Admin) |
| GET    | `/api/blogs/user/my-posts` | Get user's posts    | Yes (User)         |
| GET    | `/api/blogs/admin/all`     | Get all posts       | Yes (Admin)        |

### Comments

| Method | Endpoint                         | Description       | Auth Required      |
| ------ | -------------------------------- | ----------------- | ------------------ |
| POST   | `/api/comments`                  | Create comment    | Yes (User/Admin)   |
| GET    | `/api/comments/blog/:blogId`     | Get post comments | No                 |
| PUT    | `/api/comments/:id`              | Update comment    | Yes (Author/Admin) |
| DELETE | `/api/comments/:id`              | Delete comment    | Yes (Author/Admin) |
| PATCH  | `/api/comments/:id/moderate`     | Moderate comment  | Yes (Admin)        |
| GET    | `/api/comments/admin/moderation` | Get all comments  | Yes (Admin)        |

## Usage Examples

### User Registration

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

### User Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Create Blog Post

```bash
curl -X POST http://localhost:3000/api/blogs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "title": "My First Blog Post",
    "content": "This is the content of my blog post...",
    "tags": ["technology", "programming"],
    "status": "published"
  }'
```

### Add Comment

```bash
curl -X POST http://localhost:3000/api/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "content": "Great article!",
    "blog": "BLOG_ID_HERE"
  }'
```

## Environment Variables

| Variable                  | Description               | Default                             |
| ------------------------- | ------------------------- | ----------------------------------- |
| `PORT`                    | Server port               | 3000                                |
| `MONGODB_URI`             | MongoDB connection string | mongodb://localhost:27017/axia-blog |
| `JWT_SECRET`              | Secret key for JWT tokens | Required                            |
| `JWT_EXPIRES_IN`          | JWT token expiration      | 7d                                  |
| `NODE_ENV`                | Environment mode          | development                         |
| `RATE_LIMIT_WINDOW_MS`    | Rate limit window         | 900000 (15 min)                     |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window   | 100                                 |

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcryptjs for secure password storage
- **Input Validation**: Express-validator for request validation
- **Rate Limiting**: Prevents abuse and DDoS attacks
- **CORS Protection**: Configurable cross-origin resource sharing
- **Helmet**: Security headers for Express applications
- **Role-Based Access Control**: Granular permission system

## Database Models

### User Model

- Username, email, password
- Role-based permissions (user/admin)
- Account status management
- Timestamps for audit trails

### Blog Model

- Title, content, excerpt
- Author reference
- Status management (draft/published/archived)
- Tags and featured flags
- Read time estimation
- Full-text search indexing

### Comment Model

- Content and author reference
- Blog post association
- Nested comment support
- Moderation status
- Edit tracking

## Development

### Running Tests

```bash
npm test
```

### Code Quality

The project follows Node.js best practices:

- ES6+ syntax
- Async/await for asynchronous operations
- Proper error handling
- Input validation
- Security best practices

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For questions or issues, please open an issue on the repository.
