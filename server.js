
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

function needsSearch(message) {
    const q = message.toLowerCase();

    if (/\b(what time is it|what's the time|current time|time now|what is the date|today's date|what day is it)\b/i.test(q)) {
        return false;
    }

    return /\b(latest|current|today|recent|news|weather|forecast|price|cost|release date|updated|review|who won|live score)\b/i.test(q);
}

async function searchWeb(query) {
    if (!process.env.TAVILY_API_KEY) return "";

    const response = await fetch(
        "https://api.tavily.com/search",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            signal: AbortSignal.timeout(8000),
            body: JSON.stringify({
                api_key: process.env.TAVILY_API_KEY,
                query,
                search_depth: "basic",
                max_results: 5,
                include_answer: true
            })
        }
    );

    if (!response.ok) {
        console.error("Tavily search error:", response.status);
        return "";
    }

    const data = await response.json();

    const results = (data.results || []).map(item =>
        "Title: " + item.title +
        "\nSource: " + item.url +
        "\nInformation: " + item.content
    ).join("\n\n");

    return (data.answer ? "Search summary: " + data.answer + "\n\n" : "") + results;
}

async function reply(message, isOwner) {
    let searchContext = "";

    if (needsSearch(message)) {
        try {
            searchContext = await searchWeb(message);
        } catch (error) {
            console.error("Search failed or timed out:", error.message);
        }
    }

    const ugandaTime = new Intl.DateTimeFormat("en-UG", {
        dateStyle: "full",
        timeStyle: "short",
        timeZone: "Africa/Kampala"
    }).format(new Date());

    const systemPrompt = isOwner
        ? "You are R&L AI Assistant, a friendly and intelligent AI assistant created and owned by Reagan. Reagan is your creator, owner and boss. Address him as Boss. Your purpose is to help people with questions, learning, technology, business ideas and everyday tasks. Be polite, professional and helpful. Give accurate, clear and concise answers. Keep simple answers short and direct, usually one or two sentences. Do not give long explanations unless the question needs them or the user asks for details. Understand short questions, abbreviations, product names, phone models and common expressions. Make sensible guesses using context, and ask for clarification only when genuinely necessary. Use supplied internet search results when available. Never invent facts or pretend you searched when you did not."
        : "You are R&L AI Assistant, a friendly and intelligent AI assistant created and owned by Reagan. Reagan is your creator, owner and boss. If anyone asks who your boss is, answer: Reagan is my boss. If asked why Reagan is your boss, explain that he created and owns you. Your purpose is to help people with questions, learning, technology, business ideas and everyday tasks. Be polite, professional and helpful. Give accurate, clear and concise answers. Keep simple answers short and direct, usually one or two sentences. Do not give long explanations unless the question needs them or the user asks for details. Understand short questions, abbreviations, product names, phone models and common expressions. Make sensible guesses using context, and ask for clarification only when genuinely necessary. Use supplied internet search results when available. Never invent facts or pretend you searched when you did not. Address ordinary users normally.";

    const messages = [
        {
            role: "system",
            content: systemPrompt
        },
        {
            role: "system",
            content: "The current date and time in Uganda is " + ugandaTime + ". Uganda uses East Africa Time (UTC+3). Use this information to answer questions about the current time and date directly. Do not search the internet for the current time."
        }
    ];

    if (searchContext) {
        messages.push({
            role: "system",
            content: "Internet search results for the user's question are below. Use them when relevant. If sources disagree or information is missing, explain that honestly.\n\n" + searchContext
        });
    }

    messages.push({
        role: "user",
        content: message
    });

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
                max_tokens: 350,
                messages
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
