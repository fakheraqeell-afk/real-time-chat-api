import Joi from "joi";

export const updateProfileSchema = new Joi.object({
    name: Joi.string().min(2).max(50),

    profileImage: Joi.string().allow(null, "")
});