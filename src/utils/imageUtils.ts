/**
 * Utility functions for handling images
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://infinity.nla-fidelity.org/api';
const IMAGE_API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://infinity.nla-fidelity.org';

/**
 * Get the full URL for an image from the API
 * @param imagePath - The relative image path from the API
 * @returns The full image URL
 */
export const getImageUrl = (imagePath: string | undefined | null): string => {
  if (!imagePath) return '';
  
  // If the path already includes the protocol, return as is
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  
  // Ensure the path starts with /
  const normalizedPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
  
  return `${IMAGE_API_BASE_URL}${normalizedPath}`;
};

/**
 * Get a fallback image URL if the primary image is not available
 * @param imagePath - The primary image path
 * @param fallbackPath - The fallback image path
 * @returns The appropriate image URL
 */
export const getImageUrlWithFallback = (
  imagePath: string | undefined | null,
  fallbackPath: string | undefined | null
): string => {
  const primaryUrl = getImageUrl(imagePath);
  if (primaryUrl) return primaryUrl;
  
  return getImageUrl(fallbackPath);
};
