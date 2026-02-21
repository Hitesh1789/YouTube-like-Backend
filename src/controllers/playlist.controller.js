import mongoose, { isValidObjectId } from "mongoose"
import { Playlist } from "../models/playlist.model.js"
import { Video } from "../models/video.model.js"
import { User } from "../models/user.model.js"
import { ApiError } from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { asyncHandler } from "../utils/asyncHandler.js"


const createPlaylist = asyncHandler(async (req, res) => {
    const { name, description } = req.body

    // create playlist
    if (!name || name?.trim() === "") {
        throw new ApiError(400, "Playlist name is required.")
    }

    const playlist = await Playlist.create({
        name: name.trim(),
        description: description?.trim() || "",
        owner: req.user._id
    })


    if (!playlist) {
        throw new ApiError(400, "Something went wrong while creating playlist.")
    }

    return res.status(201).json(
        new ApiResponse(201, playlist, "Playlist created successfully. ")
    )
})

const getUserPlaylists = asyncHandler(async (req, res) => {
    const { userId } = req.params
    // get user playlists

    if (!userId) {
        throw new ApiError(400, "UserId is required.")
    }

    if (!isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid userId format.")
    }

    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, "User not found.")
    }

    const userPlaylists = await Playlist.aggregate([
        {
            $match: {
                owner: new mongoose.Types.ObjectId(userId)
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "videos",
                foreignField: "_id",
                as: "playlistVideos"
            },
        },
        {
            $project: {
                name: 1,
                description: 1,
                playlistVideos: 1
            }
        }

    ])

    return res.status(200).json(
        new ApiResponse(200, userPlaylists, "User PlayLists fetched successfully.")
    )
})

const getPlaylistById = asyncHandler(async (req, res) => {
    const { playlistId } = req.params
    // get playlist by id
    if (!playlistId) {
        throw new ApiError(400, "Playlist Id is required.")
    }

    if (!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlistId format.")
    }

    const playlist = await Playlist.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(playlistId)
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "videos",
                foreignField: "_id",
                as: "playlistVideos"
            }
        },
        {
            $project: {
                name: 1,
                description: 1,
                playlistVideos: 1

            }
        }
    ])

    if (!playlist.length) {
        throw new ApiError(404, "Playlist not found.")
    }

    return res.status(200).json(
        new ApiResponse(200, playlist, "Playlist fetched successfully.")
    )
})

const addVideoToPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params

    if (!videoId || !playlistId) {
        throw new ApiError(400, "PlaylistId and VideoId is required.")
    }

    //add video to playlist 
    if (!isValidObjectId(videoId) || !isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid videoId or playlistId format.")
    }

    const playlist = await Playlist.findById(playlistId)
    if (!playlist) {
        throw new ApiError(400, "Playlist not found.")
    }

    if (playlist.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not allowed to add video to this playlist.")
    }

    const video = await Video.findById(videoId)
    if (!video) {
        throw new ApiError(400, "Video not found.")
    }

    if (playlist.videos.includes(videoId)) {
        throw new ApiError(400, "Video already in playlist.")
    }

    playlist.videos.push(videoId)
    await playlist.save({ validateBeforeSave: false })

    return res.status(200).json(
        new ApiResponse(200, {}, "Video added to playlist succesfully.")
    )
})

const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params
    //  remove video from playlist
    if (!videoId || !playlistId) {
        throw new ApiError(400, "PlaylistId and VideoId is required.")
    }

    if (!isValidObjectId(videoId) || !isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid videoId or playlistId format.")
    }

    const playlist = await Playlist.findById(playlistId)
    if (!playlist) {
        throw new ApiError(403, "Playlist not found.")
    }

    if (playlist.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not allowed to this video to this playlist.")
    }

    const video = await Video.findById(videoId)
    if (!video) {
        throw new ApiError(400, "Video not found.")
    }

    playlist.videos.remove(videoId)
    await playlist.save({ validateBeforeSave: false })

    return res.status(200).json(
        new ApiResponse(200, {}, "Video removed from playlist .")
    )
})

const deletePlaylist = asyncHandler(async (req, res) => {
    const { playlistId } = req.params

    if (!playlistId) {
        throw new ApiError(400, "PlaylistId is required.")
    }

    //  delete playlist
    if (!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlistId format.")
    }

    const playlist = await Playlist.findById(playlistId)
    if (!playlist) {
        throw new ApiError(403, "Playlist not found.")
    }

    if (playlist.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not allowed to this video to this playlist.")
    }

    await playlist.deleteOne();

    return res.status(200).json(
        new ApiResponse(200, {}, "Playlist deleted successfully.")
    )
})

const updatePlaylist = asyncHandler(async (req, res) => {
    const { playlistId } = req.params
    const { name, description } = req.body

    if (!playlistId) {
        throw new ApiError(400, "PlaylistId is required.")
    }


    if (!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlistId format.")
    }

    const playlist = await Playlist.findById(playlistId)
    if (!playlist) {
        throw new ApiError(403, "Invalid playlist id.")
    }


    // update playlist
    if (playlist.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not allowed to this video to this playlist.")
    }

    if (name) playlist.name = name;
    if (description) playlist.description = description;
    await playlist.save({ validateBeforeSave: false });

    return res.status(200).json(
        new ApiResponse(200, playlist, "Playlist updated succesfully.")
    )
})

export {
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist
}