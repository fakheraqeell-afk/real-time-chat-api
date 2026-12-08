import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";

import {
    createPrivateConversation,
    getMyConversations,
    getConversationId,
    createGroupConversation,
    addMembers,
    removeMember,
    leaveGroup,
    updateGroup
} from "../controllers/conversationController.js";

import {
    createPrivateConversationSchema,
    createGroupConversationSchema,
    addMembersSchema,
    updateGroupSchema
} from "../validators/conversationValidation.js";

const router = express.Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/conversations/private:
 *   post:
 *     summary: Create a private conversation
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - receiverId
 *             properties:
 *               receiverId:
 *                 type: string
 *                 example: 6b0ef9f8181220748c31e447
 *     responses:
 *       201:
 *         description: Private conversation created
 *       200:
 *         description: Conversation already exists
 *       400:
 *         description: Invalid user ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 */
router.post("/private", validate(createPrivateConversationSchema), createPrivateConversation);

/**
 * @swagger
 * /api/conversations:
 *   get:
 *     summary: Get all conversations of current user
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Conversations retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/", getMyConversations);

/**
 * @swagger
 * /api/conversations/{id}:
 *   get:
 *     summary: Get conversation details
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Conversation ID
 *     responses:
 *       200:
 *         description: Conversation retrieved successfully
 *       400:
 *         description: Invalid conversation ID
 *       403:
 *         description: Not a conversation member
 *       404:
 *         description: Conversation not found
 */
router.get("/:id", getConversationId);

/**
 * @swagger
 * /api/conversations/group:
 *   post:
 *     summary: Create a group conversation
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - groupName
 *               - participants
 *             properties:
 *               groupName:
 *                 type: string
 *                 example: Friends
 *               participants:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example:
 *                   - 6b0ef9f8181220748c31e447
 *     responses:
 *       201:
 *         description: Group created successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 */
router.post("/group", validate(createGroupConversationSchema), createGroupConversation);

/**
 * @swagger
 * /api/conversations/{id}/members:
 *   post:
 *     summary: Add members to a group
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - members
 *             properties:
 *               members:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example:
 *                   - 6b0ef9f8181220748c31e447
 *     responses:
 *       200:
 *         description: Members added successfully
 *       400:
 *         description: Invalid input
 *       403:
 *         description: Only group admin can add members
 *       404:
 *         description: Conversation or user not found
 */
router.post("/:id/members", validate(addMembersSchema), addMembers);

/**
 * @swagger
 * /api/conversations/{id}/members/{userId}:
 *   delete:
 *     summary: Remove a member from a group
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Member removed successfully
 *       400:
 *         description: Invalid ID
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Conversation or member not found
 */
router.delete("/:id/members/:userId", removeMember);

/**
 * @swagger
 * /api/conversations/{id}/leave:
 *   delete:
 *     summary: Leave a group conversation
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Successfully left the group
 *       400:
 *         description: Invalid conversation ID
 *       403:
 *         description: Not a group member
 *       404:
 *         description: Conversation not found
 */
router.delete("/:id/leave", leaveGroup);

/**
 * @swagger
 * /api/conversations/{id}:
 *   patch:
 *     summary: Update group name
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - groupName
 *             properties:
 *               groupName:
 *                 type: string
 *                 example: New Group Name
 *     responses:
 *       200:
 *         description: Group updated successfully
 *       400:
 *         description: Invalid input
 *       403:
 *         description: Only group admin can update the group
 *       404:
 *         description: Conversation not found
 */
router.patch("/:id", validate(updateGroupSchema), updateGroup);

export default router;
