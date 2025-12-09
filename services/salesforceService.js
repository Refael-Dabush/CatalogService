const axios = require('axios');
const jsforce = require('jsforce');
require('dotenv').config();

const {
    SF_CLIENT_ID,
    SF_CLIENT_SECRET,
    SF_LOGIN_URL
} = process.env;

let conn = null;

async function establishConnection() {
    if (conn) return conn;

    const loginUrl = SF_LOGIN_URL.startsWith('http') ? SF_LOGIN_URL : `https://${SF_LOGIN_URL}`;
    const tokenUrl = `${loginUrl}/services/oauth2/token`;

    const params = new URLSearchParams();
    params.append('grant_type', 'client_credentials');
    params.append('client_id', SF_CLIENT_ID);
    params.append('client_secret', SF_CLIENT_SECRET);

    const tokenResponse = await axios.post(tokenUrl, params.toString(), {
        timeout: 30000,
        headers: { 
            'Content-Type': 'application/x-www-form-urlencoded'
        },
    }).catch(err => {
        console.error('[Salesforce] Error getting token:', err);
        throw err;
    });

    const accessToken = tokenResponse.data.access_token;
    const instanceUrl = tokenResponse.data.instance_url;

    conn = new jsforce.Connection({
        instanceUrl: instanceUrl,
        accessToken: accessToken
    });

    return conn;
}

async function connectAndPublish(data, action) {
    try {
        
        const eventData = {
            Barcode__c: data.barcode, 
            Data_Payload__c: JSON.stringify({
                ...data.payload,
                action: action 
            })
        };
        
        const publishPromise = conn.sobject('catalogEvent__e').create(eventData);
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Salesforce publish timeout after 30 seconds')), 30000)
        );
        
        const publishResult = await Promise.race([publishPromise, timeoutPromise]);
        if (publishResult.success) {
            console.log(`[Salesforce] Success Action: ${action}, ID: ${publishResult.id}`);
        } else {
            console.error('[Salesforce] Failed to publish event:', publishResult.errors);
        }
        
        return publishResult;
    } catch (err) {
        conn = null;
        console.error('[Salesforce] Error in connectAndPublish:', err);
        
        if (err.response) {
            console.error('[Salesforce] Response error:', err.response.data);
        } else if (err.message) {
            console.error('[Salesforce] Error message:', err.message);
            console.error('[Salesforce] Error stack:', err.stack);
        } else {
            console.error('[Salesforce] Unknown error:', err);
        }
        
        throw err;
    }
}

module.exports = { connectAndPublish, establishConnection };