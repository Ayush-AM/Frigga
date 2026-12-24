const express = require('express');
const aiController = require('../controllers/ai.controller');
const { requireAuth } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(requireAuth);

router.post('/get-review', aiController.getReview);
router.get('/reviews', aiController.listReviews);
router.get('/reviews/:id', aiController.getReviewById);
router.delete('/reviews/:id', aiController.deleteReview);
router.delete('/reviews', aiController.clearReviews);

module.exports = router;
