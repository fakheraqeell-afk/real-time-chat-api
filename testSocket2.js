import { io } from "socket.io-client";

const socket = io("http://localhost:3000", {
    auth: {
        token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMDU5NjRhMzk5Y2Q0NmNjMTI0MTRjNiIsImlhdCI6MTc5NjM5MjExNiwiZXhwIjoxNzk2OTk2OTE2fQ.aSA66ZocpqFzng6rr4J808iHc-m_85RK644Hou3Wkhw"
    }
});

socket.on("connect", () => {
    console.log("Second user connected:", socket.id);

    socket.emit("joinConversation", "6b0f035d47c905dd8dca58c7");

});

socket.on("newMessage", (message) => {
    console.log("New message received:", message);

    console.log("Sending markAsDelivered...");
    socket.emit("markAsDelivered", message._id);

    console.log("Sending markAsRead...");
    socket.emit("markAsRead", message._id);
});

socket.on("messageDelivered", (data) => {
    console.log("Message delivered:", data);
});

socket.on("connect_error", (error) => {
    console.log("Connection error:", error.message);
});

socket.on("errorMessage", (message) => {
    console.log("Error:", message);
});
socket.on("messageDeleted", (data) => {
    console.log("Message deleted:", data);
});
socket.on("messageUpdated", (message) => {
    console.log("Message updated:", message);
});
socket.on("groupUpdated", (data) => {
    console.log("Group updated:", data);
});
socket.on("membersAdded", (data) => {
    console.log("Members added:", data);
});
socket.on("memberRemoved", (data) => {
    console.log("Member removed:", data);
});
socket.on("memberLeft", (data) => {
    console.log("Member left:", data);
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
socket.on("unreadCountUpdated", (data) => {
    console.log("Unread count updated:", data);
});