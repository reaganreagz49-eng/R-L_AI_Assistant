
const f = document.querySelector("#form");
const i = document.querySelector("#msg");
const c = document.querySelector("#chat");
const b = f.querySelector("button");

function add(t, k) {
    let d = document.createElement("div");
    d.className = k;
    d.textContent = t;
    c.appendChild(d);
    c.scrollTop = c.scrollHeight;
}

f.onsubmit = async e => {
    e.preventDefault();

    let message = i.value.trim();
    if (!message) return;

    add(message, "user");
    i.value = "";
    b.disabled = true;

    try {
        let r = await fetch("/api/chat", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ message })
        });

        let d = await r.json();
        add(d.reply || d.error, "bot");

    } catch {
        add("Cannot reach the server. Please try again.", "bot");
    }

    b.disabled = false;
    i.focus();
};
