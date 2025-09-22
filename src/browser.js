/**
 * sync-request - Browser implementation using XMLHttpRequest
 * JavaScript version with minimal dependencies
 */

const HttpResponse = require('http-response-object');

/**
 * @typedef {Object} RequestOptions
 * @property {Object} [headers] - HTTP headers to send with the request
 * @property {string|Buffer|Object} [body] - Request body
 * @property {Object} [qs] - Query string parameters
 * @property {string} [encoding='utf8'] - Response encoding
 * @property {boolean} [json=false] - Parse response as JSON
 * @property {number} [timeout=30000] - Request timeout in milliseconds
 * @property {boolean} [followRedirects=true] - Follow HTTP redirects
 * @property {number} [maxRedirects=5] - Maximum number of redirects to follow
 * @property {Object} [auth] - Basic authentication {username, password}
 */

/**
 * @typedef {Object} SyncResponse
 * @property {number} statusCode - HTTP status code
 * @property {Object} headers - Response headers
 * @property {string|Buffer} body - Response body
 * @property {string} url - Final URL after redirects
 */

/**
 * Parse response headers from XMLHttpRequest
 * @param {XMLHttpRequest} xhr - XMLHttpRequest instance
 * @returns {Object} Parsed headers object
 */
function parseResponseHeaders(xhr) {
  const headers = {};
  const headerStr = xhr.getAllResponseHeaders();
  if (headerStr) {
    headerStr.split('\r\n').forEach(line => {
      const parts = line.split(': ');
      if (parts.length === 2) {
        headers[parts[0].toLowerCase()] = parts[1];
      }
    });
  }
  return headers;
}

/**
 * Build query string from object
 * @param {Object} params - Query parameters
 * @returns {string} Query string
 */
function buildQueryString(params) {
  return Object.keys(params)
    .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(params[key]))
    .join('&');
}

/**
 * Make a synchronous HTTP request using XMLHttpRequest
 * @param {string} method - HTTP method (GET, POST, PUT, DELETE, etc.)
 * @param {string} requestUrl - Target URL
 * @param {RequestOptions} [options={}] - Request options
 * @returns {SyncResponse} Response object
 */
function syncRequest(method, requestUrl, options = {}) {
  // Check if we're in a browser environment
  if (typeof XMLHttpRequest === 'undefined') {
    throw new Error('XMLHttpRequest is not available. This implementation requires a browser environment.');
  }

  // Build the URL with query parameters
  let url = requestUrl;
  if (options.qs) {
    const separator = url.includes('?') ? '&' : '?';
    url += separator + buildQueryString(options.qs);
  }

  // Create XMLHttpRequest
  const xhr = new XMLHttpRequest();
  
  // Open the request synchronously
  xhr.open(method.toUpperCase(), url, false); // false = synchronous
  
  // Set headers
  if (options.headers) {
    Object.keys(options.headers).forEach(key => {
      xhr.setRequestHeader(key, options.headers[key]);
    });
  }

  // Handle authentication
  if (options.auth) {
    const auth = btoa(`${options.auth.username}:${options.auth.password}`);
    xhr.setRequestHeader('Authorization', `Basic ${auth}`);
  }

  // Set default User-Agent if not provided
  if (!options.headers || !options.headers['User-Agent']) {
    try {
      xhr.setRequestHeader('User-Agent', '@davidwells/sync-request');
    } catch (e) {
      // Some browsers don't allow setting User-Agent
    }
  }

  // Set timeout
  if (options.timeout) {
    xhr.timeout = options.timeout;
  }

  // Prepare request body
  let requestBody = null;
  if (options.body) {
    if (typeof options.body === 'object' && !(options.body instanceof ArrayBuffer) && !(options.body instanceof FormData)) {
      if (options.json !== false) {
        requestBody = JSON.stringify(options.body);
        xhr.setRequestHeader('Content-Type', 'application/json');
      } else {
        requestBody = buildQueryString(options.body);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
      }
    } else {
      requestBody = options.body;
    }
  }

  // Handle response type
  if (options.encoding === null) {
    xhr.responseType = 'arraybuffer';
  }

  try {
    // Send the request
    xhr.send(requestBody);
    
    // Handle timeout
    if (xhr.readyState !== 4) {
      throw new Error('Request timeout');
    }

    // Get response data
    let responseBody;
    if (options.encoding === null) {
      responseBody = new Uint8Array(xhr.response);
    } else {
      responseBody = xhr.responseText;
      
      // Parse JSON if requested
      if (options.json && responseBody) {
        try {
          responseBody = JSON.parse(responseBody);
        } catch (e) {
          // Keep as string if JSON parsing fails
        }
      }
    }

    // Parse response headers
    const responseHeaders = parseResponseHeaders(xhr);

    // Create response object compatible with http-response-object
    return new HttpResponse(xhr.status, responseHeaders, responseBody, url);

  } catch (error) {
    // Handle various error types
    if (xhr.status === 0) {
      throw new Error('Network error or CORS policy blocked the request');
    }
    
    throw new Error(`Request failed: ${error.message}`);
  }
}

/**
 * Make a synchronous GET request
 * @param {string} url - Target URL
 * @param {RequestOptions} [options={}] - Request options
 * @returns {SyncResponse} Response object
 */
syncRequest.get = function(url, options) {
  return syncRequest('GET', url, options);
};

/**
 * Make a synchronous POST request
 * @param {string} url - Target URL
 * @param {RequestOptions} [options={}] - Request options
 * @returns {SyncResponse} Response object
 */
syncRequest.post = function(url, options) {
  return syncRequest('POST', url, options);
};

/**
 * Make a synchronous PUT request
 * @param {string} url - Target URL
 * @param {RequestOptions} [options={}] - Request options
 * @returns {SyncResponse} Response object
 */
syncRequest.put = function(url, options) {
  return syncRequest('PUT', url, options);
};

/**
 * Make a synchronous DELETE request
 * @param {string} url - Target URL
 * @param {RequestOptions} [options={}] - Request options
 * @returns {SyncResponse} Response object
 */
syncRequest.delete = function(url, options) {
  return syncRequest('DELETE', url, options);
};

/**
 * Make a synchronous PATCH request
 * @param {string} url - Target URL
 * @param {RequestOptions} [options={}] - Request options
 * @returns {SyncResponse} Response object
 */
syncRequest.patch = function(url, options) {
  return syncRequest('PATCH', url, options);
};

/**
 * Make a synchronous HEAD request
 * @param {string} url - Target URL
 * @param {RequestOptions} [options={}] - Request options
 * @returns {SyncResponse} Response object
 */
syncRequest.head = function(url, options) {
  return syncRequest('HEAD', url, options);
};

module.exports = syncRequest;