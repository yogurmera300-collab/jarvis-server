
const http = require("http");

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-jarvis-token");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET" && req.url === "/") {
    res.end("JARVIS SERVER ONLINE");
    return;
  }

  if (req.method !== "POST" || req.url !== "/chat") {
    res.writeHead(404);
    return res.end("Not found");
  }

  if (req.headers["x-jarvis-token"] !== process.env.JARVIS_ACCESS_TOKEN) {
    res.writeHead(401);
    return res.end(JSON.stringify({ error: "No autorizado" }));
  }

  let body = "";
  req.on("data", chunk => body += chunk);

  req.on("end", async () => {
    try {
      const { message } = JSON.parse(body);

      if (typeof message !== "string" || !message.trim() || message.length > 2000) {
        res.writeHead(400);
        return res.end(JSON.stringify({ error: "Mensaje no válido" }));
      }

      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: "gpt-6.2-astra",
          instructions: "Eres JARVIS, un asistente inteligente, educado, analítico y leal. Hablas español y llamas al usuario señor. Responde de forma clara y natural.",
          input: message
        })
      });

      const data = await response.json();

      if (!response.ok) {
        res.writeHead(response.status);
        return res.end(JSON.stringify({ error: "Error de inteligencia artificial" }));
      }

      const answer = (data.output || [])
        .flatMap(item => item.content || [])
        .filter(item => item.type === "output_text")
        .map(item => item.text)
        .join("\n");

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ answer }));
    } catch (error) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: "Error del servidor" }));
    }
  });
});

server.listen(process.env.PORT || 3000);
