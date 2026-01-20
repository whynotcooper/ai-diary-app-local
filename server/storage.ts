/**
 * 本地文件存储实现
 * 将文件保存到本地 uploads 目录
 */

import fs from 'fs';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

/**
 * 上传文件到本地存储
 */
export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType?: string
): Promise<{ key: string; url: string }> {
  try {
    // 确保目录存在
    const dir = path.dirname(path.join(UPLOAD_DIR, relKey));
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // 保存文件
    const filePath = path.join(UPLOAD_DIR, relKey);
    const buffer = typeof data === 'string' ? Buffer.from(data) : Buffer.from(data);
    fs.writeFileSync(filePath, buffer);

    // 返回访问 URL（相对路径）
    const url = `/uploads/${relKey}`;
    
    console.log(`[Storage] File saved: ${filePath}`);
    
    return {
      key: relKey,
      url: url
    };
  } catch (error) {
    console.error('[Storage] Error saving file:', error);
    throw error;
  }
}

/**
 * 获取文件 URL
 * 本地存储直接返回相对 URL
 */
export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  const url = `/uploads/${relKey}`;
  
  return {
    key: relKey,
    url: url
  };
}
