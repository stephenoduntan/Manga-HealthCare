import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export type StorageFolder = 'prescriptions' | 'consultations' | 'credentials';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly baseUploadDir: string;

  constructor() {
    this.baseUploadDir = path.resolve(process.cwd(), 'uploads');
    this.ensureDirectory(this.baseUploadDir);
    this.ensureDirectory(path.join(this.baseUploadDir, 'prescriptions'));
    this.ensureDirectory(path.join(this.baseUploadDir, 'consultations'));
    this.ensureDirectory(path.join(this.baseUploadDir, 'credentials'));
  }

  private ensureDirectory(dirPath: string) {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  async saveFile(subDir: StorageFolder, fileName: string, buffer: Buffer): Promise<string> {
    const safeFileName = path.basename(fileName);
    const targetDir = path.join(this.baseUploadDir, subDir);
    this.ensureDirectory(targetDir);
    const filePath = path.join(targetDir, safeFileName);

    await fs.promises.writeFile(filePath, buffer);
    this.logger.log(`Stored file locally at ${filePath}`);

    return `/api/v1/consultations/documents/local/${subDir}/${safeFileName}`;
  }

  async getFile(subDir: StorageFolder, fileName: string): Promise<Buffer | null> {
    const safeFileName = path.basename(fileName);
    const filePath = path.join(this.baseUploadDir, subDir, safeFileName);
    if (!fs.existsSync(filePath)) {
      return null;
    }
    return await fs.promises.readFile(filePath);
  }

  getFilePath(subDir: StorageFolder, fileName: string): string {
    return path.join(this.baseUploadDir, subDir, path.basename(fileName));
  }
}
