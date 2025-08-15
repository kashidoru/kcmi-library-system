# Simple Gmail Setup (No Passkeys Needed)

## 🎯 Quick Fix for Real Gmail Delivery

### **Step 1: Enable Less Secure App Access**

1. **Go to**: https://myaccount.google.com/security
2. **Scroll down** to find "Less secure app access"
3. **Click** "Turn on access (not recommended)"
4. **Confirm** the change

### **Step 2: Test the OTP**

1. **Go to**: `http://localhost:3001`
2. **Click**: "Forgot password?"
3. **Enter**: `kashidoru13@gmail.com`
4. **Click**: "OTP"
5. **Check your Gmail inbox** for the OTP email

## 🔧 Alternative: Use App Password (If 2FA is enabled)

If you have 2-Step Verification enabled:

1. **Go to**: https://myaccount.google.com/security
2. **Find**: "App passwords"
3. **Select**: "Mail" from dropdown
4. **Click**: "Generate"
5. **Copy** the 16-character password
6. **Replace** in `src/app/api/auth/send-otp/route.ts` line 8:
   ```javascript
   pass: 'your_16_character_app_password_here',
   ```

## 🚫 Why Passkeys Don't Work Here

Passkeys are for **signing into your Google account**, not for **sending emails**. For email sending, you need either:
- **Less secure app access** (easiest)
- **App password** (if 2FA enabled)

## 🎉 What This Does

✅ **Removes Ethereal Email** (no more preview URLs)  
✅ **Uses real Gmail** delivery  
✅ **No passkeys needed**  
✅ **No app passwords needed** (if you enable less secure access)  
✅ **Direct delivery** to your Gmail inbox  

## 🧪 Test Now

After enabling "Less secure app access":

1. **Try the OTP** in your app
2. **Check your Gmail inbox**
3. **You should see** the KCMI Library System email with your OTP

**That's it!** No complex setup, no passkeys, no app passwords needed.
