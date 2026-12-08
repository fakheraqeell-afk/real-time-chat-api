import Joi from "joi";

export const createPrivateConversationSchema = new Joi.object({
    receiverId: Joi.string().required()
});

export const createGroupConversationSchema = new Joi.object({
    groupName: Joi.string().min(2).max(50).required(),

    participants: Joi.array().items(Joi.string()).min(1).required()
})

export const addMembersSchema = new Joi.object({
    members: Joi.array().items(Joi.string()).min(1).required()
});

export const updateGroupSchema = Joi.object({
    groupName: Joi.string().min(2).max(50).required()
});