
const f = document.querySelector("#form");
const i = document.querySelector("#msg");
const c = document.querySelector("#chat");
const b = f.querySelector("button");

const HISTORY_KEY = "rl_chat_history";

function saveHistory(t, k) {
    try {
        const history = JSON.parse(
            localStorage.getItem(HISTORY_KEY) || "[]"
        );

        history.push({ text: t, type: k });

        // Keep the latest 200 messages
        localStorage.setItem(
            HISTORY_KEY,
            JSON.stringify(history.slice(-200))
        );
    } catch (error) {
        console.error("Could not save chat history:", error);
    }
}

function add(t, k, save = true) {
    let d = document.createElement("div");
    d.className = k;

    const message = document.createElement("span");
    message.textContent = t;
    d.appendChild(message);

    if (k === "bot") {
        const speakButton = document.createElement("button");
        speakButton.type = "button";
        speakButton.textContent = "🔊";
        speakButton.title = "Read answer aloud";

        Object.assign(speakButton.style, {
            marginLeft: "8px",
            cursor: "pointer",
            border: "none",
            background: "transparent",
            padding: "4px"
        });

        speakButton.onclick = () => {
            if (!("speechSynthesis" in window)) {
                alert("Read aloud is not supported by this browser.");
                return;
            }

            speechSynthesis.cancel();
            const speech = new SpeechSynthesisUtterance(t);
            speechSynthesis.speak(speech);
        };

        d.appendChild(speakButton);
    }

    c.appendChild(d);
    c.scrollTop = c.scrollHeight;

    if (save) {
        saveHistory(t, k);
    }
}

// Restore previous conversations
try {
    const history = JSON.parse(
        localStorage.getItem(HISTORY_KEY) || "[]"
    );

    history.forEach(item => {
        if (
            item &&
            typeof item.text === "string" &&
            (item.type === "user" || item.type === "bot")
        ) {
            add(item.text, item.type, false);
        }
    });
} catch (error) {
    console.error("Could not load chat history:", error);
}

// Large emoji collection
const emojiCategories = {
    "Smileys": "😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🫢 🫣 🤫 🤔 🫡 🤐 🤨 😐 😑 😶 🫥 😏 😒 🙄 😬 🤥 😔 😪 🤤 😴 🥱 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 🤯 🤠 🥳 🥸 😎 🤓 🧐 😕 🫤 😟 🙁 ☹️ 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠️ 💩 🤡 👻 👽 👾 🤖 🎃",
    "Hands": "👋 🤚 🖐️ ✋ 🖖 🫱 🫲 🫳 🫴 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪",
    "Hearts": "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ♥️",
    "People": "👶 🧒 👦 👧 🧑 👨 👩 🧔 🧓 👴 👵 🙍 🙎 🙅 🙆 💁 🙋 🧏 🙇 🤦 🤷 👮 🕵️ 💂 🥷 👷 🤴 👸 👳 👲 🧕 👰 🤵 🫃 🫄 🤰 🤱 👼 🎅 🤶 🦸 🦹 🧙 🧚 🧛 🧜 🧝 🧞 🧟",
    "Animals": "🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐻‍❄️ 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐒 🦍 🦧 🐔 🐧 🐦 🐤 🐣 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🪱 🦋 🐌 🐞 🐜 🪰 🪲 🦟 🦗 🕷️ 🦂 🐢 🐍 🦎 🐙 🦑 🦀 🦞 🐠 🐟 🐬 🐳 🦈 🐊 🐅 🐆 🦓 🦍 🐘 🦛 🦏 🐪 🦒 🦘 🦬 🐃 🐂 🐄 🐎 🐖 🐏 🐑 🦙 🐐 🦌 🐕 🐈 🐓 🦃 🦚 🦜 🦢 🦩 🕊️ 🐇 🦝 🦨 🦡 🦦 🦥 🦔",
    "Food": "🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑 🥦 🥬 🥒 🌶️ 🫑 🌽 🥕 🫒 🧄 🧅 🥔 🍠 🥐 🥯 🍞 🥖 🥨 🧀 🥚 🍳 🧈 🥞 🧇 🥓 🥩 🍗 🍖 🌭 🍔 🍟 🍕 🫓 🥪 🥙 🧆 🌮 🌯 🫔 🥗 🥘 🫕 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🍤 🍙 🍚 🍘 🍥 🥠 🥮 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🥜 🌰 🍯",
    "Travel": "🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🏍️ 🛵 🚲 🛴 🚏 🚉 🚆 🚄 🚅 🚈 🚂 ✈️ 🛫 🛬 🚀 🛸 🚁 ⛵ 🚤 🛥️ 🛳️ 🚢 ⚓ 🏖️ 🏝️ 🏕️ 🏜️ 🏔️ ⛰️ 🌋 🗻 🏠 🏡 🏢 🏬 🏦 🏥 🏫 🏰 🗼 🗽 🌉 🌃 🌆 🌇 🌄 🌅",
    "Activities": "⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🎱 🏓 🏸 🏒 🏑 🥍 🏏 🪃 🥊 🥋 🛹 🛼 ⛸️ 🎿 🏂 🏋️ 🤼 🤸 ⛹️ 🤺 🏇 🧘 🏄 🏊 🚴 🚵 🏆 🥇 🥈 🥉 🏅 🎖️ 🏵️ 🎗️ 🎫 🎟️ 🎪 🤹 🎭 🩰 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🎻 🎮 🕹️ 🎲 ♟️ 🎯 🎳 🎰",
    "Objects": "⌚ 📱 📲 💻 ⌨️ 🖥️ 🖨️ 🖱️ 🖲️ 💽 💾 💿 📀 📷 📸 📹 🎥 📞 ☎️ 📺 📻 🎙️ 🎚️ 🎛️ 🧭 ⏱️ ⏰ ⌛ 📡 🔋 🪫 🔌 💡 🔦 🕯️ 🪔 🧯 🛢️ 💸 💵 💴 💶 💷 💰 🪙 💳 💎 ⚖️ 🔧 🔨 ⚒️ 🛠️ ⛏️ 🪓 🪚 🔩 ⚙️ 🧰 🧲 🪜 🧪 🧫 🧬 🔬 🔭 📚 📖 📝 ✏️ 🖊️ 🖋️ ✂️ 📌 📍 🔒 🔓 🔑 🗝️ 🛡️ 🧸 🪞 🛏️ 🛋️ 🚪 🪑 🚽 🚿 🛁 🧴 🧹 🧺 🧻 🧼 🪥",
    "Nature": "🌍 🌎 🌏 🌐 🌑 🌒 🌓 🌔 🌕 🌖 🌗 🌘 🌙 🌚 🌛 🌜 🌝 🌞 ☀️ 🌤️ ⛅ 🌥️ ☁️ 🌦️ 🌧️ ⛈️ 🌩️ 🌨️ ❄️ ☃️ ⛄ 🌬️ 💨 🌪️ 🌫️ 🌈 ☔ ⚡ 🔥 💧 🌊 🌸 💐 🌷 🌹 🥀 🌺 🌻 🌼 🌵 🌲 🌳 🌴 🌱 🌿 ☘️ 🍀 🍁 🍂 🍃",
    "Symbols": "❤️ 💯 💢 💥 💫 💦 💨 🕳️ 💬 👁️‍🗨️ 🗨️ 🗯️ 💭 💤 ✨ ⭐ 🌟 🌠 🔥 🎉 🎊 🎈 🎁 🏆 🥇 🥈 🥉 ✔️ ☑️ ✅ ❌ ❎ ➕ ➖ ➗ ✖️ ♾️ 💲 💱 ™️ ©️ ®️ ⚠️ 🚫 ⛔ 🔞 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟤 🔶 🔷 🔸 🔹 🔺 🔻"
};

f.style.position = "relative";

const emojiButton = document.createElement("button");
emojiButton.type = "button";
emojiButton.textContent = "😀";
emojiButton.title = "Choose emoji";

Object.assign(emojiButton.style, {
    fontSize: "22px",
    cursor: "pointer",
    border: "none",
    background: "transparent",
    padding: "8px"
});

const picker = document.createElement("div");

Object.assign(picker.style, {
    display: "none",
    position: "absolute",
    bottom: "100%",
    left: "0",
    background: "#ffffff",
    border: "1px solid #cccccc",
    borderRadius: "10px",
    padding: "10px",
    width: "280px",
    maxHeight: "260px",
    overflowY: "auto",
    zIndex: "9999",
    boxShadow: "0 4px 15px rgba(0,0,0,0.2)"
});

for (const [category, emojiText] of Object.entries(emojiCategories)) {
    const heading = document.createElement("div");
    heading.textContent = category;

    Object.assign(heading.style, {
        fontWeight: "bold",
        margin: "8px 0",
        color: "#333"
    });

    picker.appendChild(heading);

    const grid = document.createElement("div");

    Object.assign(grid.style, {
        display: "grid",
        gridTemplateColumns: "repeat(7, 1fr)",
        gap: "3px"
    });

    emojiText.split(" ").forEach(emoji => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = emoji;

        Object.assign(button.style, {
            fontSize: "22px",
            border: "none",
            background: "transparent",
            cursor: "pointer",
            padding: "4px"
        });

        button.onclick = () => {
            const start = i.selectionStart ?? i.value.length;
            const end = i.selectionEnd ?? i.value.length;

            i.value = i.value.slice(0, start) + emoji + i.value.slice(end);
            i.focus();
            i.setSelectionRange(start + emoji.length, start + emoji.length);
        };

        grid.appendChild(button);
    });

    picker.appendChild(grid);
}

emojiButton.onclick = () => {
    picker.style.display =
        picker.style.display === "block" ? "none" : "block";
};

// Voice input
const voiceButton = document.createElement("button");
voiceButton.type = "button";
voiceButton.textContent = "🎤";
voiceButton.title = "Speak your message";

Object.assign(voiceButton.style, {
    fontSize: "22px",
    cursor: "pointer",
    border: "none",
    background: "transparent",
    padding: "8px"
});

f.insertBefore(voiceButton, i);

const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;

    voiceButton.onclick = () => {
        recognition.start();
        voiceButton.textContent = "🔴";
    };

    recognition.onresult = event => {
        const spokenText = event.results[0][0].transcript;
        i.value += (i.value ? " " : "") + spokenText;
        voiceButton.textContent = "🎤";
    };

    recognition.onerror = () => {
        voiceButton.textContent = "🎤";
        alert("Voice input failed. Please try again.");
    };

    recognition.onend = () => {
        voiceButton.textContent = "🎤";
    };
} else {
    voiceButton.onclick = () => {
        alert("Voice input is not supported by this browser.");
    };
}

f.insertBefore(emojiButton, i);
f.appendChild(picker);

f.onsubmit = async e => {
    e.preventDefault();

    let message = i.value.trim();
    if (!message) return;

    add(message, "user");
    i.value = "";
    picker.style.display = "none";
    b.disabled = true;

    try {
        let r = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message })
        });

        let d = await r.json();
        add(d.reply || d.error, "bot");
    } catch {
        add("Cannot reach the local server. Check that it is running.", "bot");
    }

    b.disabled = false;
    i.focus();
};
