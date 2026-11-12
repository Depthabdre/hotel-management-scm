import { apiReference } from '@scalar/express-api-reference';

export const docsHandler = apiReference({
  url: '/api/v1/docs/openapi.json',
  theme: 'deepSpace',
  title: 'HMS API Reference',
  persistAuth: true,
  authentication: {
    preferredSecurityScheme: 'bearerAuth',
  },
});
