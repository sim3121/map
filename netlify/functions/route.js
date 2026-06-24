const fetch = require('node-fetch');

exports.handler = async function (event) {
  const startLat = event.queryStringParameters?.startLat || '';
  const startLon = event.queryStringParameters?.startLon || '';
  const endLat = event.queryStringParameters?.endLat || '';
  const endLon = event.queryStringParameters?.endLon || '';
  const url = `https://router.project-osrm.org/route/v1/driving/${startLon},${startLat};${endLon},${endLat}?overview=false`;

  try {
    const response = await fetch(url);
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
      body: JSON.stringify({ error: 'route failed' }),
    };
  }
};
