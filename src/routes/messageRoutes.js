import express from "express";
import {
    getMessages,
    deleteMessage,
    editMessage,
    getUnreadMessages
} from "../controllers/messageController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { editMessageSchema } from "../validators/messageValidation.js";

const router = express.Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/messages/unread:
 *   get:
 *     summary: Get unread message counts for all conversations
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Unread counts retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/unread", getUnreadMessages);

/**
 * @swagger
 * /api/messages/{conversationId}:
 *   get:
 *     summary: Get conversation message history
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Messages retrieved successfully
 *       400:
 *         description: Invalid conversation ID or pagination values
 *       403:
 *         description: Not a conversation member
 *       404:
 *         description: Conversation not found
 */
router.get("/:conversationId", getMessages);

/**
 * @swagger
 * /api/messages/{id}:
 *   delete:
 *     summary: Delete your own message
 *     tags: [Messages]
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
 *         description: Message deleted successfully
 *       400:
 *         description: Invalid message ID
 *       403:
 *         description: You can only delete your own messages
 *       404:
 *         description: Message not found
 */
router.delete("/:id", deleteMessage);

/**
 * @swagger
 * /api/messages/{id}:
 *   patch:
 *     summary: Edit your own message
 *     tags: [Messages]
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
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 example: Updated message content
 *     responses:
 *       200:
 *         description: Message updated successfully
 *       400:
 *         description: Invalid message ID or empty content
 *       403:
 *         description: You can only edit your own messages
 *       404:
 *         description: Message not found
 */
router.patch("/:id", validate(editMessageSchema), editMessage);

export default router;
