const app = require('./app');
const dotenv = require('dotenv');

dotenv.config();

const PORT = 5051; // Hardcode for now to sidestep env conflicts and other services

const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
}).on('error', (err) => {
    console.error('SERVER ERROR:', err);
    process.exit(1);
});
