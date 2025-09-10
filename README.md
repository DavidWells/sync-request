# @davidwells/sync-request

Make synchronous web requests with minimal dependencies. This is a JavaScript version of the sync-request package, converted from TypeScript and optimized to reduce security vulnerabilities by minimizing dependencies.

## Installation

```bash
npm install @davidwells/sync-request
```

## Usage

```javascript
const syncRequest = require('@davidwells/sync-request');

// GET request
const response = syncRequest.get('https://api.example.com/data');
console.log(response.statusCode); // 200
console.log(response.body); // Response body as string

// POST request with JSON
const postResponse = syncRequest.post('https://api.example.com/users', {
  json: true,
  body: {
    name: 'John Doe',
    email: 'john@example.com'
  }
});

// With query parameters
const getResponse = syncRequest.get('https://api.example.com/search', {
  qs: {
    q: 'javascript',
    limit: 10
  }
});

// With custom headers
const authResponse = syncRequest.get('https://api.example.com/protected', {
  headers: {
    'Authorization': 'Bearer your-token'
  }
});

// With basic authentication
const basicAuthResponse = syncRequest.get('https://api.example.com/secure', {
  auth: {
    username: 'user',
    password: 'pass'
  }
});
```

## API

### syncRequest(method, url, options)

Make a synchronous HTTP request.

**Parameters:**
- `method` (string) - HTTP method (GET, POST, PUT, DELETE, etc.)
- `url` (string) - Target URL
- `options` (object) - Request options

**Options:**
- `headers` (object) - HTTP headers to send with the request
- `body` (string|Buffer|object) - Request body
- `qs` (object) - Query string parameters
- `encoding` (string) - Response encoding (default: 'utf8')
- `json` (boolean) - Parse response as JSON (default: false)
- `timeout` (number) - Request timeout in milliseconds (default: 30000)
- `auth` (object) - Basic authentication {username, password}

**Returns:** Response object with `statusCode`, `headers`, `body`, and `url` properties.

### Convenience Methods

- `syncRequest.get(url, options)` - Make a GET request
- `syncRequest.post(url, options)` - Make a POST request
- `syncRequest.put(url, options)` - Make a PUT request
- `syncRequest.delete(url, options)` - Make a DELETE request
- `syncRequest.patch(url, options)` - Make a PATCH request
- `syncRequest.head(url, options)` - Make a HEAD request

## Security Improvements

This version has been optimized to minimize dependencies and reduce potential security vulnerabilities:

- **Minimal dependencies**: Only uses `http-response-object` for response compatibility
- **No outdated packages**: Eliminates the dependency chain that included vulnerable packages
- **Pure Node.js implementation**: Uses Node.js built-in modules for HTTP requests
- **JSDoc typing**: Provides TypeScript-compatible type information without TypeScript dependency

## Differences from Original sync-request

- Converted from TypeScript to JavaScript with JSDoc type annotations
- Significantly reduced dependency tree
- Maintained API compatibility with the original package
- Uses Node.js child_process for synchronous execution instead of sync-rpc
- Optimized for modern Node.js versions (12+)

## Testing

```bash
npm test
```

Tests use the [uvu](https://github.com/lukeed/uvu) test framework for fast, lightweight testing.

## Contributing

Please ensure all tests pass and code follows the existing style conventions.

## License

MIT

## Credits

Based on the original [sync-request](https://github.com/ForbesLindesay/sync-request) package by Forbes Lindesay, converted and optimized for security and maintainability.