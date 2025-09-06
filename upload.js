const { parse } = require('lambda-multipart-parser');
const fs = require('fs');
const crypto = require('crypto');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }
  
  try {
    const result = await parse(event);
    const file = result.files[0];
    
    if (!file) return { statusCode: 400, body: 'No file uploaded' };
    
    // Save file (simplified example)
    const fileId = crypto.randomBytes(4).toString('hex');
    // You'd need to implement actual file storage
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        url: `https://your-site.netlify.app/sites/${fileId}`
      })
    };
  } catch (error) {
    return { statusCode: 500, body: error.toString() };
  }
};