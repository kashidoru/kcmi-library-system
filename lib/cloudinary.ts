/**
 * Cloudinary utility service for handling image URLs and transformations
 */

export interface CloudinaryConfig {
  cloudName: string;
  apiKey?: string;
  apiSecret?: string;
}

export class CloudinaryService {
  private static instance: CloudinaryService;
  private config: CloudinaryConfig;
  private configPromise: Promise<CloudinaryConfig> | null = null;

  private constructor() {
    this.config = { cloudName: 'demo' }; // Default fallback
    this.initializeConfig();
  }

  private async initializeConfig() {
    try {
      this.config = await this.parseCloudinaryConfig();
    } catch (error) {
      console.warn('Failed to initialize Cloudinary config:', error);
      this.config = { cloudName: 'demo' };
    }
  }

  private async parseCloudinaryConfig(): Promise<CloudinaryConfig> {
    // For client-side, we need to use NEXT_PUBLIC_ variables
    // For server-side, we can use CLOUDINARY_URL
    
    // First, try client-side public variables
    const publicCloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    if (publicCloudName) {
      return {
        cloudName: publicCloudName,
        apiKey: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
        apiSecret: process.env.NEXT_PUBLIC_CLOUDINARY_API_SECRET,
      };
    }

    // Try to parse CLOUDINARY_URL (server-side only)
    const cloudinaryUrl = process.env.CLOUDINARY_URL;
    if (cloudinaryUrl) {
      try {
        // Parse: cloudinary://API_KEY:API_SECRET@CLOUD_NAME
        const url = new URL(cloudinaryUrl);
        const auth = url.username.split(':');
        const apiKey = auth[0];
        const apiSecret = auth[1];
        const cloudName = url.hostname;
        
        return {
          cloudName,
          apiKey,
          apiSecret
        };
      } catch (error) {
        console.warn('Failed to parse CLOUDINARY_URL, falling back to individual variables');
      }
    }

    // Fallback to individual environment variables
    const fallbackConfig = {
      cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 
                 process.env.CLOUDINARY_CLOUD_NAME || 
                 'demo',
      apiKey: process.env.CLOUDINARY_API_KEY,
      apiSecret: process.env.CLOUDINARY_API_SECRET,
    };

    // If we're on client-side and don't have a cloud name, fetch from API
    if (typeof window !== 'undefined' && fallbackConfig.cloudName === 'demo') {
      try {
        const response = await fetch('/api/cloudinary/config');
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data.cloudName !== 'demo') {
            return {
              cloudName: data.data.cloudName,
              apiKey: undefined, // Not needed on client-side
              apiSecret: undefined // Not needed on client-side
            };
          }
        }
      } catch (error) {
        console.warn('Failed to fetch Cloudinary config from API:', error);
      }
    }

    return fallbackConfig;
  }

  public static getInstance(): CloudinaryService {
    if (!CloudinaryService.instance) {
      CloudinaryService.instance = new CloudinaryService();
    }
    return CloudinaryService.instance;
  }

  /**
   * Get the Cloudinary cloud name
   */
  public getCloudName(): string {
    return this.config.cloudName;
  }

  /**
   * Get the API key (for server-side operations)
   */
  public getApiKey(): string | undefined {
    return this.config.apiKey;
  }

  /**
   * Get the API secret (for server-side operations)
   */
  public getApiSecret(): string | undefined {
    return this.config.apiSecret;
  }

  /**
   * Ensure configuration is loaded (for async operations)
   */
  public async ensureConfig(): Promise<void> {
    if (this.config.cloudName === 'demo' && !this.configPromise) {
      this.configPromise = this.parseCloudinaryConfig();
      this.config = await this.configPromise;
      this.configPromise = null;
    }
  }

  /**
   * Build a Cloudinary image URL
   * @param publicId - The public ID of the image
   * @param options - Transformation options
   * @returns Complete Cloudinary URL
   */
  public buildImageUrl(
    publicId: string,
    options: {
      width?: number;
      height?: number;
      quality?: number;
      format?: 'auto' | 'webp' | 'jpg' | 'png';
      crop?: 'fill' | 'scale' | 'fit' | 'thumb';
      gravity?: 'auto' | 'face' | 'center' | 'north' | 'south' | 'east' | 'west';
    } = {}
  ): string {
    if (!publicId || publicId.trim() === '') {
      return '';
    }

    // If it's already a full URL, return as is
    if (publicId.startsWith('http')) {
      return publicId;
    }

    // If it's a Cloudinary URL, extract the public ID
    if (publicId.includes('cloudinary.com')) {
      const urlParts = publicId.split('/');
      const uploadIndex = urlParts.findIndex(part => part === 'upload');
      if (uploadIndex !== -1 && uploadIndex + 1 < urlParts.length) {
        publicId = urlParts.slice(uploadIndex + 1).join('/');
      }
    }

    // Build transformation string
    const transformations: string[] = [];
    
    if (options.width || options.height) {
      const crop = options.crop || 'fill';
      const gravity = options.gravity || 'auto';
      transformations.push(`c_${crop},g_${gravity}`);
      
      if (options.width) transformations.push(`w_${options.width}`);
      if (options.height) transformations.push(`h_${options.height}`);
    }
    
    if (options.quality) transformations.push(`q_${options.quality}`);
    if (options.format) transformations.push(`f_${options.format}`);

    const transformationString = transformations.length > 0 ? transformations.join('/') + '/' : '';
    
    return `https://res.cloudinary.com/${this.config.cloudName}/image/upload/${transformationString}${publicId}`;
  }

  /**
   * Build a profile photo URL with optimal settings
   * @param publicIdOrUrl - The public ID or full Cloudinary URL of the image
   * @param size - Size in pixels (default: 200)
   * @returns Optimized profile photo URL
   */
  public buildProfilePhotoUrl(publicIdOrUrl: string, size: number = 200): string {
    // If it's already a full URL, return it as is
    if (this.isCloudinaryUrl(publicIdOrUrl)) {
      return publicIdOrUrl;
    }
    
    return this.buildImageUrl(publicIdOrUrl, {
      width: size,
      height: size,
      crop: 'fill',
      gravity: 'face',
      quality: 80,
      format: 'auto'
    });
  }

  /**
   * Build a thumbnail URL
   * @param publicIdOrUrl - The public ID or full Cloudinary URL of the image
   * @param size - Size in pixels (default: 150)
   * @returns Thumbnail URL
   */
  public buildThumbnailUrl(publicIdOrUrl: string, size: number = 150): string {
    // If it's already a full URL, return it as is
    if (this.isCloudinaryUrl(publicIdOrUrl)) {
      return publicIdOrUrl;
    }
    
    return this.buildImageUrl(publicIdOrUrl, {
      width: size,
      height: size,
      crop: 'thumb',
      gravity: 'auto',
      quality: 70,
      format: 'auto'
    });
  }

  /**
   * Build a book cover URL
   * @param publicId - The public ID of the image
   * @param width - Width in pixels (default: 300)
   * @param height - Height in pixels (default: 400)
   * @returns Book cover URL
   */
  public buildBookCoverUrl(publicId: string, width: number = 300, height: number = 400): string {
    return this.buildImageUrl(publicId, {
      width,
      height,
      crop: 'fill',
      gravity: 'auto',
      quality: 85,
      format: 'auto'
    });
  }

  /**
   * Check if a URL is a Cloudinary URL
   * @param url - The URL to check
   * @returns True if it's a Cloudinary URL
   */
  public isCloudinaryUrl(url: string): boolean {
    return url.includes('cloudinary.com');
  }

  /**
   * Extract public ID from a Cloudinary URL
   * @param url - The Cloudinary URL
   * @returns The public ID or empty string if not found
   */
  public extractPublicId(url: string): string {
    if (!this.isCloudinaryUrl(url)) {
      return url;
    }

    const urlParts = url.split('/');
    const uploadIndex = urlParts.findIndex(part => part === 'upload');
    if (uploadIndex !== -1 && uploadIndex + 1 < urlParts.length) {
      return urlParts.slice(uploadIndex + 1).join('/');
    }

    return url;
  }

  /**
   * Get a responsive image URL with multiple sizes
   * @param publicId - The public ID of the image
   * @param sizes - Array of sizes in pixels
   * @returns Object with size-specific URLs
   */
  public getResponsiveUrls(publicId: string, sizes: number[] = [150, 300, 600, 900]): Record<string, string> {
    const urls: Record<string, string> = {};
    
    sizes.forEach(size => {
      urls[`${size}w`] = this.buildImageUrl(publicId, {
        width: size,
        crop: 'scale',
        quality: 80,
        format: 'auto'
      });
    });

    return urls;
  }

  /**
   * Build a srcset string for responsive images
   * @param publicId - The public ID of the image
   * @param sizes - Array of sizes in pixels
   * @returns Srcset string
   */
  public buildSrcSet(publicId: string, sizes: number[] = [150, 300, 600, 900]): string {
    const urls = this.getResponsiveUrls(publicId, sizes);
    return Object.entries(urls)
      .map(([size, url]) => `${url} ${size}`)
      .join(', ');
  }

  /**
   * Debug method to show current configuration
   */
  public debugConfig(): void {
    console.log('Cloudinary Configuration:', {
      cloudName: this.config.cloudName,
      hasApiKey: !!this.config.apiKey,
      hasApiSecret: !!this.config.apiSecret,
      source: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ? 'NEXT_PUBLIC variables' : 
              process.env.CLOUDINARY_URL ? 'CLOUDINARY_URL' : 'individual variables',
      environment: typeof window !== 'undefined' ? 'client' : 'server'
    });
  }
}

// Export singleton instance
export const cloudinaryService = CloudinaryService.getInstance();

// Export convenience functions
export const buildImageUrl = (publicId: string, options?: any) => 
  cloudinaryService.buildImageUrl(publicId, options);

export const buildProfilePhotoUrl = (publicId: string, size?: number) => 
  cloudinaryService.buildProfilePhotoUrl(publicId, size);

export const buildThumbnailUrl = (publicId: string, size?: number) => 
  cloudinaryService.buildThumbnailUrl(publicId, size);

export const buildBookCoverUrl = (publicId: string, width?: number, height?: number) => 
  cloudinaryService.buildBookCoverUrl(publicId, width, height);

export const isCloudinaryUrl = (url: string) => 
  cloudinaryService.isCloudinaryUrl(url);

export const extractPublicId = (url: string) => 
  cloudinaryService.extractPublicId(url);

export const debugCloudinaryConfig = () => 
  cloudinaryService.debugConfig();
