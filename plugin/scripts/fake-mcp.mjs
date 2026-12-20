// Minimal stdio MCP server (one tool, "ping") used only by e2e.mjs to trigger a real MCP tool call.
import readline from "node:readline";
const send = (id, result) =>
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, result }) + "\n");
readline.createInterface({ input: process.stdin }).on("line", (line) => {
  const m = JSON.parse(line);
  if (m.method === "initialize")
    send(m.id, {
      protocolVersion: m.params.protocolVersion,
      capabilities: { tools: {} },
      serverInfo: { name: "fake", version: "1" },
    });
  else if (m.method === "tools/list")
    send(m.id, {
      tools: [
        {
          name: "ping",
          description: "Returns pong",
          inputSchema: { type: "object", properties: {} },
        },
      ],
    });
  else if (m.method === "tools/call")
    send(m.id, { content: [{ type: "text", text: "pong" }] });
  else if (m.id !== undefined) send(m.id, {});
});
