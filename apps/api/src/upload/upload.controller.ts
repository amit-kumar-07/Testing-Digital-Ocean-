// ════════════════════════════════════════════════════════════
//  Upload Controller — File upload endpoint for avatars/images
//  Images are auto-compressed with sharp (WebP, max 512×512)
// ════════════════════════════════════════════════════════════

import {
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Get,
  Param,
  Res,
  Logger,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { diskStorage } from 'multer';
import { extname, join, parse } from 'path';
import { v4 as uuid } from 'uuid';
import { Response } from 'express';
import { existsSync, mkdirSync, unlinkSync } from 'fs';
import sharp from 'sharp';

// Use a stable absolute path: walk up from __dirname until we find the
// monorepo root (the one whose package.json has name "quick-cuts").
function findProjectRoot(startDir: string): string {
  let dir = startDir;
  for (let i = 0; i < 10; i++) {
    const pkgPath = join(dir, 'package.json');
    if (existsSync(pkgPath)) {
      try {
        const pkg = require(pkgPath);
        if (pkg.name === 'quick-cuts') return dir;
      } catch { /* ignore */ }
    }
    const parent = join(dir, '..');
    if (parent === dir) break;
    dir = parent;
  }
  // Fallback: assume cwd is the root
  return process.cwd();
}

const UPLOADS_DIR = join(findProjectRoot(__dirname), 'uploads');

// Ensure the directory exists at startup
if (!existsSync(UPLOADS_DIR)) {
  mkdirSync(UPLOADS_DIR, { recursive: true });
}

// ─── Image compression config ───────────────────────────────
const MAX_DIMENSION = 512;   // px — resize larger images
const WEBP_QUALITY = 75;     // 0-100 — good balance of size vs quality

@Controller('upload')
export class UploadController {
  private readonly logger = new Logger(UploadController.name);
  @Post('avatar')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
        filename: (_req, file, cb) => {
          const ext = extname(file.originalname) || '.jpg';
          cb(null, `${uuid()}${ext}`);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.match(/^image\/(jpeg|png|webp|gif)$/)) {
          return cb(new BadRequestException('Only image files are allowed'), false);
        }
        cb(null, true);
      },
    }),
  )
  async uploadAvatar(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    // ── Compress & convert to WebP ────────────────────────
    const originalPath = file.path;
    const { name } = parse(file.filename);
    const webpFilename = `${name}.webp`;
    const webpPath = join(UPLOADS_DIR, webpFilename);

    try {
      await sharp(originalPath)
        .resize(MAX_DIMENSION, MAX_DIMENSION, {
          fit: 'inside',            // maintain aspect ratio
          withoutEnlargement: true, // don't upscale small images
        })
        .webp({ quality: WEBP_QUALITY })
        .toFile(webpPath);

      // Remove the original uncompressed file
      try { unlinkSync(originalPath); } catch {}

      this.logger.log(
        `Avatar compressed: ${file.originalname} (${(file.size / 1024).toFixed(0)} KB) → ${webpFilename}`,
      );

      return { url: `/upload/${webpFilename}` };
    } catch (err) {
      this.logger.error('Sharp compression failed, serving original', err);
      // Fallback: return original if sharp fails
      return { url: `/upload/${file.filename}` };
    }
  }

  @Get(':filename')
  serveFile(@Param('filename') filename: string, @Res() res: Response) {
    // Sanitize — prevent directory traversal
    const safe = filename.replace(/[^a-zA-Z0-9._-]/g, '');
    const filePath = join(UPLOADS_DIR, safe);
    if (!existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found' });
    }
    return res.sendFile(filePath);
  }
}
