require('dotenv').config(); //importing dotenv to use environment variables
const app = require('./src/app'); //importing the instance of express from app.js



app.listen(3000, () => { //runs when app starts listening on port 3000
    console.log('Server is running on port http://localhost:3000'); //http://localhost:3000
})