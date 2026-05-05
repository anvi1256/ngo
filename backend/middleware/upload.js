const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

// Configure Cloudinary if keys exist
if (process.env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

// Ensure local uploads directory exists for fallback
const uploadsDir = path.join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

let storage;

if (process.env.CLOUDINARY_CLOUD_NAME) {
  // Cloudinary Storage
  storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: async (req, file) => {
      const folderPath = req.params.id ? `ngo_platform/${req.params.id}` : 'ngo_platform/general';
      const ext = path.extname(file.originalname).substring(1);
      // Let Cloudinary guess resource_type, but default to 'auto' for PDFs
      let resource_type = 'auto';
      if (ext === 'pdf') resource_type = 'raw';
      
      return {
        folder: folderPath,
        format: file.mimetype.includes('image') ? ext : undefined, // keeps original format
        resource_type: resource_type,
        public_id: `${file.fieldname}-${Date.now()}`
      };
    },
  });
} else {
  // Local Disk Storage Fallback
  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const ngoDir = path.join(uploadsDir, req.params.id || 'general');
      if (!fs.existsSync(ngoDir)) {
        fs.mkdirSync(ngoDir, { recursive: true });
      }
      cb(null, ngoDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname);
      cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
    },
  });
}

const fileFilter = (req, file, cb) => {
  const allowedMimes = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('File type not supported. Use PDF, JPEG, PNG, or DOC.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB default
    files: 5,
  },
});

module.exports = upload;
