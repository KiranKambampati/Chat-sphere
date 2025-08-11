const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { AppError } = require('../utils/errorHandler');
const { validateFileType, validateFileSize } = require('../utils/validation');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Define allowed file types
const allowedFileTypes = {
  'image': ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
  'video': ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo', 'video/x-ms-wmv'],
  'audio': ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/mp4'],
  'document': [
    'application/pdf', 
    'application/msword', 
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'text/csv',
    'application/json',
    'application/xml',
    'text/xml'
  ]
};

// Configure local storage
const localStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Create folder for file type if it doesn't exist
    let folder = 'misc';
    
    // Determine folder based on mimetype
    if (file.mimetype.startsWith('image/')) folder = 'images';
    else if (file.mimetype.startsWith('video/')) folder = 'videos';
    else if (file.mimetype.startsWith('audio/')) folder = 'audio';
    else if (allowedFileTypes.document.includes(file.mimetype)) folder = 'documents';
    
    const folderPath = path.join(uploadsDir, folder);
    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
    }
    
    cb(null, folderPath);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with original extension
    const fileExtension = path.extname(file.originalname) || 
                         `.${file.mimetype.split('/')[1]}`;
    const uniqueFilename = `${uuidv4()}${fileExtension}`;
    cb(null, uniqueFilename);
  }
});

// File filter function
const fileFilter = (req, file, cb) => {
  // Get file type from request or default to all
  const fileType = req.query.fileType || 'all';
  
  // Check if file type is allowed
  if (fileType === 'all' || 
      (allowedFileTypes[fileType] && allowedFileTypes[fileType].includes(file.mimetype)) ||
      Object.values(allowedFileTypes).some(types => types.includes(file.mimetype))) {
    cb(null, true);
  } else {
    cb(new AppError(`Invalid file type. Allowed types: ${fileType === 'all' ? 'images, videos, audio, documents' : fileType}`, 400), false);
  }
};

// Configure multer for local storage
const upload = multer({
  storage: localStorage,
  fileFilter: fileFilter,
  limits: {
    fileSize: process.env.MAX_FILE_SIZE || 10 * 1024 * 1024, // Default 10MB limit
    files: 5 // Maximum 5 files per upload
  }
});

// Middleware to handle file uploads
const uploadFile = (fieldName, maxCount = 1) => {
  return (req, res, next) => {
    upload.array(fieldName, maxCount)(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(new AppError(`File too large. Maximum size is ${(process.env.MAX_FILE_SIZE / (1024 * 1024)) || 10}MB.`, 400));
          } else if (err.code === 'LIMIT_FILE_COUNT') {
            return next(new AppError(`Too many files. Maximum is ${maxCount} files.`, 400));
          } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return next(new AppError(`Unexpected field: ${err.field}. Expected: ${fieldName}.`, 400));
          }
          return next(new AppError(`Upload error: ${err.message}`, 400));
        }
        return next(err);
      }

      // No files uploaded
      if (!req.files || req.files.length === 0) {
        return next();
      }

      // Transform file objects to have consistent format
      req.files = req.files.map(file => {
        // Determine file type category
        let fileType = 'misc';
        if (file.mimetype.startsWith('image/')) fileType = 'image';
        else if (file.mimetype.startsWith('video/')) fileType = 'video';
        else if (file.mimetype.startsWith('audio/')) fileType = 'audio';
        else if (allowedFileTypes.document.includes(file.mimetype)) fileType = 'document';
        
        // Get relative path from uploads directory
        const relativePath = path.relative(uploadsDir, file.path);
        
        return {
          filename: file.filename,
          originalname: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          path: file.path,
          relativePath: relativePath,
          url: `${req.protocol}://${req.get('host')}/uploads/${relativePath}`,
          fileType: fileType
        };
      });

      next();
    });
  };
};

// Middleware to handle file uploads with specific file types
const uploadImage = (fieldName, maxCount = 1) => {
  return (req, res, next) => {
    req.query.fileType = 'image';
    uploadFile(fieldName, maxCount)(req, res, next);
  };
};

const uploadVideo = (fieldName, maxCount = 1) => {
  return (req, res, next) => {
    req.query.fileType = 'video';
    uploadFile(fieldName, maxCount)(req, res, next);
  };
};

const uploadAudio = (fieldName, maxCount = 1) => {
  return (req, res, next) => {
    req.query.fileType = 'audio';
    uploadFile(fieldName, maxCount)(req, res, next);
  };
};

const uploadDocument = (fieldName, maxCount = 1) => {
  return (req, res, next) => {
    req.query.fileType = 'document';
    uploadFile(fieldName, maxCount)(req, res, next);
  };
};

// Middleware to handle multiple fields with different file types
const uploadFields = (fields) => {
  return (req, res, next) => {
    upload.fields(fields)(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(new AppError(`File too large. Maximum size is ${(process.env.MAX_FILE_SIZE / (1024 * 1024)) || 10}MB.`, 400));
          } else if (err.code === 'LIMIT_FILE_COUNT') {
            return next(new AppError(`Too many files uploaded.`, 400));
          } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return next(new AppError(`Unexpected field: ${err.field}.`, 400));
          }
          return next(new AppError(`Upload error: ${err.message}`, 400));
        }
        return next(err);
      }

      // No files uploaded
      if (!req.files) {
        return next();
      }

      // Transform file objects to have consistent format
      Object.keys(req.files).forEach(fieldName => {
        req.files[fieldName] = req.files[fieldName].map(file => {
          // Determine file type category
          let fileType = 'misc';
          if (file.mimetype.startsWith('image/')) fileType = 'image';
          else if (file.mimetype.startsWith('video/')) fileType = 'video';
          else if (file.mimetype.startsWith('audio/')) fileType = 'audio';
          else if (allowedFileTypes.document.includes(file.mimetype)) fileType = 'document';
          
          // Get relative path from uploads directory
          const relativePath = path.relative(uploadsDir, file.path);
          
          return {
            filename: file.filename,
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            path: file.path,
            relativePath: relativePath,
            url: `${req.protocol}://${req.get('host')}/uploads/${relativePath}`,
            fileType: fileType
          };
        });
      });

      next();
    });
  };
};

// Middleware to handle file deletion
const deleteFile = (filePath) => {
  if (!filePath) return false;

  try {
    // Handle both absolute paths and relative paths
    let fullPath = filePath;
    if (!path.isAbsolute(filePath)) {
      fullPath = path.join(uploadsDir, filePath);
    }
    
    // Check if file exists
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
};

// Middleware to handle file deletion from request
const deleteUploadedFile = (req, res, next) => {
  if (req.file && req.file.path) {
    deleteFile(req.file.path);
  }
  
  if (req.files) {
    if (Array.isArray(req.files)) {
      req.files.forEach(file => {
        if (file.path) deleteFile(file.path);
      });
    } else {
      // Handle fields with multiple files
      Object.keys(req.files).forEach(fieldName => {
        req.files[fieldName].forEach(file => {
          if (file.path) deleteFile(file.path);
        });
      });
    }
  }
  
  next();
};

module.exports = {
  // Upload middleware
  uploadFile,
  uploadImage,
  uploadVideo,
  uploadAudio,
  uploadDocument,
  uploadFields,
  
  // File operations
  deleteFile,
  deleteUploadedFile,
  
  // For backward compatibility
  single: (fieldName) => upload.single(fieldName),
  array: (fieldName, maxCount) => upload.array(fieldName, maxCount),
  fields: (fields) => upload.fields(fields)
};