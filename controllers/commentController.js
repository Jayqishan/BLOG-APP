const Post = require('../models/postModel');
const Comment = require('../models/commentModel');
const {response} = require('express')
exports.createComment = async (req, res) => {
  try {
    const { post, user, body } = req.body;

    // Create comment object
    const comment = new Comment({
      post, user, body
    });

    // Save the new comment into the database
    const savedComment = await comment.save();

    // Find the post by ID and add the new comment to its comments array
    const updatedPost = await Post.findByIdAndUpdate(
      post,
      { $push: { comments: savedComment._id } },
      { new: true }
    )
      .populate("comments") // Populates the comments array with comment documents
      .exec();

    response.json({
      post: updatedPost,
    });

  } catch (err) {
    console.error(err);
    response.status(500).json({
      success: false,
      message: "Error while creating comment",
      error: err.message
    });
  }
};

