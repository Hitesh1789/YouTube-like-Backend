import mongoose,{Schema} from "mongoose";

const communitySchema = new Schema({
    owner:{
        type:Schema.Types.ObjectId,
        ref:"User"
    },
    content: {
        type: String,
        required: true
    }
},{timestamps:true})

export const Community = mongoose.model("Community",communitySchema)