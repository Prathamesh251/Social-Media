const postRouter = require('./router/postRouter');

const express = require('express');
require("dotenv").config();
const connectDB = require("./utils/db");
const app = express()

app.use(express.json());

app.use('/api/posts', postRouter)

connectDB();

const PORT = 5000
app.listen(PORT, () => {
  console.log(`http://localhost:${PORT}/`);
})
