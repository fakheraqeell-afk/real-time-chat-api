import { DataSource } from "typeorm";
import { User } from "../models/user.js";
import { Conversation } from "../models/conversation.js";
import { Message } from "../models/message.js";

export const AppDataSource = new DataSource({
    type: "mongodb",
    url: process.env.MONGO_URI,
    database: "chatdb",
    synchronize: true,
    logging: false,
    entities: [User, Conversation, Message]
})