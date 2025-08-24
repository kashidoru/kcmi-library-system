# Landing Page Customization Guide

## Adding Your Logo and Background Images

### 1. **Logo Placement**

Your logo should be placed in the header section. Currently, it uses a book icon. To replace it with your logo:

#### Option A: Replace the Icon
```typescript
// In src/app/page.tsx, replace this line:
<BookOpen className="h-8 w-8 text-blue-600" />

// With your logo image:
<Image 
  src="/images/your-logo.png" 
  alt="LibraryNext Logo" 
  width={32} 
  height={32} 
  className="h-8 w-8"
/>
```

#### Option B: Add Logo Next to Text
```typescript
<div className="flex items-center space-x-2">
  <Image 
    src="/images/your-logo.png" 
    alt="LibraryNext Logo" 
    width={40} 
    height={40} 
  />
  <h1 className="text-2xl font-bold text-gray-900">LibraryNext</h1>
</div>
```

### 2. **Background Image**

To add your background image, you have several options:

#### Option A: Replace Gradient Background
```typescript
// Replace this line:
<div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">

// With:
<div className="min-h-screen bg-cover bg-center bg-no-repeat" style={{
  backgroundImage: "url('/images/your-background.jpg')"
}}>
```

#### Option B: Overlay Background Image
```typescript
<div className="min-h-screen relative">
  {/* Background Image */}
  <div 
    className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20"
    style={{ backgroundImage: "url('/images/your-background.jpg')" }}
  />
  
  {/* Content */}
  <div className="relative z-10">
    {/* Your existing content */}
  </div>
</div>
```

### 3. **File Structure**

Create this folder structure for your images:

```
public/
├── images/
│   ├── logo.png
│   ├── background.jpg
│   └── hero-image.jpg
```

### 4. **Image Requirements**

#### Logo:
- **Format**: PNG or SVG (recommended)
- **Size**: 32x32px to 64x64px
- **Background**: Transparent (PNG) or white background
- **Style**: Simple, recognizable

#### Background:
- **Format**: JPG or PNG
- **Size**: 1920x1080px or larger
- **Style**: Subtle, not too busy
- **Colors**: Light colors work best with text overlay

### 5. **Complete Example**

Here's how your header section could look with custom images:

```typescript
import Image from 'next/image';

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
</header>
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

### 7. **Testing**

After adding your images:

1. **Check responsiveness** on different screen sizes
2. **Verify image loading** in different browsers
3. **Test on mobile devices** to ensure good performance
4. **Optimize images** if they're too large (use tools like TinyPNG)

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
    domains: ['your-domain.com'], // if hosting images externally
  },
}

module.exports = nextConfig
```

This will ensure your images are optimized and load quickly.
