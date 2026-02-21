import { isValidObjectId } from "mongoose"
import { Comment } from "../models/comment.model.js"
import { Video } from "../models/video.model.js"
import { ApiError } from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { asyncHandler } from "../utils/asyncHandler.js"

const getVideoComments = asyncHandler(async (req, res) => {
    // get all comments for a video
    const { videoId } = req.params
    const { page = 1, limit = 10 } = req.query

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId format.")
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video not found.");
    }

    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);

    const skip = (pageNumber - 1) * limitNumber;

    const [comments, totalComments] = await Promise.all([
        Comment.find({ video: videoId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNumber),
        Comment.countDocuments({ video: videoId })
    ]);


    return res.status(200).json(
        new ApiResponse(200, {
            comments,
            currentPage: pageNumber,
            totalPages: Math.ceil(totalComments / limitNumber),
            totalComments
        }, "Video Comments fetched successfully.")
    );
})

const addComment = asyncHandler(async (req, res) => {
    // add a comment to a video
    const { videoId } = req.params;
    const { comment } = req.body;


    if (!videoId || !comment || comment?.trim() == "") {
        throw new ApiError(400, "Comment and VideoId is required")
    }

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId format.")
    }

    const video = await Video.findById(videoId)

    if (!video) {
        throw new ApiError(404, "Video not found")
    }

    const newComment = await Comment.create({
        content: comment,
        video: videoId,
        owner: req.user?._id
    })

    if (!newComment) {
        throw new ApiError(400, "Error while adding new comment.")
    }

    return res.status(201).json(
        new ApiResponse(200, newComment, "New comment added to this video successfully.")
    )
})

const updateComment = asyncHandler(async (req, res) => {
    // update a comment
    const { commentId } = req.params;
    const { newComment } = req.body;

    if (!commentId || newComment?.trim() == "") {
        throw new ApiError("CommentId and new Comment is required.")
    }

    if (!isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid commentId format.")
    }

    const comment = await Comment.findById(commentId)

    if (!comment) {
        throw new ApiError(404, "Comment not found")
    }

    if (comment.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not allowed to update this comment")
    }

    comment.content = newComment
    await comment.save()

    return res.status(200).json(
        new ApiResponse(200, comment, "Comment updated successfully.")
    )

})

const deleteComment = asyncHandler(async (req, res) => {
    //delete a comment
    const { commentId } = req.params;

    if (!commentId) {
        throw new ApiError("CommentId is required.")
    }

    if (!isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid commentId format.")
    }

    const comment = await Comment.findById(commentId)

    if (!comment) {
        throw new ApiError(404, "Comment not found")
    }

    if (comment.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not allowed to delete this comment")
    }

    await comment.deleteOne()

    return res.status(200).json(
        new ApiResponse(200, {}, "Comment deleted successfully.")
    )

})

export {
    getVideoComments,
    addComment,
    updateComment,
    deleteComment
}