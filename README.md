# School Library Management System

A comprehensive library management system built with Next.js, TypeScript, and Prisma. This system provides a modern, user-friendly interface for managing school library operations including book borrowing, user management, and inventory tracking.

## 🚀 Features

- **User Authentication**: Secure login system with role-based access
- **Book Management**: Complete book inventory management with QR code support
- **Borrowing System**: Streamlined book borrowing and returning process
- **User Management**: Manage students, teachers, and librarians
- **Reports & Analytics**: Comprehensive reporting and analytics
- **QR Code Integration**: QR code scanning for books and users
- **Modern UI**: Beautiful, responsive interface built with Tailwind CSS

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS, shadcn/ui components
- **Database**: MySQL with Prisma ORM
- **Authentication**: Custom auth system with localStorage
- **Icons**: Lucide React
- **State Management**: React Context API

## 📋 Prerequisites

- Node.js 18+
- MySQL 8.0+
- npm or yarn

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd librarynext2
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Database Setup

#### Option A: Automatic Setup (Recommended)

```bash
npm run setup
```

This will:

- Create a `.env` file with default configuration
- Generate Prisma client
- Push the database schema

#### Option B: Manual Setup

1. **Create `.env` file** in the root directory:

```env
# Database Configuration
DATABASE_URL="mysql://username:password@localhost:3306/school_library_db"

# Next.js Configuration
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"

# Application Configuration
NODE_ENV="development"
```

2. **Create the database**:

```sql
CREATE DATABASE school_library_db;
```

3. **Generate Prisma client and push schema**:

```bash
npx prisma generate
npx prisma db push
```

### 4. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## 👤 Demo Credentials

Use these credentials to test the system:

| Role      | Email                | Password     |
| --------- | -------------------- | ------------ |
| Admin     | admin@school.edu     | admin123     |
| Librarian | librarian@school.edu | librarian123 |
| Teacher   | teacher@school.edu   | teacher123   |
| Student   | student@school.edu   | student123   |

## 📁 Project Structure

```
librarynext2/
├── app/                    # Next.js app directory
│   ├── dashboard/         # Dashboard page
│   └── layout.tsx         # Root layout
├── components/            # React components
│   ├── auth/             # Authentication components
│   ├── modules/          # Feature modules
│   ├── ui/               # UI components
│   ├── header.tsx        # Header component
│   └── sidebar.tsx       # Sidebar component
├── prisma/               # Database schema and migrations
│   └── schema.prisma     # Prisma schema
├── scripts/              # Setup scripts
├── types/                # TypeScript type definitions
└── public/               # Static assets
```

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run setup` - Setup database and environment

## 🗄️ Database Schema

The system uses the following main entities:

- **User**: Students, teachers, and librarians
- **Book**: Book information and metadata
- **BookCopy**: Individual book copies
- **BorrowTransaction**: Book borrowing records
- **Fine**: Fine management
- **BookRequest**: Book request system
- **BookReservation**: Book reservation system

## 🔐 Authentication

The system uses a custom authentication system with:

- Role-based access control (Student, Teacher, Librarian)
- JWT-like tokens stored in localStorage
- Protected routes for different user roles
- Automatic redirect to login for unauthenticated users

## 🎨 UI Components

Built with shadcn/ui components:

- Cards, Buttons, Inputs
- Dropdowns, Modals, Alerts
- Tables, Forms, Navigation
- Responsive design with Tailwind CSS

## 📊 Features by Role

### Librarian

- Full system access
- User management
- Book inventory management
- Borrowing/returning processing
- Reports and analytics

### Teacher

- Book borrowing (up to 10 books)
- View borrowing history
- Book requests
- Limited user management

### Student

- Book borrowing (up to 3 books)
- View borrowing history
- Book requests
- Personal profile management

## 🐛 Troubleshooting

### Database Connection Issues

1. **Check MySQL service**:

   ```bash
   # Windows
   services.msc

   # macOS
   brew services list | grep mysql

   # Linux
   sudo systemctl status mysql
   ```

2. **Verify connection string** in `.env`:

   ```env
   DATABASE_URL="mysql://username:password@localhost:3306/school_library_db"
   ```

3. **Test connection**:
   ```bash
   mysql -u username -p -h localhost school_library_db
   ```

### Common Issues

- **Port 3000 in use**: Change port in `package.json` or kill existing process
- **Prisma errors**: Run `npx prisma generate` and `npx prisma db push`
- **Module not found**: Run `npm install` to install dependencies

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:

1. Check the troubleshooting section
2. Review the database setup guide
3. Open an issue on GitHub

---

**Happy coding! 📚✨**
