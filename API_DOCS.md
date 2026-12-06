# Backend API Documentation
All API endpoints accept and return JSON payloads. Ensure Content-Type is set to application/json in request headers.

## Response Format
Successful responses return HTTP 200 or 201 with structured JSON data. Errors return a descriptive message key.

## Error Handling
- 400 Bad Request: Missing or invalid input fields
- 404 Not Found: Invalid route
- 500 Internal Server Error: Unhandled exception

## Health & Core Endpoints
Verify backend connectivity by sending a GET request to the base URL or POST requests to the primary processing routes.
