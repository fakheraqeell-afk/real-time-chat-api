import Joi from "joi";

export const editMessageSchema = new Joi.object({
    content: Joi.string().trim().min(1).required()
})