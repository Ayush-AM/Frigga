const express = require('express');
const aiController = require('../controllers/ai.controller');

const router = express.Router();


router.post("/get-review", aiController.getReview);  // post request to get response from AI model based on the prompt provided in the request body



module.exports = router;    