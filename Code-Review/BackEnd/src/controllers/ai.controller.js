const aiService = require("../services/ai.service")


module.exports.getReview = async (req, res) => {

    const code = req.body.code; // Get the prompt from the query parameters

    if (!code) {
        return res.status(400).send( "Prompt is required" );
    }

    try {
        const response = await aiService(code);
        res.send({ response });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }

}