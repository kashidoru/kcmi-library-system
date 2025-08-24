# Landing Page Customization Guide

## 🎨 Adding Your Logo and Background Images

### **1. Logo Placement (REQUIRED)**

Your logo is currently set to display in the header section. Here's exactly where to place your logo file:

#### **File Location:**

```
public/
└── images/
    └── logo.png  ← Place your logo here
```

#### **Current Implementation:**

The logo is already implemented in the code at `src/app/page.tsx` line 25-32:

```typescript
{
  /* LOGO PLACEMENT - Replace this with your logo */
}
<div className="relative h-10 w-10">
  <Image
    src="/images/logo.png"
    alt="LibraryNext Logo"
    fill
    className="object-contain"
    priority
  />
</div>;
```

#### **Logo Requirements:**

- **Format**: PNG or SVG (recommended)
- **Size**: 40x40px (will be displayed at 40x40px)
- **Background**: Transparent (PNG) or white background
- **Style**: Simple, recognizable, professional
- **File name**: Must be `logo.png` and placed in `public/images/` folder

### **2. Background Image (OPTIONAL)**

You can add a background image to make the landing page more visually appealing. Here are your options:

#### **Option A: Replace Gradient Background (Recommended)**

**File Location:**

```
public/
└── images/
    └── background.jpg  ← Place your background here
```

**Code Change:**
Replace this line in `src/app/page.tsx` line 20:

```typescript
// Current:
<div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">

// Replace with:
<div className="min-h-screen bg-cover bg-center bg-no-repeat" style={{
  backgroundImage: "url('/images/background.jpg')"
}}>
```

#### **Option B: Overlay Background Image**

**File Location:**

```
public/
└── images/
    └── background.jpg  ← Place your background here
```

**Code Change:**
Replace the main container in `src/app/page.tsx`:

```typescript
// Replace this:
<div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">

// With this:
<div className="min-h-screen relative">
  {/* Background Image */}
  <div
    className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20"
    style={{ backgroundImage: "url('/images/background.jpg')" }}
  />

  {/* Content */}
  <div className="relative z-10">
    {/* Your existing content */}
  </div>
</div>
```

### **3. File Structure**

Create this folder structure for your images:

```
public/
└── images/
    ├── logo.png      ← Your logo (REQUIRED)
    └── background.jpg ← Your background (OPTIONAL)
```

### **4. Image Requirements**

#### **Logo Requirements:**

- **Format**: PNG or SVG (recommended)
- **Size**: 40x40px (will be displayed at 40x40px)
- **Background**: Transparent (PNG) or white background
- **Style**: Simple, recognizable, professional
- **File name**: Must be `logo.png`

#### **Background Requirements:**

- **Format**: JPG or PNG
- **Size**: 1920x1080px or larger
- **Style**: Subtle, not too busy, professional
- **Colors**: Light colors work best with text overlay
- **File name**: Must be `background.jpg`

### 5. **Complete Example**

Here's how your header section could look with custom images:

```typescript
import Image from "next/image";

// Header section
<header className="container mx-auto px-4 py-6">
  <div className="flex items-center justify-between">
    <div className="flex items-center space-x-3">
      <Image
        src="/images/your-logo.png"
        alt="LibraryNext Logo"
        width={40}
        height={40}
        className="h-10 w-10"
      />
      <h1 className="text-2xl font-bold text-gray-900">LibraryNext</h1>
    </div>
    <Link href="/login">
      <Button variant="outline" className="hidden md:flex">
        Librarian Login
      </Button>
    </Link>
  </div>
</header>;
```

### 6. **Color Customization**

You can also customize the color scheme:

```typescript
// Replace blue colors with your brand colors
// Current: text-blue-600, bg-blue-50, etc.
// Your brand: text-green-600, bg-green-50, etc.

// Example color classes to update:
// - text-blue-600 → text-green-600
// - bg-blue-50 → bg-green-50
// - from-blue-50 → from-green-50
// - to-indigo-100 → to-green-100
```

### **5. Android Optimization**

The landing page is specifically optimized for Android devices:

#### **Mobile-First Design:**

- ✅ **Responsive layout** that works perfectly on Android phones
- ✅ **Touch-friendly buttons** with proper sizing and spacing
- ✅ **Fast loading** with optimized images and code
- ✅ **Cross-browser compatibility** for Chrome, Firefox, Samsung Internet

#### **Android-Specific Features:**

- ✅ **Download buttons** optimized for Android APK installation
- ✅ **Installation instructions** specifically for Android users
- ✅ **Mobile navigation** with proper touch targets
- ✅ **Performance optimized** for Android browsers

### **6. Testing**

After adding your images:

1. **Test on Android devices** - Check on different Android phones and tablets
2. **Test on Android browsers** - Chrome, Firefox, Samsung Internet
3. **Check responsiveness** on different screen sizes (320px to 1920px)
4. **Verify image loading** in different browsers and devices
5. **Test download functionality** on Android devices
6. **Optimize images** if they're too large (use tools like TinyPNG)

### 8. **Performance Tips**

- **Compress images** before uploading
- **Use WebP format** for better compression
- **Consider lazy loading** for background images
- **Provide fallback colors** in case images fail to load

### 9. **Next.js Image Optimization**

If you use Next.js Image component, add this to your `next.config.js`:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ["your-domain.com"], // if hosting images externally
  },
};

module.exports = nextConfig;
```

This will ensure your images are optimized and load quickly.
