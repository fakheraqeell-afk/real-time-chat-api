import { EntitySchema } from "typeorm";

export const Message = new EntitySchema({
  name: "Message",
  tableName: "messages",

  columns: {
    _id: {
      primary: true,
      type: "ObjectId",
      generated: true,
      objectId: true,
    },

    conversation: {
      type: "ObjectId",
    },

    sender: {
      type: "ObjectId",
    },

    content: {
      type: "string",
    },

    type: {
      type: "string",
      enum: ["text"],
      default: "text",
    },

    readBy: {
      type: "array",
    },

    createdAt: {
      type: "date",
      createDate: true,
    },
    deliveredTo: {
      type: "array",
    },
  },
});
