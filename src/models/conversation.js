import { EntitySchema } from "typeorm";

export const Conversation = new EntitySchema({
  name: "Conversation",
  tableName: "conversations",

  columns: {
    _id: {
      primary: true,
      type: "ObjectId",
      generated: true,
      objectId: true,
    },

    type: {
      type: "string",
      enum: ["private", "group"],
    },

    participants: {
      type: "array",
    },

    groupName: {
      type: "string",
      nullable: true,
    },

    groupAdmin: {
      type: "ObjectId",
      nullable: true,
    },

    lastMessage: {
      type: "ObjectId",
      nullable: true,
    },

    createdAt: {
      type: "date",
      createDate: true,
    },

    updatedAt: {
      type: "date",
      updateDate: true,
    },
  },
});
