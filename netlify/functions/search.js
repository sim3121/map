const fetch = require('node-fetch');

exports.handler = async function (event) {
  const query = event.queryStringParameters?.q || '';
  const limit = event.queryStringParameters?.limit || '5';
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=${limit}&q=${encodeURIComponent(query)}&addressdetails=1`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'distance-app/1.0',
        'Accept-Language': 'ko',
      },
    });
    const data = await response.json();
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify(data),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'search failed' }),
    };
  }
};
