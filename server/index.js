import express from 'express';
import dotenv from 'dotenv';
import connectToDb from './config/db.js';

dotenv.config();

const app = express();
const port = 5000 || process.env.PORT;

app.use(express.json());

app.listen(port, () => {
    connectToDb();
    console.log(`server is listening at the ${port}`);
})