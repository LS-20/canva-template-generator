/**
 * Image Tools
 * Utilities for image processing and manipulation
 */

import axios from 'axios';
import { promises as fs } from 'fs';
import path from 'path';
import { config } from '../config/settings';

/**
 * Downloads image from URL
 * @param url - Image URL
 * @param savePath - Optional path to save file
 * @returns Buffer containing image data
 */
export async function downloadImage(
  url: string,
  savePath?: string
): Promise<Buffer> {
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 30000
  });

  const buffer = Buffer.from(response.data);

  if (savePath) {
    await fs.mkdir(path.dirname(savePath), { recursive: true });
    await fs.writeFile(savePath, buffer);
  }

  return buffer;
}

/**
 * Converts image buffer to base64 string
 * @param buffer - Image buffer
 * @param mimeType - MIME type (e.g., 'image/png')
 * @returns Base64 encoded string with data URI
 */
export function bufferToBase64(
  buffer: Buffer,
  mimeType = 'image/png'
): string {
  const base64 = buffer.toString('base64');
  return `data:${mimeType};base64,${base64}`;
}

/**
 * Converts image URL to base64 string
 * @param url - Image URL
 * @param mimeType - MIME type
 * @returns Base64 encoded string
 */
export async function urlToBase64(
  url: string,
  mimeType?: string
): Promise<string> {
  const buffer = await downloadImage(url);
  
  // Try to detect MIME type from URL if not provided
  if (!mimeType) {
    const ext = path.extname(url).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml'
    };
    mimeType = mimeMap[ext] || 'image/png';
  }
  
  return bufferToBase64(buffer, mimeType);
}

/**
 * Converts base64 string to buffer
 * @param base64String - Base64 string (with or without data URI)
 * @returns Buffer containing image data
 */
export function base64ToBuffer(base64String: string): Buffer {
  // Remove data URI prefix if present
  const base64Data = base64String.replace(/^data:image\/\w+;base64,/, '');
  return Buffer.from(base64Data, 'base64');
}

/**
 * Saves base64 image to file
 * @param base64String - Base64 encoded image
 * @param filePath - Path to save file
 */
export async function saveBase64Image(
  base64String: string,
  filePath: string
): Promise<void> {
  const buffer = base64ToBuffer(base64String);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, buffer);
}

/**
 * Gets image dimensions from buffer (simple check)
 * Note: This is a placeholder - use sharp or jimp for production
 * @param buffer - Image buffer
 * @returns Basic image info
 */
export function getImageInfo(buffer: Buffer): { size: number } {
  return {
    size: buffer.length
  };
}

/**
 * Generates storage path for image
 * @param filename - Original filename
 * @param subfolder - Optional subfolder
 * @returns Full path in storage directory
 */
export function getStoragePath(filename: string, subfolder?: string): string {
  const basePath = config.storage.path;
  const folder = subfolder || 'images';
  const timestamp = Date.now();
  const ext = path.extname(filename);
  const name = path.basename(filename, ext);
  const newFilename = `${name}_${timestamp}${ext}`;
  
  return path.join(basePath, folder, newFilename);
}

/**
 * Batch downloads multiple images
 * @param urls - Array of image URLs
 * @param saveDir - Directory to save images
 * @returns Array of saved file paths
 */
export async function batchDownloadImages(
  urls: string[],
  saveDir?: string
): Promise<string[]> {
  const results = await Promise.all(
    urls.map(async (url, index) => {
      const filename = `image_${index}${path.extname(url) || '.png'}`;
      const savePath = saveDir 
        ? path.join(saveDir, filename)
        : getStoragePath(filename);
      
      await downloadImage(url, savePath);
      return savePath;
    })
  );
  
  return results;
}

export default {
  downloadImage,
  bufferToBase64,
  urlToBase64,
  base64ToBuffer,
  saveBase64Image,
  getImageInfo,
  getStoragePath,
  batchDownloadImages
};

