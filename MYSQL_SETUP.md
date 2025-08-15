# MySQL Setup Guide for School Library Management System

## 🚨 IMPORTANT: Fix Your MySQL Connection

The error you're seeing is because the MySQL credentials in your `.env` file are incorrect. Follow these steps to fix it:

## Step 1: Check Your MySQL Installation

### Windows

1. **Check if MySQL is running**:

   - Press `Win + R`, type `services.msc`, press Enter
   - Look for "MySQL" service
   - If it's not running, right-click and select "Start"

2. **If MySQL is not installed**:
   - Download MySQL from: https://dev.mysql.com/downloads/installer/
   - Install MySQL Server
   - Remember the root password you set during installation

### macOS

1. **Check if MySQL is running**:

   ```bash
   brew services list | grep mysql
   ```

2. **If MySQL is not installed**:
   ```bash
   brew install mysql
   brew services start mysql
   ```

### Linux

1. **Check if MySQL is running**:

   ```bash
   sudo systemctl status mysql
   ```

2. **If MySQL is not installed**:
   ```bash
   sudo apt update
   sudo apt install mysql-server
   sudo systemctl start mysql
   sudo systemctl enable mysql
   ```

## Step 2: Create the Database

1. **Connect to MySQL**:

   ```bash
   mysql -u root -p
   ```

   - Enter your password when prompted
   - If no password, just press Enter

2. **Create the database**:

   ```sql
   CREATE DATABASE school_library_db;
   ```

3. **Verify the database was created**:

   ```sql
   SHOW DATABASES;
   ```

4. **Exit MySQL**:
   ```sql
   EXIT;
   ```

## Step 3: Update Your .env File

Create or update your `.env` file in the root directory of your project:

```env
# Database Configuration
# IMPORTANT: Update these values with your actual MySQL credentials
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/school_library_db"

# Next.js Configuration
NEXTAUTH_SECRET="your-secret-key-here-change-this-in-production"
NEXTAUTH_URL="http://localhost:3000"

# Application Configuration
NODE_ENV="development"
```

### Common DATABASE_URL Formats:

1. **No password** (if you didn't set a password during MySQL installation):

   ```
   DATABASE_URL="mysql://root:@localhost:3306/school_library_db"
   ```

2. **With password** (if you set a password):

   ```
   DATABASE_URL="mysql://root:yourpassword@localhost:3306/school_library_db"
   ```

3. **Different user** (if you created a different user):
   ```
   DATABASE_URL="mysql://youruser:yourpassword@localhost:3306/school_library_db"
   ```

## Step 4: Test Your Connection

1. **Test MySQL connection manually**:

   ```bash
   mysql -u root -p -h localhost school_library_db
   ```

2. **If successful, you should see the MySQL prompt**:

   ```
   mysql>
   ```

3. **Exit MySQL**:
   ```sql
   EXIT;
   ```

## Step 5: Run the Setup Script

Now run the setup script again:

```bash
npm run setup
```

## Step 6: Verify Everything Works

1. **Start the development server**:

   ```bash
   npm run dev
   ```

2. **Open your browser** and go to: `http://localhost:3000`

3. **Test the login** with these credentials:
   - **Admin**: admin@school.edu / admin123
   - **Librarian**: librarian@school.edu / librarian123
   - **Teacher**: teacher@school.edu / teacher123
   - **Student**: student@school.edu / student123

## 🔧 Troubleshooting

### Error: "Authentication failed"

**Solution**: Your MySQL password is incorrect in the `.env` file.

1. **Reset MySQL root password** (if you forgot it):

   ```bash
   # Stop MySQL
   sudo systemctl stop mysql

   # Start MySQL in safe mode
   sudo mysqld_safe --skip-grant-tables &

   # Connect to MySQL
   mysql -u root

   # Reset password
   ALTER USER 'root'@'localhost' IDENTIFIED BY 'newpassword';
   FLUSH PRIVILEGES;
   EXIT;

   # Restart MySQL
   sudo systemctl restart mysql
   ```

2. **Update your .env file** with the correct password.

### Error: "Can't connect to MySQL server"

**Solution**: MySQL is not running.

1. **Start MySQL service**:
   - Windows: `services.msc` → Find MySQL → Start
   - macOS: `brew services start mysql`
   - Linux: `sudo systemctl start mysql`

### Error: "Access denied for user"

**Solution**: User doesn't have proper permissions.

1. **Connect to MySQL as root**:

   ```bash
   mysql -u root -p
   ```

2. **Grant permissions**:
   ```sql
   GRANT ALL PRIVILEGES ON school_library_db.* TO 'root'@'localhost';
   FLUSH PRIVILEGES;
   EXIT;
   ```

## 📋 Quick Checklist

- [ ] MySQL is installed and running
- [ ] Database `school_library_db` is created
- [ ] `.env` file exists with correct DATABASE_URL
- [ ] MySQL credentials are correct
- [ ] Setup script runs successfully
- [ ] Development server starts without errors
- [ ] Can log in with demo credentials

## 🆘 Still Having Issues?

1. **Check MySQL logs**:

   - Windows: Event Viewer → Windows Logs → Application
   - macOS/Linux: `sudo tail -f /var/log/mysql/error.log`

2. **Verify MySQL version**:

   ```bash
   mysql --version
   ```

3. **Test connection with different tools**:

   - MySQL Workbench
   - phpMyAdmin
   - Command line: `mysql -u root -p`

4. **Common issues**:
   - Port 3306 is blocked by firewall
   - MySQL is running on a different port
   - Wrong hostname (use `127.0.0.1` instead of `localhost`)

## 🎯 Example .env File

Here's a complete example of what your `.env` file should look like:

```env
# Database Configuration
DATABASE_URL="mysql://root:mypassword123@localhost:3306/school_library_db"

# Next.js Configuration
NEXTAUTH_SECRET="my-super-secret-key-change-this-in-production"
NEXTAUTH_URL="http://localhost:3000"

# Application Configuration
NODE_ENV="development"
```

**Remember**: Replace `mypassword123` with your actual MySQL password!
