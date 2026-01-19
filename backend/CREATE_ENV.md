# .env File Create Karne Ka Tarika

`.env` file security ke liye git mein track nahi hoti. Aapko manually create karni hogi.

## Steps:

1. **Backend folder mein jao:**
   ```bash
   cd backend
   ```

2. **`.env` file create karo** (Windows mein):
   ```bash
   # Command Prompt
   type nul > .env
   
   # PowerShell
   New-Item -Path .env -ItemType File
   ```

3. **Ya manually create karo:**
   - Backend folder mein right-click karo
   - New File > `.env` create karo

4. **Neeche diye gaye content ko copy-paste karo:**

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Configuration
# Local MongoDB
MONGODB_URI=mongodb://localhost:27017/green_harvest

# For MongoDB Atlas (uncomment and use if using cloud database)
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/green_harvest?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=green_harvest_super_secret_jwt_key_2024_change_this_in_production
JWT_EXPIRE=24h
JWT_REFRESH_SECRET=green_harvest_refresh_token_secret_2024_change_this
JWT_REFRESH_EXPIRE=7d

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# File Upload Configuration
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads

# Email Configuration (Optional - for future use)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

## Important Notes:

- ✅ `.env` file `backend/` folder mein honi chahiye
- ✅ MongoDB URI apne database ke according update karo
- ✅ Production mein JWT_SECRET ko strong random string se replace karo
- ✅ CORS_ORIGIN apne frontend URL ke according set karo

## Quick Copy Command (Windows):

PowerShell mein ye command run karo:
```powershell
@"
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/green_harvest
JWT_SECRET=green_harvest_super_secret_jwt_key_2024_change_this_in_production
JWT_EXPIRE=24h
JWT_REFRESH_SECRET=green_harvest_refresh_token_secret_2024_change_this
JWT_REFRESH_EXPIRE=7d
CORS_ORIGIN=http://localhost:3000
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads
"@ | Out-File -FilePath .env -Encoding utf8
```

Yeh command `backend/` folder mein run karo.

