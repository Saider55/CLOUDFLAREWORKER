export default {
  async fetch(req, env) {
    if (req.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const { texts, targetLang } = await req.json();

    if (!texts || !texts.length || !targetLang) {
      return new Response(
        JSON.stringify({ error: "Invalid input" }),
        { status: 400 }
      );
    }

    const joined = texts.join("\n<<<SEP>>>\n");

    const groqRes = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.GROQ_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "llama3-8b-8192",
          messages: [
            {
              role: "system",
              content:
                "You translate text. Return only translated text."
            },
            {
              role: "user",
              content:
                `Translate to ${targetLang}:\n` + joined
            }
          ],
          temperature: 0
        })
      }
    );

    if (!groqRes.ok) {
      return new Response(
        JSON.stringify({ error: "Groq failed" }),
        { status: 500 }
      );
    }

    const json = await groqRes.json();
    const output =
      json.choices?.[0]?.message?.content || "";

    const translated =
      output.split("\n<<<SEP>>>\n");

    return new Response(
      JSON.stringify({ translated }),
      {
        headers: { "Content-Type": "application/json" }
      }
    );
  }
};
