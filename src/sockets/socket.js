import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";
import { AppDataSource } from "../config/data-source.js";
import { Conversation } from "../models/conversation.js";
import { Message } from "../models/message.js";
import { User } from "../models/user.js";

export const initializeSocket = (io) => {
  // Authenticate user before connecting
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      socket.userId = decoded.id;

      next();
    } catch (error) {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", async (socket) => {
    console.log("User connected:", socket.userId);

    const userRepository = AppDataSource.getMongoRepository(User);

    socket.join(socket.userId);

    const result = await userRepository.updateOne(
      { _id: new ObjectId(socket.userId) },
      {
        $set: {
          isOnline: true,
        },
      },
    );
    io.emit("userOnline", {
      userId: socket.userId,
    });

    console.log("Online update result:", result);

    console.log("User status updated to online");

    socket.on("joinConversation", async (conversationId) => {
      try {
        if (!ObjectId.isValid(conversationId)) {
          return socket.emit("errorMessage", "Invalid conversation ID");
        }
        const conversationRepository =
          AppDataSource.getMongoRepository(Conversation);

        const conversation = await conversationRepository.findOneBy({
          _id: new ObjectId(conversationId),
        });

        if (!conversation) {
          return socket.emit("errorMessage", "Conversation not found");
        }

        const isParticipant = conversation.participants.some(
          (participant) => participant.toString() === socket.userId,
        );

        if (!isParticipant) {
          return socket.emit(
            "errorMessage",
            "You are not a member of this conversation",
          );
        }

        socket.join(conversationId);

        console.log(`${socket.userId} joined conversation ${conversationId}`);
      } catch (error) {
        console.error("Event name error:", error);
        socket.emit("errorMessage", "Something went wrong");
      }
    });

    socket.on("sendMessage", async (data) => {
      try {
        const { conversationId, content } = data;

        if (!conversationId || !ObjectId.isValid(conversationId)) {
          return socket.emit("errorMessage", "Invalid conversation ID");
        }

        if (typeof content !== "string" || !content.trim()) {
          return socket.emit("errorMessage", "Message cannot be empty");
        }

        const conversationRepository =
          AppDataSource.getMongoRepository(Conversation);
        const messageRepository = AppDataSource.getMongoRepository(Message);

        const conversation = await conversationRepository.findOneBy({
          _id: new ObjectId(conversationId),
        });

        if (!conversation) {
          return socket.emit("errorMessage", "Conversation not found");
        }

        const isParticipant = conversation.participants.some(
          (participant) => participant.toString() === socket.userId,
        );

        if (!isParticipant) {
          return socket.emit(
            "errorMessage",
            "You are not a member of this conversation",
          );
        }

        // Create message
        const message = messageRepository.create({
          conversation: new ObjectId(conversationId),
          sender: new ObjectId(socket.userId),
          content: content.trim(),
          type: "text",
          readBy: [new ObjectId(socket.userId)],
          deliveredTo: [],
        });

        await messageRepository.save(message);

        // Get messages once
        const messages = await messageRepository.find({
          where: {
            conversation: new ObjectId(conversationId),
          },
        });

        // Calculate unread count for each participant
        for (const participant of conversation.participants) {
          if (participant.toString() !== socket.userId) {
            const unreadMessages = messages.filter((message) => {
              return (
                message.sender.toString() !== participant.toString() &&
                message.readBy.filter(
                  (userId) => userId.toString() === participant.toString(),
                ).length === 0
              );
            });

            io.to(participant.toString()).emit("unreadCountUpdated", {
              conversationId,
              unreadCount: unreadMessages.length,
            });
          }
        }

        // Update conversation's last message
        conversation.lastMessage = message._id;
        conversation.updatedAt = new Date();

        await conversationRepository.save(conversation);

        // Send message to everyone in the conversation
        io.to(conversationId).emit("newMessage", message);
      } catch (error) {
        console.error("Send message error:", error);
        socket.emit("errorMessage", "Failed to send message");
      }
    });
    socket.on("disconnect", async () => {
      const result = await userRepository.updateOne(
        { _id: new ObjectId(socket.userId) },
        {
          $set: {
            isOnline: false,
            lastSeen: new Date(),
          },
        },
      );

      io.emit("userOffline", {
        userId: socket.userId,
        lastSeen: new Date(),
      });

      console.log("Offline update result:", result);

      console.log("User disconnected:", socket.userId);
    });
    socket.on("typing", async (conversationId) => {
      try {
        if (!ObjectId.isValid(conversationId)) {
          return socket.emit("errorMessage", "Invalid conversation ID");
        }

        const conversationRepository =
          AppDataSource.getMongoRepository(Conversation);

        const conversation = await conversationRepository.findOneBy({
          _id: new ObjectId(conversationId),
        });

        if (!conversation) {
          return socket.emit("errorMessage", "Conversation not found");
        }

        const isParticipant = conversation.participants.some(
          (participant) => participant.toString() === socket.userId,
        );

        if (!isParticipant) {
          return socket.emit(
            "errorMessage",
            "You are not a member of this conversation",
          );
        }

        socket.to(conversationId).emit("userTyping", {
          userId: socket.userId,
          conversationId,
        });
      } catch (error) {
        console.error("Event name error:", error);
        socket.emit("errorMessage", "Something went wrong");
      }
    });

    socket.on("stopTyping", async (conversationId) => {
      try {
        if (!ObjectId.isValid(conversationId)) {
          return socket.emit("errorMessage", "Invalid conversation ID");
        }

        const conversationRepository =
          AppDataSource.getMongoRepository(Conversation);

        const conversation = await conversationRepository.findOneBy({
          _id: new ObjectId(conversationId),
        });

        if (!conversation) {
          return socket.emit("errorMessage", "Conversation not found");
        }

        const isParticipant = conversation.participants.some(
          (participant) => participant.toString() === socket.userId,
        );

        if (!isParticipant) {
          return socket.emit(
            "errorMessage",
            "You are not a member of this conversation",
          );
        }

        socket.to(conversationId).emit("userStoppedTyping", {
          userId: socket.userId,
          conversationId,
        });
      } catch (error) {
        console.error("Event name error:", error);
        socket.emit("errorMessage", "Something went wrong");
      }
    });

    socket.on("markAsRead", async (messageId) => {
      try {
        if (!ObjectId.isValid(messageId)) {
          return socket.emit("errorMessage", "Invalid message ID");
        }

        const messageRepository = AppDataSource.getMongoRepository(Message);

        const message = await messageRepository.findOneBy({
          _id: new ObjectId(messageId),
        });

        if (!message) {
          return socket.emit("errorMessage", "Message not found");
        }

        const conversationRepository =
          AppDataSource.getMongoRepository(Conversation);

        const conversation = await conversationRepository.findOneBy({
          _id: message.conversation,
        });

        if (!conversation) {
          return socket.emit("errorMessage", "Conversation not found");
        }

        // Check if user belongs to the conversation
        const isParticipant = conversation.participants.some(
          (participant) => participant.toString() === socket.userId,
        );

        if (!isParticipant) {
          return socket.emit(
            "errorMessage",
            "You are not a member of this conversation",
          );
        }

        // Add user to readBy if not already there
        const alreadyRead = message.readBy.some(
          (userId) => userId.toString() === socket.userId,
        );

        if (!alreadyRead) {
          message.readBy.push(new ObjectId(socket.userId));
          await messageRepository.save(message);
        }

        // Notify conversation participants
        io.to(message.conversation.toString()).emit("messageRead", {
          messageId,
          userId: socket.userId,
        });
      } catch (error) {
        console.error("Event name error:", error);
        socket.emit("errorMessage", "Something went wrong");
      }
    });
    socket.on("markAsDelivered", async (messageId) => {
      try {
        if (!ObjectId.isValid(messageId)) {
          return socket.emit("errorMessage", "Invalid message ID");
        }

        const messageRepository = AppDataSource.getMongoRepository(Message);

        const message = await messageRepository.findOneBy({
          _id: new ObjectId(messageId),
        });

        if (!message) {
          return socket.emit("errorMessage", "Message not found");
        }

        if (message.sender.toString() === socket.userId) {
          return socket.emit(
            "errorMessage",
            "You cannot mark your own message as delivered",
          );
        }
        const conversationRepository =
          AppDataSource.getMongoRepository(Conversation);

        const conversation = await conversationRepository.findOneBy({
          _id: message.conversation,
        });

        if (!conversation) {
          return socket.emit("errorMessage", "Conversation not found");
        }

        const isParticipant = conversation.participants.some(
          (participant) => participant.toString() === socket.userId,
        );

        if (!isParticipant) {
          return socket.emit(
            "errorMessage",
            "You are not a member of this conversation",
          );
        }

        // Add user to deliveredTo if not already there
        const alreadyDelivered = message.deliveredTo.some(
          (userId) => userId.toString() === socket.userId,
        );

        if (!alreadyDelivered) {
          message.deliveredTo.push(new ObjectId(socket.userId));
          await messageRepository.save(message);
        }

        // Notify conversation participants
        io.to(message.conversation.toString()).emit("messageDelivered", {
          messageId,
          userId: socket.userId,
        });
      } catch (error) {
        console.error("Event name error:", error);
        socket.emit("errorMessage", "Something went wrong");
      }
    });
  });
};
