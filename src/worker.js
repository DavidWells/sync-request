/**
 * sync-request - Web Worker implementation
 * JavaScript version with minimal dependencies for Web Workers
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
 * Parse response headers from fetch Response
 * @param {Headers} headers - Fetch Headers object
 * @returns {Object} Parsed headers object
 */
function parseResponseHeaders(headers) {
  const result = {};
  for (const [key, value] of headers.entries()) {
    result[key.toLowerCase()] = value;
  }
  return result;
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
 * Make a synchronous HTTP request using fetch in a Web Worker
 * Note: This uses a busy-wait approach which should only be used in Web Workers
 * @param {string} method - HTTP method (GET, POST, PUT, DELETE, etc.)
 * @param {string} requestUrl - Target URL
 * @param {RequestOptions} [options={}] - Request options
 * @returns {SyncResponse} Response object
 */
function syncRequest(method, requestUrl, options = {}) {
  // Check if we're in a Web Worker environment
  if (typeof importScripts === 'undefined' && typeof WorkerGlobalScope === 'undefined') {
    throw new Error('This implementation is designed for Web Worker environments only');
  }

  // Check if fetch is available
  if (typeof fetch === 'undefined') {
    throw new Error('fetch is not available in this Web Worker environment');
  }

  // Build the URL with query parameters
  let url = requestUrl;
  if (options.qs) {
    const separator = url.includes('?') ? '&' : '?';
    url += separator + buildQueryString(options.qs);
  }

  // Prepare fetch options
  const fetchOptions = {
    method: method.toUpperCase(),
    headers: { ...options.headers }
  };

  // Handle authentication
  if (options.auth) {
    const auth = btoa(`${options.auth.username}:${options.auth.password}`);
    fetchOptions.headers.Authorization = `Basic ${auth}`;
  }

  // Set default User-Agent if not provided
  if (!fetchOptions.headers['User-Agent']) {
    fetchOptions.headers['User-Agent'] = '@davidwells/sync-request';
  }

  // Prepare request body
  if (options.body) {
    if (typeof options.body === 'object' && !(options.body instanceof ArrayBuffer) && !(options.body instanceof FormData)) {
      if (options.json !== false) {
        fetchOptions.body = JSON.stringify(options.body);
        fetchOptions.headers['Content-Type'] = fetchOptions.headers['Content-Type'] || 'application/json';
      } else {
        fetchOptions.body = buildQueryString(options.body);
        fetchOptions.headers['Content-Type'] = fetchOptions.headers['Content-Type'] || 'application/x-www-form-urlencoded';
      }
    } else {
      fetchOptions.body = options.body;
    }
  }

  // Set up abort controller for timeout
  let controller = null;
  let timeoutId = null;
  
  if (typeof AbortController !== 'undefined') {
    controller = new AbortController();
    fetchOptions.signal = controller.signal;
    
    if (options.timeout) {
      timeoutId = setTimeout(() => {
        controller.abort();
      }, options.timeout);
    }
  }

  // Use a synchronous approach with busy waiting
  // WARNING: This should only be used in Web Workers as it will block the thread
  let response = null;
  let error = null;
  let completed = false;

  fetch(url, fetchOptions)
    .then(async (fetchResponse) => {
      let responseBody;
      
      if (options.encoding === null) {
        responseBody = await fetchResponse.arrayBuffer();
        responseBody = new Uint8Array(responseBody);
      } else {
        responseBody = await fetchResponse.text();
        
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
      const responseHeaders = parseResponseHeaders(fetchResponse.headers);

      // Create response object compatible with http-response-object
      response = new HttpResponse(fetchResponse.status, responseHeaders, responseBody, fetchResponse.url);
      completed = true;
    })
    .catch((err) => {
      error = err;
      completed = true;
    })
    .finally(() => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    });

  // Busy wait for completion (only acceptable in Web Workers)
  const start = Date.now();
  const timeout = options.timeout || 30000;
  
  while (!completed) {
    if (Date.now() - start > timeout) {
      if (controller) {
        controller.abort();
      }
      throw new Error('Request timeout');
    }
    
    // Small delay to prevent excessive CPU usage
    const now = Date.now();
    while (Date.now() - now < 1) {
      // Busy wait for 1ms
    }
  }

  if (error) {
    if (error.name === 'AbortError') {
      throw new Error('Request timeout');
    }
    throw new Error(`Request failed: ${error.message}`);
  }

  return response;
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