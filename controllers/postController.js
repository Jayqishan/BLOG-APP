const Post = require('../models/postModel');

exports.createPost = async (req, res) => {
  try {
    const { title, body } = req.body;
    const post = await Post.create({ title, body });
    const savedPost = await post.save();
    res.json({
      post: savedPost
    })
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      data: 'internal server error',
      message: err.message
    });
  }
};
exports.getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find().populate('comments').populate('likes').exec();
    res.json({
      posts
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      data: 'internal server error',
      message: err.message
    });
  }
};