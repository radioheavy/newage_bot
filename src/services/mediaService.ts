import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { db } from '../infra/database.js';
import { AppConfig } from '../infra/config.js';
import { logger } from '../infra/logger.js';
import { metrics } from './metrics.js';

export class MediaService {
  private s3Client: S3Client;

  constructor() {
    this.s3Client = new S3Client({
      region: AppConfig.aws.region,
      credentials: AppConfig.aws.accessKeyId && AppConfig.aws.secretAccessKey ? {
        accessKeyId: AppConfig.aws.accessKeyId,
        secretAccessKey: AppConfig.aws.secretAccessKey,
      } : undefined,
      endpoint: AppConfig.aws.endpoint,
      forcePathStyle: !!AppConfig.aws.endpoint,
    });

    logger.info('📁 Media service initialized');
  }

  async saveMediaFile(
    userId: string,
    fileId: string,
    fileUniqueId: string,
    type: 'PHOTO' | 'VIDEO' | 'AUDIO' | 'DOCUMENT' | 'VOICE' | 'ANIMATION' | 'STICKER',
    metadata?: any
  ): Promise<any> {
    try {
      const mediaFile = await db.mediaFile.upsert({
        where: { fileId },
        create: {
          userId,
          fileId,
          fileUniqueId,
          fileType: type,
          fileSize: metadata?.file_size,
          mimeType: metadata?.mime_type,
          width: metadata?.width,
          height: metadata?.height,
          duration: metadata?.duration,
        },
        update: {
          fileSize: metadata?.file_size,
          mimeType: metadata?.mime_type,
          width: metadata?.width,
          height: metadata?.height,
          duration: metadata?.duration,
        },
      });

      metrics.incrementDbOperation('upsert', 'media_file', 'success');
      return mediaFile;
    } catch (error) {
      metrics.incrementDbOperation('upsert', 'media_file', 'error');
      logger.error('Error saving media file:', error);
      throw error;
    }
  }

  async uploadToS3(
    fileBuffer: Buffer,
    key: string,
    contentType: string
  ): Promise<string> {
    try {
      if (!AppConfig.aws.bucketName) {
        throw new Error('S3 bucket name not configured');
      }

      const command = new PutObjectCommand({
        Bucket: AppConfig.aws.bucketName,
        Key: key,
        Body: fileBuffer,
        ContentType: contentType,
        ServerSideEncryption: 'AES256',
      });

      await this.s3Client.send(command);

      const url = await this.getS3Url(key);
      metrics.incrementDbOperation('upload', 's3', 'success');

      return url;
    } catch (error) {
      metrics.incrementDbOperation('upload', 's3', 'error');
      logger.error('Error uploading to S3:', error);
      throw error;
    }
  }

  async getS3Url(key: string): Promise<string> {
    try {
      if (!AppConfig.aws.bucketName) {
        throw new Error('S3 bucket name not configured');
      }

      const command = new GetObjectCommand({
        Bucket: AppConfig.aws.bucketName,
        Key: key,
      });

      const url = await getSignedUrl(this.s3Client, command, { expiresIn: 3600 });
      return url;
    } catch (error) {
      logger.error('Error getting S3 URL:', error);
      throw error;
    }
  }

  async deleteFromS3(key: string): Promise<void> {
    try {
      if (!AppConfig.aws.bucketName) {
        return;
      }

      const command = new DeleteObjectCommand({
        Bucket: AppConfig.aws.bucketName,
        Key: key,
      });

      await this.s3Client.send(command);
      metrics.incrementDbOperation('delete', 's3', 'success');

      logger.info(`File deleted from S3: ${key}`);
    } catch (error) {
      metrics.incrementDbOperation('delete', 's3', 'error');
      logger.error('Error deleting from S3:', error);
      throw error;
    }
  }

  async getUserMediaFiles(userId: string, type?: string) {
    try {
      const files = await db.mediaFile.findMany({
        where: {
          userId,
          ...(type && { fileType: type as any }),
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return files;
    } catch (error) {
      logger.error('Error getting user media files:', error);
      throw error;
    }
  }

  async deleteMediaFile(fileId: string): Promise<void> {
    try {
      const file = await db.mediaFile.findUnique({
        where: { fileId },
      });

      if (!file) {
        throw new Error('Media file not found');
      }

      if (file.s3Key) {
        await this.deleteFromS3(file.s3Key);
      }

      await db.mediaFile.delete({
        where: { fileId },
      });

      metrics.incrementDbOperation('delete', 'media_file', 'success');
      logger.info(`Media file deleted: ${fileId}`);
    } catch (error) {
      metrics.incrementDbOperation('delete', 'media_file', 'error');
      logger.error('Error deleting media file:', error);
      throw error;
    }
  }

  generateS3Key(userId: string, fileId: string, extension: string): string {
    const timestamp = Date.now();
    return `users/${userId}/media/${timestamp}-${fileId}.${extension}`;
  }
}

export const mediaService = new MediaService();
export default MediaService;
