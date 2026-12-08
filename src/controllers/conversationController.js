import { ObjectId } from "mongodb";
import { catchAsync } from "../utils/catchAsync.js";
import { AppError } from "../utils/AppError.js";
import { Conversation } from "../models/conversation.js";
import { User } from "../models/user.js";
import { AppDataSource } from "../config/data-source.js";
import { Message } from "../models/message.js";

const userRepo = AppDataSource.getMongoRepository(User);
const conversationRepo = AppDataSource.getMongoRepository(Conversation);

// Create private conversation
export const createPrivateConversation = catchAsync(async (req, res) => {
  const { receiverId } = req.body;
  const currentUserId = new ObjectId(req.user.id);

  if (!ObjectId.isValid(receiverId)) throw new AppError("Invalid user ID", 400);

  if (receiverId === req.user.id)
    throw new Error("You cannot create a conversation with yourself", 400);

  // Check if receiver exists
  if (!receiverId) throw new AppError("User not found", 404);

  // Check if conversation already exists
  const existingConversation = await conversationRepo.findOne({
    where: {
      type: "private",
      participants: {
        $all: [currentUserId, new ObjectId(receiverId)],
      },
    },
  });

  if (existingConversation) {
    return res.status(200).json({
      success: true,
      message: "Conversation already exists",
      conversation: existingConversation,
    });
  }

  // Create conversation
  const conversation = conversationRepo.create({
    type: "private",
    participants: [currentUserId, new ObjectId(receiverId)],
  });

  await conversationRepo.save(conversation);

  const io = req.app.get("io");

  io.to(req.user.id).emit("newConversation", conversation);
  io.to(receiverId).emit("newConversation", conversation);

  res.status(201).json({
    success: true,
    message: "Private conversation created successfully",
    conversation,
  });
});

// Get my conversations
export const getMyConversations = catchAsync(async (req, res) => {
  const userId = new ObjectId(req.user.id);

  const conversations = await conversationRepo.find({
    where: {
      participants: userId,
    },
    order: {
      updatedAt: "DESC",
    },
  });

  res.status(200).json({
    success: true,
    result: conversations.length,
    conversations,
  });
});

// Get conversation by ID
export const getConversationId = catchAsync(async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) throw new AppError("Invalid conversation ID", 400);

  const conversation = await conversationRepo.findOneBy({
    _id: new ObjectId(id),
  });
  if (!conversation) throw new AppError("Conversation not found", 404);

  // Check if user is a participant
  const isParticipant = conversation.participants.some(
    (participant) => participant.toString() === req.user.id,
  );
  if (!isParticipant)
    throw new AppError("You are not allowed to access this conversation", 403);

  res.status(200).json({
    success: true,
    conversation,
  });
});

// Create group conversation
export const createGroupConversation = catchAsync(async (req, res) => {
  const { groupName, participants } = req.body;

  const currentUserId = new ObjectId(req.user.id);

  // Add the creator to the participants
  const allParticipants = [
    currentUserId,
    ...participants.map((id) => new ObjectId(id)),
  ];

  // Check if all users exist
  const users = await userRepo.find();

  const allUsersExist = allParticipants.every((id) =>
    users.some((user) => user._id.toString() === id.toString()),
  );
  if (!allUsersExist) {
    throw new AppError("One or more users do not exist", 404);
  }

  // Create group
  const conversation = conversationRepo.create({
    type: "group",
    groupName,
    groupAdmin: currentUserId,
    participants: allParticipants,
  });

  await conversationRepo.save(conversation);

  res.status(201).json({
    success: true,
    message: "Group conversation created successfully",
    conversation,
  });
});

// Add members to group
export const addMembers = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { members } = req.body;
  const addedMembers = [];

  if (!ObjectId.isValid(id)) throw new AppError("Invalid conversation ID", 400);

  const conversation = await conversationRepo.findOneBy({
    _id: new ObjectId(id),
  });

  if (!conversation) throw new AppError("Conversation not found", 404);

  // Check if it's a group
  if (conversation.type !== "group")
    throw new AppError("This is not a group conversation", 400);

  // Check if current user is the group admin
  if (conversation.groupAdmin.toString() !== req.user.id)
    throw new AppError("Only the group admin can add members", 403);

  // Check if all users exist
  for (const memberId of members) {
    if (!ObjectId.isValid(memberId)) {
      throw new AppError("Invalid user ID", 400);
    }

    const user = await userRepo.findOneBy({
      _id: new ObjectId(memberId),
    });

    if (!user) {
      throw new AppError("One or more users do not exist", 404);
    }

    // Check if user is already a member
    const alreadyMember = conversation.participants.some(
      (participant) => participant.toString() === memberId,
    );

    if (!alreadyMember) {
      conversation.participants.push(new ObjectId(memberId));
      addedMembers.push(memberId);
    }
  }

  await conversationRepo.save(conversation);

  const io = req.app.get("io");

  io.to(id).emit("membersAdded", {
    conversationId: id,
    addedMembers,
  });

  res.status(200).json({
    success: true,
    message: "Members added successfully",
    conversation,
  });
});

// Remove a member from group
export const removeMember = catchAsync(async (req, res) => {
  const { id, userId } = req.params;
  if (!ObjectId.isValid(id)) throw new AppError("Invalid ID", 400);

  if (!ObjectId.isValid(userId)) {
    throw new AppError("Invalid user ID", 400);
  }

  const conversation = await conversationRepo.findOneBy({
    _id: new ObjectId(id),
  });

  if (!conversation) throw new AppError("Conversation not found", 404);

  if (conversation.type !== "group")
    throw new AppError("This is not a group conversation", 400);

  // Check if current user is the group admin
  if (conversation.groupAdmin.toString() !== req.user.id)
    throw new AppError("Only the group admin can remove members", 403);

  // Check if user is a member
  const isMember = conversation.participants.some(
    (participant) => participant.toString() === userId,
  );

  if (!isMember) throw new AppError("User is not a member of this group", 404);

  //Remove member
  conversation.participants = conversation.participants.filter(
    (participant) => participant.toString() !== userId,
  );

  await conversationRepo.save(conversation);

  const io = req.app.get("io");

  io.to(id).emit("memberRemoved", {
    conversationId: id,
    removedMember: userId,
  });

  res.status(200).json({
    success: true,
    message: "Member removed successfully",
    conversation,
  });
});

// Leave a group
export const leaveGroup = catchAsync(async (req, res) => {
  const { id } = req.params;

  if (!ObjectId.isValid(id)) {
    throw new AppError("Invalid conversation ID", 400);
  }

  const conversation = await conversationRepo.findOneBy({
    _id: new ObjectId(id),
  });

  if (!conversation) {
    throw new AppError("Conversation not found", 404);
  }

  if (conversation.type !== "group") {
    throw new AppError("This is not a group conversation", 400);
  }

  // Check if user is a member
  const isMember = conversation.participants.some(
    (participant) => participant.toString() === req.user.id,
  );

  if (!isMember) {
    throw new AppError("You are not a member of this group", 403);
  }

  // Check if current user is the admin
  const isAdmin = conversation.groupAdmin.toString() === req.user.id;

  // Remove current user
  conversation.participants = conversation.participants.filter(
    (participant) => participant.toString() !== req.user.id,
  );

  // If no participants remain, delete the group and its messages
  if (conversation.participants.length === 0) {
    const messageRepo = AppDataSource.getMongoRepository(Message);

    await messageRepo.deleteMany({
      conversation: new ObjectId(id),
    });

    await conversationRepo.delete(conversation);

    return res.status(200).json({
      success: true,
      message: "Group deleted successfully",
    });
  }

  // If admin leaves, assign a new admin
  if (isAdmin) {
    conversation.groupAdmin = conversation.participants[0];
  }

  await conversationRepo.save(conversation);

  const io = req.app.get("io");

  io.to(id).emit("memberLeft", {
    conversationId: id,
    userId: req.user.id,
  });

  res.status(200).json({
    success: true,
    message: "You left the group successfully",
  });
});

// Update group
export const updateGroup = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { groupName } = req.body;

  if (!ObjectId.isValid(id)) throw new AppError("Invalid conversation ID", 400);

  const conversation = await conversationRepo.findOneBy({
    _id: new ObjectId(id),
  });

  if (!conversation) throw new AppError("Conversation not found", 404);

  if (conversation.type !== "group")
    throw new AppError("This is not a group conversation", 400);

  // Only the group admin can update the name
  if (conversation.groupAdmin.toString() !== req.user.id)
    throw new AppError("Only the group admin can update the group", 403);

  conversation.groupName = groupName.trim();

  await conversationRepo.save(conversation);

  const io = req.app.get("io");

  io.to(id).emit("groupUpdated", {
    conversationId: id,
    groupName: conversation.groupName,
  });

  res.status(200).json({
    success: true,
    message: "Group name updated successfully",
    conversation,
  });
});
