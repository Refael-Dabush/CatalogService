const express = require('express');
const cors = require('cors');
const { establishConnection } = require('./services/salesforceService');

const catalogController = require('./controllers/catalogController');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.use('/catalog', catalogController);

async function initializeAndStartServer() {
    try {

        await establishConnection();
        console.log("Salesforce connection successfully.");

        app.listen(PORT, () => {
            console.log(`Server is running on port  ${PORT}`);
        });

    } catch (error) {
        console.error("Error", error);

        process.exit(1); 
    }
}

initializeAndStartServer();