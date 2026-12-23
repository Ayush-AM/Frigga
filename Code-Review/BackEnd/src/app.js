const express = require('express');
const aiRoutes = require('./routes/ai.routes'); //importing the routes for AI
const cors = require('cors');

const app = express() //creating an instance of express

app.use(cors());
app.use(express.json()); //middleware to parse JSON request bodies

app.get('/', (req, res) => { //creating a route for the root path
    res.send('Hello World!'); //sending a response to the client
})

app.use('/ai', aiRoutes); //using the AI routes for any requests to /ai
module.exports = app; //exporting the instance of express to be used in other files