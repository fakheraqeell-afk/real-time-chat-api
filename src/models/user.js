
import { EntitySchema } from "typeorm";

export const User = new EntitySchema({
    name: "User",
    tableName: "users",

    columns: {
        _id: {
            primary: true,
            type: "ObjectId",
            generated: true,
            objectId: true
        },

        name: {
            type: "string"
        },

        email: {
            type: "string",
            unique: true
        },

        password: {
            type: "string"
        },

        profileImage: {
            type: "string",
            nullable: true
        },

        isOnline: {
            type: "boolean",
            default: false
        },

        lastSeen: {
            type: "date",
            nullable: true
        },

        createdAt: {
            type: "date",
            createDate: true
        }
    }
});
