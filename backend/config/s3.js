/**
 * AWS S3 configuration for file uploads
 */

const AWS = require('aws-sdk');

// Initialize S3
let s3;

const initializeS3 = () => {
  // Only initialize if not already initialized and in production
  if (!s3 && process.env.NODE_ENV === 'production') {
    // Configure AWS
    AWS.config.update({
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION || 'us-east-1'
    });
    
    // Create S3 instance
    s3 = new AWS.S3();
    console.log('AWS S3 initialized');
  } else if (!s3) {
    console.log('AWS S3 not initialized (development mode)');
  }
  
  return s3;
};

// Upload file to S3
const uploadToS3 = async (file, folder = 'uploads') => {
  try {
    // Initialize S3 if not already initialized
    const s3Instance = initializeS3();
    
    if (!s3Instance) {
      throw new Error('S3 not initialized');
    }
    
    // Generate unique filename
    const filename = `${folder}/${Date.now()}-${file.originalname}`;
    
    // Upload parameters
    const params = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: filename,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: 'public-read'
    };
    
    // Upload to S3
    const data = await s3Instance.upload(params).promise();
    
    return {
      url: data.Location,
      key: data.Key
    };
  } catch (error) {
    console.error('Error uploading to S3:', error);
    throw new Error('File upload failed');
  }
};

// Delete file from S3
const deleteFromS3 = async (key) => {
  try {
    // Initialize S3 if not already initialized
    const s3Instance = initializeS3();
    
    if (!s3Instance) {
      throw new Error('S3 not initialized');
    }
    
    // Delete parameters
    const params = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key
    };
    
    // Delete from S3
    await s3Instance.deleteObject(params).promise();
    
    return true;
  } catch (error) {
    console.error('Error deleting from S3:', error);
    throw new Error('File deletion failed');
  }
};

module.exports = {
  initializeS3,
  uploadToS3,
  deleteFromS3
};