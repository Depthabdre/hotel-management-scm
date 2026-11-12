import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'HMS Backend API',
      version: '1.0.0',
      description: 'Hotel Management System - Team Alpha (@Horan Internship)',
    },
    servers: [{ url: '/api/v1' }],
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
  apis: ['./src/routes/*.ts'],
};

export const openapiSpec = swaggerJsdoc(options);
