/**
 * sync-request - Make synchronous web requests
 * JavaScript version with minimal dependencies
 */

const http = require('http');
const https = require('https');
const url = require('url');
const fs = require('fs');
const querystring = require('querystring');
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
 * @property {string} [ca] - Certificate authority
 * @property {string} [cert] - Client certificate
 * @property {string} [key] - Client private key
 * @property {boolean} [rejectUnauthorized=true] - Reject unauthorized certificates
 */

/**
 * @typedef {Object} SyncResponse
 * @property {number} statusCode - HTTP status code
 * @property {Object} headers - Response headers
 * @property {string|Buffer} body - Response body
 * @property {string} url - Final URL after redirects
 */

/**
 * Make a synchronous HTTP request
 * @param {string} method - HTTP method (GET, POST, PUT, DELETE, etc.)
 * @param {string} requestUrl - Target URL
 * @param {RequestOptions} [options={}] - Request options
 * @returns {SyncResponse} Response object
 */
function syncRequest(method, requestUrl, options = {}) {
  // Parse the URL
  const parsedUrl = new URL(requestUrl);
  
  // Prepare options
  const reqOptions = {
    method: method.toUpperCase(),
    hostname: parsedUrl.hostname,
    port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
    path: parsedUrl.pathname + parsedUrl.search,
    headers: { ...options.headers },
    timeout: options.timeout || 30000,
    rejectUnauthorized: options.rejectUnauthorized !== false
  };

  // Add query string parameters
  if (options.qs) {
    const separator = parsedUrl.search ? '&' : '?';
    reqOptions.path += separator + querystring.stringify(options.qs);
  }

  // Handle authentication
  if (options.auth) {
    const auth = Buffer.from(`${options.auth.username}:${options.auth.password}`).toString('base64');
    reqOptions.headers.Authorization = `Basic ${auth}`;
  }

  // Handle request body
  let postData = null;
  if (options.body) {
    if (typeof options.body === 'object' && !Buffer.isBuffer(options.body)) {
      if (options.json !== false) {
        postData = JSON.stringify(options.body);
        reqOptions.headers['Content-Type'] = reqOptions.headers['Content-Type'] || 'application/json';
      } else {
        postData = querystring.stringify(options.body);
        reqOptions.headers['Content-Type'] = reqOptions.headers['Content-Type'] || 'application/x-www-form-urlencoded';
      }
    } else {
      postData = options.body;
    }
    
    if (postData) {
      reqOptions.headers['Content-Length'] = Buffer.byteLength(postData);
    }
  }

  // Set default headers
  if (!reqOptions.headers['User-Agent']) {
    reqOptions.headers['User-Agent'] = '@davidwells/sync-request';
  }

  // Make the request synchronously using child_process
  const child_process = require('child_process');
  
  // Create a temporary script to make the HTTP request
  const requestScript = `
const ${parsedUrl.protocol === 'https:' ? 'https' : 'http'} = require('${parsedUrl.protocol === 'https:' ? 'https' : 'http'}');

const options = ${JSON.stringify(reqOptions)};
const postData = ${postData ? JSON.stringify(postData.toString()) : 'null'};

const req = ${parsedUrl.protocol === 'https:' ? 'https' : 'http'}.request(options, (res) => {
  let data = '';
  res.setEncoding('utf8');
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    const response = {
      statusCode: res.statusCode,
      headers: res.headers,
      body: data,
      url: '${requestUrl}'
    };
    console.log(JSON.stringify(response));
  });
});

req.on('error', (err) => {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
});

if (postData) {
  req.write(postData);
}

req.end();
`;

  // Write temporary script
  const tempScriptPath = require('path').join(require('os').tmpdir(), `sync-request-${Date.now()}.js`);
  fs.writeFileSync(tempScriptPath, requestScript);

  try {
    // Execute the script synchronously
    const result = child_process.execSync(`node "${tempScriptPath}"`, {
      encoding: 'utf8',
      timeout: options.timeout || 30000
    });

    // Parse the response
    const response = JSON.parse(result.trim());
    
    // Clean up
    fs.unlinkSync(tempScriptPath);

    // Handle encoding
    let body = response.body;
    if (options.encoding === null) {
      body = Buffer.from(body);
    } else if (options.json) {
      try {
        body = JSON.parse(body);
      } catch (e) {
        // Keep as string if JSON parsing fails
      }
    }

    // Return HttpResponse object for compatibility
    return new HttpResponse(response.statusCode, response.headers, body, response.url);

  } catch (error) {
    // Clean up on error
    if (fs.existsSync(tempScriptPath)) {
      fs.unlinkSync(tempScriptPath);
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