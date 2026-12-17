import mongoose from "mongoose"
import { TASK_TYPES } from "../utils/urgency.js"

const taskSchema = new mongoose.Schema({
    user :{
        type: mongoose.Schema.ObjectId,
        ref:"User",
        required:"true"
    },
    title :{
        type:String,
        required:[true,"Title is required"],
        trim:true,
        maxlength:100
    },
    subject: { 
        type: String, 
        required: [true, "Subject is required"], 
        trim: true 
    },
    type: { 
        type: String, 
        enum: TASK_TYPES, 
        required: [true, "Type is required"] 
    },
    dueDate: { 
        type: Date, 
        required: [true, "Due date is required"] 
    },
    status: { 
        type: String, 
        enum: ["pending", "in-progress", "done"], 
        default: "pending" 
    },
},{ timestamps: true })

taskSchema.index({ user: 1, status: 1, dueDate: 1 });


export default mongoose.model("Task",taskSchema)