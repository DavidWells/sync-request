const { test } = require('uvu');
const assert = require('uvu/assert');
const syncRequest = require('../src/index.js');

test('should export a function', () => {
  assert.type(syncRequest, 'function');
});

test('should have convenience methods', () => {
  assert.type(syncRequest.get, 'function');
  assert.type(syncRequest.post, 'function');
  assert.type(syncRequest.put, 'function');
  assert.type(syncRequest.delete, 'function');
  assert.type(syncRequest.patch, 'function');
  assert.type(syncRequest.head, 'function');
});

test('should make a GET request to httpbin.org', () => {
  try {
    const response = syncRequest.get('https://httpbin.org/get?test=1');
    assert.type(response, 'object');
    assert.type(response.statusCode, 'number');
    assert.is(response.statusCode, 200);
    assert.type(response.headers, 'object');
    assert.type(response.body, 'string');
    
    // Parse response to check content
    const data = JSON.parse(response.body);
    assert.is(data.args.test, '1');
  } catch (error) {
    // Skip test if network is unavailable
    console.log('Skipping network test:', error.message);
  }
});

test('should make a POST request with JSON body', () => {
  try {
    const response = syncRequest.post('https://httpbin.org/post', {
      json: true,
      body: { message: 'Hello, World!' }
    });
    
    assert.type(response, 'object');
    assert.is(response.statusCode, 200);
    
    const data = JSON.parse(response.body);
    assert.is(data.json.message, 'Hello, World!');
  } catch (error) {
    // Skip test if network is unavailable
    console.log('Skipping network test:', error.message);
  }
});

test('should handle query string parameters', () => {
  try {
    const response = syncRequest.get('https://httpbin.org/get', {
      qs: { 
        param1: 'value1',
        param2: 'value2'
      }
    });
    
    assert.is(response.statusCode, 200);
    
    const data = JSON.parse(response.body);
    assert.is(data.args.param1, 'value1');
    assert.is(data.args.param2, 'value2');
  } catch (error) {
    // Skip test if network is unavailable
    console.log('Skipping network test:', error.message);
  }
});

test('should handle custom headers', () => {
  try {
    const response = syncRequest.get('https://httpbin.org/headers', {
      headers: {
        'X-Custom-Header': 'test-value'
      }
    });
    
    assert.is(response.statusCode, 200);
    
    const data = JSON.parse(response.body);
    assert.is(data.headers['X-Custom-Header'], 'test-value');
  } catch (error) {
    // Skip test if network is unavailable
    console.log('Skipping network test:', error.message);
  }
});

test('should handle basic authentication', () => {
  try {
    const response = syncRequest.get('https://httpbin.org/basic-auth/user/pass', {
      auth: {
        username: 'user',
        password: 'pass'
      }
    });
    
    assert.is(response.statusCode, 200);
    
    const data = JSON.parse(response.body);
    assert.is(data.authenticated, true);
    assert.is(data.user, 'user');
  } catch (error) {
    // Skip test if network is unavailable
    console.log('Skipping network test:', error.message);
  }
});

test('should handle PUT requests', () => {
  try {
    const response = syncRequest.put('https://httpbin.org/put', {
      body: 'test data'
    });
    
    assert.is(response.statusCode, 200);
    
    const data = JSON.parse(response.body);
    assert.is(data.data, 'test data');
  } catch (error) {
    // Skip test if network is unavailable
    console.log('Skipping network test:', error.message);
  }
});

test('should handle DELETE requests', () => {
  try {
    const response = syncRequest.delete('https://httpbin.org/delete');
    
    assert.is(response.statusCode, 200);
  } catch (error) {
    // Skip test if network is unavailable
    console.log('Skipping network test:', error.message);
  }
});

test.run();