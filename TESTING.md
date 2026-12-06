# Backend Testing Guide
1. Start the Flask server locally.
2. Send a valid JSON payload to the API endpoint.
3. Confirm HTTP 200 status and valid JSON output.

## Edge Cases
- Send an empty JSON body to verify 400 error handling.
- Test invalid data types to confirm graceful failure without server crash.
