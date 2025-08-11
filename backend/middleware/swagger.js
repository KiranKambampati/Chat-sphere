/**
 * Swagger/OpenAPI documentation middleware
 * Provides interactive API documentation
 */
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const path = require('path');

/**
 * Configure Swagger documentation
 * @param {Object} app - Express app instance
 * @returns {Object} Express app instance with Swagger configured
 */
const configureSwagger = (app) => {
  // Skip in production unless explicitly enabled
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DOCS !== 'true') {
    return app;
  }
  
  // Swagger definition
  const swaggerOptions = {
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'ChatSphere API Documentation',
        version: '1.0.0',
        description: 'API documentation for the ChatSphere messaging platform',
        license: {
          name: 'MIT',
          url: 'https://opensource.org/licenses/MIT',
        },
        contact: {
          name: 'ChatSphere Support',
          url: 'https://chatsphere.example.com',
          email: 'support@chatsphere.example.com',
        },
      },
      servers: [
        {
          url: process.env.API_URL || 'http://localhost:5000',
          description: 'Development server',
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
          cookieAuth: {
            type: 'apiKey',
            in: 'cookie',
            name: 'jwt',
          },
        },
      },
      security: [
        { bearerAuth: [] },
        { cookieAuth: [] },
      ],
    },
    apis: [
      path.join(__dirname, '../routes/*.js'),
      path.join(__dirname, '../models/*.js'),
      path.join(__dirname, '../app.js'),
    ],
  };
  
  // Initialize swagger-jsdoc
  const swaggerSpec = swaggerJsdoc(swaggerOptions);
  
  // Serve swagger docs
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'ChatSphere API Documentation',
  }));
  
  // Serve swagger spec as JSON
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });
  
  console.log('API Documentation available at /api-docs');
  
  return app;
};

/**
 * Generate OpenAPI schema for a model
 * Helper function to generate OpenAPI schema for Mongoose models
 * @param {Object} model - Mongoose model
 * @param {String} name - Model name
 * @returns {Object} OpenAPI schema
 */
const generateModelSchema = (model, name) => {
  const schema = {};
  const paths = {};
  const modelSchema = model.schema.obj;
  
  // Generate schema properties
  const properties = {};
  Object.keys(modelSchema).forEach(key => {
    const field = modelSchema[key];
    let type = field.type ? field.type.name.toLowerCase() : 'string';
    
    // Map Mongoose types to OpenAPI types
    switch (type) {
      case 'string':
        properties[key] = {
          type: 'string',
          example: field.example || '',
        };
        break;
      case 'number':
        properties[key] = {
          type: 'number',
          example: field.example || 0,
        };
        break;
      case 'boolean':
        properties[key] = {
          type: 'boolean',
          example: field.example || false,
        };
        break;
      case 'date':
        properties[key] = {
          type: 'string',
          format: 'date-time',
          example: new Date().toISOString(),
        };
        break;
      case 'objectid':
        properties[key] = {
          type: 'string',
          format: 'uuid',
          example: '507f1f77bcf86cd799439011',
        };
        break;
      case 'array':
        properties[key] = {
          type: 'array',
          items: {
            type: 'string',
          },
        };
        break;
      default:
        properties[key] = {
          type: 'string',
          example: '',
        };
    }
    
    // Add description if available
    if (field.description) {
      properties[key].description = field.description;
    }
    
    // Add enum if available
    if (field.enum) {
      properties[key].enum = field.enum;
    }
  });
  
  // Add _id field
  properties._id = {
    type: 'string',
    format: 'uuid',
    example: '507f1f77bcf86cd799439011',
    description: 'Unique identifier',
  };
  
  // Add timestamps fields
  properties.createdAt = {
    type: 'string',
    format: 'date-time',
    example: new Date().toISOString(),
    description: 'Creation timestamp',
  };
  
  properties.updatedAt = {
    type: 'string',
    format: 'date-time',
    example: new Date().toISOString(),
    description: 'Last update timestamp',
  };
  
  // Create schema
  schema[name] = {
    type: 'object',
    properties,
  };
  
  return { schema, paths };
};

module.exports = {
  configureSwagger,
  generateModelSchema,
};