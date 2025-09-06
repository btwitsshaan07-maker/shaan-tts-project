// This is our secure "middleman" function.
// It runs on a server, not in the user's browser, so the API key is safe.

exports.handler = async function (event, context) {
  // 1. Validate the request
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405, // Method Not Allowed
      body: JSON.stringify({ error: 'Only POST requests are allowed' }),
    };
  }

  if (!event.body) {
    return {
      statusCode: 400, // Bad Request
      body: JSON.stringify({ error: 'Request body is missing' }),
    };
  }

  try {
    // 2. Get the data (text, voice, style) sent from your website.
    const { text, voice, style } = JSON.parse(event.body);

    // 3. Access the secret API key from a secure environment variable.
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'API key is not configured on the server.' }),
      };
    }
    
    const prompt = style ? `Say ${style}: ${text}` : text;

    // 4. Prepare the request payload for the Google API.
    const payload = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice }
          }
        }
      },
    };

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;

    // 5. Call the Google API from the secure server.
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorData = await response.json();
        // Forward the specific error message from Google's API
        throw new Error(errorData.error?.message || 'The AI API request failed.');
    }

    const result = await response.json();

    // 6. Send the successful result back to your website.
    // The entire result is forwarded so the frontend can check for safety issues.
    return {
      statusCode: 200,
      body: JSON.stringify(result),
    };

  } catch (error) {
    console.error('Error in serverless function:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message }),
    };
  }
};

