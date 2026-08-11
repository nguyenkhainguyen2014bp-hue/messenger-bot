const express = require("express");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 10000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;

// Xác thực Webhook
app.get("/webhook", (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
        console.log("Webhook verified!");
        return res.status(200).send(challenge);
    }

    return res.sendStatus(403);
});

// Nhận tin nhắn từ Messenger
app.post("/webhook", async (req, res) => {
    if (req.body.object !== "page") {
        return res.sendStatus(404);
    }

    for (const entry of req.body.entry || []) {
        for (const event of entry.messaging || []) {

            if (!event.message || !event.sender) continue;

            const senderId = event.sender.id;
            const text = (event.message.text || "").trim();

            await handleCommand(senderId, text);
        }
    }

    res.sendStatus(200);
});

// Xử lý lệnh
async function handleCommand(senderId, text) {

    const command = text.toLowerCase();

    let reply;

    switch (command) {

        case "!help":
        case "!menu":
            reply = `🤖 MENU BOT

!help - Danh sách lệnh
!ping - Kiểm tra bot
!hello - Chào
!info - Thông tin bot
!time - Xem thời gian`;
            break;

        case "!ping":
            reply = "🏓 Pong! Bot đang hoạt động.";
            break;

        case "!hello":
            reply = "👋 Xin chào! Mình là Messenger Bot.";
            break;

        case "!info":
            reply = "🤖 Messenger Bot\n⚡ Node.js\n📱 Messenger";
            break;

        case "!time":
            reply = `🕐 ${new Date().toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh"
            })}`;
            break;

        default:
            reply = "❓ Không hiểu lệnh.\nGửi !help để xem danh sách lệnh.";
    }

    await sendMessage(senderId, reply);
}

// Gửi tin nhắn về Messenger
async function sendMessage(senderId, text) {

    const url =
        `https://graph.facebook.com/v23.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`;

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                recipient: {
                    id: senderId
                },
                message: {
                    text: text
                }
            })
        });

        console.log(await response.json());

    } catch (error) {
        console.error("Send message error:", error);
    }
}

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Bot running on port ${PORT}`);
}
