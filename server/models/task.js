import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: "",
            trim: true
        },

        priority: {
            type: String,
            enum: ["low", "medium", "high"],
            default: "medium"
        },

        assignee: {
            type: String,
            default: "",
            trim: true
        },

        status: {
            type: String,
            enum: ["Backlog", "Todo", "In Progress", "Done"],
            default: "Backlog"
        },

        position: {
            type: Number,
            default: 0,
            min: 0,
            validate: Number.isInteger
        }
    },
    {
        timestamps: {
            createdAt: false,
            updatedAt: true
        },

        versionKey: false,

        toJSON: {
            transform: function (doc, ret) {
                ret.id = ret._id.toString();
                delete ret._id;
                return ret;
            }
        }
    }
);

taskSchema.index({ status: 1, position: 1 });

const Task = mongoose.model("Task", taskSchema);

export default Task;