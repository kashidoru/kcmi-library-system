# School Logo Setup Guide

## How to Add Your School Logo

### Step 1: Prepare Your Logo

- Make sure your logo is in PNG format
- Recommended size: 80x80 pixels or larger (it will be scaled down)
- For best results, use a circular logo or one that fits well in a circle
- Keep the file size reasonable (under 100KB)

### Step 2: Replace the Placeholder

1. Navigate to the `public` folder in your project
2. Find the file `placeholder-logo.png`
3. **Replace** this file with your school logo
4. Keep the same filename: `placeholder-logo.png`

### Step 3: Alternative Method

If you want to use a different filename:

1. Place your logo file in the `public` folder
2. Open `components/auth/login-form.tsx`
3. Find this line: `src="/placeholder-logo.png"`
4. Change it to match your filename: `src="/your-logo-filename.png"`

### Step 4: Test

1. Start your development server: `npm run dev`
2. Open your browser and go to `http://localhost:3000`
3. You should see your school logo in the login page

## Current Logo Location

The logo appears in the login form at the top center, inside a circular container with a light grey background.

## File Structure

```
public/
├── placeholder-logo.png  ← Replace this file with your school logo
├── images/
└── ... (other files)
```

## Notes

- The logo is displayed in a circular container (80x80 pixels)
- The image will be automatically scaled to fit
- If your logo is rectangular, it will be cropped to fit the circle
- The logo appears above the "Username" field in the login form
