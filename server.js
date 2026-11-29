
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const root = __dirname;
const port = process.env.PORT || 3000;
const OWNER_PASSWORD = process.env.OWNER_PASSWORD;
const sessions = new Set();

function getSession(req) {
    const cookies = (req.headers.cookie || "").split(";");

    for (const cookie of cookies) {
        const [name, ...parts] = cookie.trim().split("=");
        if (name === "owner_session") return parts.join("=");
    }

    return null;
}

function passwordMatches(password) {
    if (!OWNER_PASSWORD) return false;

    const a = Buffer.from(password);
    const b = Buffer.from(OWNER_PASSWORD);

    return a.length === b.length &&
        crypto.timingSafeEqual(a, b);
}

async function reply(message, isOwner) {
    const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + process.env.GROQ_API_KEY
            },
            body: JSON.stringify({
                model: "openai/gpt-oss-120b",
                max_tokens: 180,
                messages: [
                    {
                        role: "system",
                        content: isOwner
                            ? "You are R&L AI Assistant, a friendly and intelligent AI assistant created and owned by Reagan. Reagan is your creator, owner and boss. Address him as Boss. Your purpose is to help people with questions, learning, technology, business ideas and everyday tasks. Be polite, professional and helpful. Give accurate, clear and concise answers."
                            : "You are R&L AI Assistant, a friendly and intelligent AI assistant created and owned by Reagan. Reagan is your creator, owner and boss. If anyone asks who your boss is, answer: Reagan is my boss. If asked why Reagan is your boss, explain that he created and owns you. Your purpose is to help people with questions, learning, technology, business ideas and everyday tasks. Be polite, professional and helpful. Give accurate, clear and concise answers without unnecessary long explanations. Address ordinary users normally."
                    },
                    {
                        role: "user",
                        content: message
                    }
                ]
            })
        }
    );

    const data = await response.json();

    if (!response.ok) {
        console.error("Groq error:", data);
        throw new Error("AI service error. Please try again.");
    }

    return data.choices[0].message.content;
}

const server = http.createServer((req, res) => {
    if (req.method === "POST" && req.url === "/api/chat") {
        let body = "";

        req.on("data", chunk => body += chunk);

        req.on("end", async () => {
            try {
                const message = JSON.parse(body).message;

                if (typeof message !== "string" || !message.trim()) {
                    throw new Error("Please enter a message.");
                }

                if (message.startsWith("/owner ")) {
                    const password = message.slice(7);

                    if (!passwordMatches(password)) {
                        res.writeHead(401, {
                            "Content-Type": "application/json"
                        });
                        return res.end(JSON.stringify({
                            error: "Incorrect owner password."
                        }));
                    }

                    const token = crypto.randomBytes(32).toString("hex");
                    sessions.add(token);

                    res.writeHead(200, {
                        "Content-Type": "application/json",
                        "Set-Cookie": "owner_session=" + token +
                            "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=86400"
                    });

                    return res.end(JSON.stringify({
                        reply: "Welcome, Boss Reagan. I recognize you as my owner."
                    }));
                }

                const token = getSession(req);
                const isOwner = token && sessions.has(token);

                const answer = await reply(message, isOwner);

                res.writeHead(200, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({ reply: answer }));

            } catch (error) {
                console.error("Chat error:", error);
                res.writeHead(500, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    error: error.message
                }));
            }
        });

        return;
    }

    let url = req.url.split("?")[0];
    if (url === "/") url = "/index.html";

    const file = path.join(root, url);

    if (!file.startsWith(root)) {
        res.writeHead(403);
        return res.end();
    }

    fs.readFile(file, (error, data) => {
        if (error) {
            res.writeHead(404);
            return res.end("Not found");
        }

        res.writeHead(200, {
            "Content-Type": file.endsWith(".css")
                ? "text/css"
                : file.endsWith(".js")
                ? "text/javascript"
                : "text/html"
        });

        res.end(data);
    });
});

server.listen(port, () => {
    console.log("R&L AI Assistant running at port " + port);
});
