import { Router } from 'express';
import {
    createCommunityPost,
    deleteCommunityPost,
    getUserCommunityPosts,
    updateCommunityPost,
} from "../controllers/community.controller.js"
import {verifyJWT} from "../middlewares/auth.middleware.js"

const router = Router();
router.use(verifyJWT); // Apply verifyJWT middleware to all routes in this file

router.route("/").post(createCommunityPost);
router.route("/user/:userId").get(getUserCommunityPosts);
router.route("/:communityId").patch(updateCommunityPost).delete(deleteCommunityPost);

export default router