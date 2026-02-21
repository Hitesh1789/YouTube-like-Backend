import mongoose,{Schema} from "mongoose";

const likeSchema = new Schema({
    comment:{
        type: Schema.Types.ObjectId,
        ref: "Comment"
    },
    video:{
        type: Schema.Types.ObjectId,
        ref:"Video"
    },
    community:{
        type: Schema.Types.ObjectId,
        ref: "Community"
    },
    likedBy:{
        type: Schema.Types.ObjectId,
        ref: "User"
    }
},{timestamps:true})

likeSchema.pre("save", function(next) {
    const targets = [this.video, this.comment, this.community]
        .filter(Boolean);

    if (targets.length !== 1) {
        return next(new Error("Like must belong to exactly one target."));
    }

    next();
});

//only allows unique pairs -> for not allowing duplicate likes 
likeSchema.index(
    { video: 1, likedBy: 1 },
    { unique: true, partialFilterExpression: { video: { $exists: true } } }
);

likeSchema.index(
    { comment: 1, likedBy: 1 },
    { unique: true, partialFilterExpression: { comment: { $exists: true } } }
);

likeSchema.index(
    { community: 1, likedBy: 1 },
    { unique: true, partialFilterExpression: { community: { $exists: true } } }
);

export const Like = mongoose.model("Like",likeSchema)