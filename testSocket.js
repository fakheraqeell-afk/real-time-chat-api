import { io } from "socket.io-client";

const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMGVmOWY4MTgxMjIwNzQ4YzMxZTQ0NyIsImlhdCI6MTc5NjE0MzYzMSwiZXhwIjoxNzk2NzQ4NDMxfQ.29Ej5Fm_MCICg8lcUGOsL9w49bJWLecPfhT1Ysit-xA";

const payload = JSON.parse(
    Buffer.from(token.split(".")[1], "base64").toString()
);

console.log("First user's ID:", payload.id);

const socket = io("http://localhost:3000", {
    auth: {
        token: token
    }
});

socket.on("connect", () => {
    console.log("Connected:", socket.id);

    socket.emit("joinConversation", "6b0f035d47c905dd8dca58c7");

    setTimeout(() => {
        console.log("Sending message...");

        socket.emit("sendMessage", {
            conversationId: "6b0f035d47c905dd8dca58c7",
            content: "2nd friday message!"
        });
    }, 2000);
});

socket.on("messageRead", (data) => {
    console.log("Message read:", data);
});

socket.on("newMessage", (message) => {
    console.log("New message received:", message);
});

socket.on("errorMessage", (message) => {
    console.log("Error:", message);
});

socket.on("connect_error", (error) => {
    console.log("Connection error:", error.message);
});
socket.on("userTyping", (data) => {
    console.log("User is typing:", data);
});

socket.on("userStoppedTyping", (data) => {
    console.log("User stopped typing:", data);
});
socket.on("newConversation", (conversation) => {
    console.log("New conversation:", conversation);
});
socket.on("userOnline", (data) => {
    console.log("User online:", data);
});

socket.on("userOffline", (data) => {
    console.log("User offline:", data);
});