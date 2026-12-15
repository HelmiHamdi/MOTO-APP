import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

// Dossier PRIVÉ : ne jamais l'exposer avec express.static (documents d'identité)
// Sur Vercel le disque est en lecture seule : seul /tmp est inscriptible (et il est éphémère)
export const DOCS_DIR = process.env.VERCEL ? '/tmp/uploads/drivers' : path.resolve('uploads/drivers');
fs.mkdirSync(DOCS_DIR, { recursive: true });

export const upload = multer({
  storage: multer.diskStorage({
    destination: DOCS_DIR,
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase() || '.jpg'}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(jpe?g|png|webp)$/.test(file.mimetype)),
});

export const docsUpload = upload.fields([
  { name: 'cin', maxCount: 1 },
  { name: 'license', maxCount: 1 },
  { name: 'registration', maxCount: 1 },
  { name: 'insurance', maxCount: 1 },
]);