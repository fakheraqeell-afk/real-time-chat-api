import { ObjectId } from "mongodb";
import { AppDataSource } from "../config/data-source.js";
import { Message } from "../models/message.js";
import { Conversation } from "../models/conversation.js";
import { AppError } from "../utils/AppError.js";
import { catchAsync } from "../utils/catchAsync.js";

const messageRepository = AppDataSource.getMongoRepository(Message);
const conversationRepository = AppDataSource.getMongoRepository(Conversation);

// get message history
export const getMessages = catchAsync(async (req, res) => {
  const { conversationId } = req.params;

  if (!ObjectId.isValid(conversationId)) {
    throw new AppError("Invalid conversation ID", 400);
  }
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 20);

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    throw new AppError("Invalid pagination values", 400);
  }

  const skip = (page - 1) * limit;

  // Find conversation
  const conversation = await conversationRepository.findOneBy({
    _id: new ObjectId(conversationId),
  });

  if (!conversation) {
    throw new AppError("Conversation not found", 404);
  }

  // Check if current user is a participant
  const isParticipant = conversation.participants.some(
    (participant) => participant.toString() === req.user.id,
  );

  if (!isParticipant) {
    throw new AppError("You are not a member of this conversation", 403);
  }

  const totalMessages = await messageRepository.countBy({
    conversation: new ObjectId(conversationId),
  });

  // Get messages
  const messages = await messageRepository.find({
    where: {
      conversation: new ObjectId(conversationId),
    },
    order: {
      createdAt: "DESC",
    },
    skip,
    take: limit,
  });

  res.status(200).json({
    success: true,
    page,
    limit,
    results: messages.length,
    messages,
    totalMessages,
    totalPages: Math.ceil(totalMessages / limit),
  });
});

// Delete a message
export const deleteMessage = catchAsync(async (req, res) => {
  const { id } = req.params;

  if (!ObjectId.isValid(id)) {
    throw new AppError("Invalid message ID", 400);
  }

  const message = await messageRepository.findOneBy({
    _id: new ObjectId(id),
  });

  if (!message) {
    throw new AppError("Message not found", 404);
  }

  // Only the sender can delete their message
  if (message.sender.toString() !== req.user.id) {
    throw new AppError("You can only delete your own messages", 403);
  }

  await messageRepository.delete(message);

  // Update conversation's last message if necessary
  const conversation = await conversationRepository.findOneBy({
    _id: message.conversation,
  });

  if (conversation.lastMessage?.toString() === id) {
    const previousMessages = await messageRepository.find({
      where: {
        conversation: message.conversation,
      },
      order: {
        createdAt: "DESC",
      },
      take: 1,
    });

    conversation.lastMessage =
      previousMessages.length > 0 ? previousMessages[0]._id : null;

    await conversationRepository.save(conversation);
  }

  // Notify conversation participants
  const io = req.app.get("io");

  io.to(message.conversation.toString()).emit("messageDeleted", {
    messageId: id,
    conversationId: message.conversation.toString(),
  });

  res.status(200).json({
    success: true,
    message: "Message deleted successfully",
  });
});

//Edit message
export const editMessage = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { content } = req.body;

  if (!ObjectId.isValid(id)) throw new AppError("Invalid message ID", 400);

  if (!content || !content.trim())
    throw new AppError("Message cannot be empty", 400);

  const message = await messageRepository.findOneBy({
    _id: new ObjectId(id),
  });

  if (!message) throw new AppError("Message not found", 404);

  // Only the sender can edit their message
  if (message.sender.toString() !== req.user.id)
    throw new AppError("You can only edit your own messages", 403);

  message.content = content.trim();

  await messageRepository.save(message);

  // Notify conversation participants
  const io = req.app.get("io");

  io.to(message.conversation.toString()).emit("messageUpdated", message);

  res.status(200).json({
    success: true,
    message: "Message updated successfully",
    updatedMessage: message,
  });
});

export const getUnreadMessages = catchAsync(async (req, res) => {
  const userId = new ObjectId(req.user.id);

  // Get conversations belonging to this user
  const conversations = await conversationRepository.find({
    where: {
      participants: userId,
    },
  });

  const unreadCounts = [];

  for (const conversation of conversations) {
    const messages = await messageRepository.find({
      where: {
        conversation: conversation._id,
        sender: { $ne: userId },
        readBy: { $nin: [userId] },
      },
    });

    unreadCounts.push({
      conversationId: conversation._id,
      unreadCount: messages.length,
    });
  }

  res.status(200).json({
    success: true,
    unreadCounts,
  });
});
