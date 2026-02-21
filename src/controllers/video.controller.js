import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Video } from "../models/video.model.js";
import { uploadonCloudinary, deletefromCloudinary } from "../utils/cloudinary.js";
import { isValidObjectId } from "mongoose"

const getAllVideos = asyncHandler(async (req, res) => {
    //get all videos based on query, sort, pagination
    const { page = 1, limit = 10, query, sortBy = "createdAt", sortType = "desc", userId } = req.query

    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;
    
    //filtering
    const filter = {};
    
    // Search by title (case insensitive)
    if (query) {
        filter.title = { $regex: query, $options: "i" };
    }
    
    // Filter by userId
    if (userId) {
        filter.owner = userId;
    }
    
    if (userId && !isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid userId format");
    }
    //sorting
    const sortOptions = {};
    sortOptions[sortBy] = sortType === "asc" ? 1 : -1;

    //DB call
    const [videos, totalVideos] = await Promise.all([
        Video.find(filter)
            .sort(sortOptions)
            .skip(skip)
            .limit(limitNumber),
        Video.countDocuments(filter)
    ]);

    return res.status(200).json(
        new ApiResponse(200, {
            videos,
            currentPage: pageNumber,
            totalPages: Math.ceil(totalVideos / limitNumber),
            totalVideos
        }, "Videos fetched successfully.")
    );

})

const publishAVideo = asyncHandler(async (req, res) => {
    const { title, description } = req.body
    // get video, upload to cloudinary, create video
    if (!title || !description) {
        throw new ApiError(400, "Title and description is required")
    }

    let videoFilePath;
    if (req.files && Array.isArray(req.files.videoFile) && req.files.videoFile.length > 0) {
        videoFilePath = req.files.videoFile[0].path
    }

    let thumbnailPath;
    if (req.files && Array.isArray(req.files.thumbnail) && req.files.thumbnail.length > 0) {
        thumbnailPath = req.files.thumbnail[0].path
    }

    if (!videoFilePath || !thumbnailPath) {
        throw new ApiError(400, "VideoFile and Thumbnail is required")
    }

    const videoFile = await uploadonCloudinary(videoFilePath)
    const thumbnail = await uploadonCloudinary(thumbnailPath)
    if (!videoFile || !thumbnail) {
        throw new ApiError(400, "VideoFile or Thumbnail is not uploaded")
    }

    const video = await Video.create({
        videoFile: {
            url: videoFile.url,
            public_id: videoFile.public_id
        },
        thumbnail: {
            url: thumbnail.url,
            public_id: thumbnail.public_id
        },
        title,
        description,
        duration: videoFile.duration,
        owner: req.user?._id
    })

    if (!video) {
        throw new ApiError(500, "Something went wrong while publishing the video.")
    }

    return res.status(201)
        .json(
            new ApiResponse(201, video, "Video published successfully.")
        )
})

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //get video by id
    if (!videoId) {
        throw new ApiError(400, "Video Id is required.")
    }

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId format.")
    }

    const video = await Video.findById(videoId)

    if (!video) {
        throw new ApiError(404, "Video not found.");
    }

    return res.status(200)
        .json(
            new ApiResponse(200, video, "Video fetched successfully.")
        )
})

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    const { title, description } = req.body
    //update video details like title, description, thumbnail

    if (!videoId) {
        throw new ApiError(400, "Video Id is required.")
    }

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId format.")
    }


    const updateData = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;

    if (req.file) {
        const thumbnailPath = req.file?.path;
        const thumbnail = await uploadonCloudinary(thumbnailPath);
        if (!thumbnail) {
            throw new ApiError(400, "Error while uploading updated thumbnail.")
        }
        else {
            updateData.thumbnail = {
                url: thumbnail.url,
                public_id: thumbnail.public_id
            }
        }
    }

    const oldVideo = await Video.findOne({
        _id: videoId,
        owner: req.user._id
    });

    if (!oldVideo) {
        throw new ApiError(404, "Video not found or unauthorized");
    }

    // If thumbnail updating
    if (req.file && oldVideo.thumbnail?.public_id) {
        await deletefromCloudinary(oldVideo.thumbnail.public_id);
    }

    const updatedVideo = await Video.findOneAndUpdate(
        { _id: videoId, owner: req.user._id },
        { $set: updateData },
        { new: true }
    );

    return res.status(200).json(
        new ApiResponse(200, updatedVideo, "Video updated successfully.")
    );
})

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //delete video

    if (!videoId) {
        throw new ApiError(400, "Video Id is required.")
    }

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId format.")
    }

    const deletedVideo = await Video.findOneAndDelete({
        _id: videoId,
        owner: req.user._id
    });

    if (!deletedVideo) {
        throw new ApiError(404, "Video not found or unauthorized");
    }


    // Delete thumbnail 
    if (deletedVideo?.thumbnail?.public_id) {
        await deletefromCloudinary(deletedVideo.thumbnail.public_id);
    }

    // Delete video file 
    if (deletedVideo?.videoFile?.public_id) {
        await deletefromCloudinary(deletedVideo.videoFile.public_id);
    }

    return res.status(200)
        .json(
            new ApiResponse(200, {}, "Video deleted successfully.")
        )

})

const togglePublishStatus = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    if (!videoId) {
        throw new ApiError(400, "Video Id is required.")
    }

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId format.")
    }

    const video = await Video.findOneAndUpdate(
        {
            _id: videoId,
            owner: req.user._id   // ownership check here
        },
        [
            {
                $set: {
                    isPublished: { $not: "$isPublished" }
                }
            }
        ],
        { new: true }
    )

    if (!video) {
        throw new ApiError(404, "Video not found or unauthorised.");
    }

    return res.status(200)
        .json(
            new ApiResponse(200, video, "Video status toggled successfully.")
        )
})

const increaseView = asyncHandler(async (req, res) => {
    //increase video view
    const { videoId } = req.params;

    if (!videoId) {
        throw new ApiError(400, "Video Id is required.")
    }

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video id");
    }

    const video = await Video.findByIdAndUpdate(
        videoId,
        { $inc: { views: 1 } },
        { new: true }
    );

    if (!video) {
        throw new ApiError(400, "Video not found.");
    }

    return res.status(200).json(
        new ApiResponse(200, video, "View count increased")
    );
})

export {
    getAllVideos,
    publishAVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus,
    increaseView
}