const mysql = require('mysql2/promise');
const config = require('./config');

let pool;

async function connectDB() {
  if (!pool) {
    try {
      // Connect to mysql without specifying DB first to create it
      const connection = await mysql.createConnection({
        host: config.db.host,
        user: config.db.user,
        password: config.db.password,
      });
      
      await connection.query(`CREATE DATABASE IF NOT EXISTS \`${config.db.database}\`;`);
      await connection.end();

      // Create the connection pool with DB selected
      pool = mysql.createPool({
        host: config.db.host,
        user: config.db.user,
        password: config.db.password,
        database: config.db.database,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
      });
      console.log('Connected to MySQL Database pool.');
    } catch (error) {
      console.error('Error connecting to MySQL. Please check your config.js credentials.', error.message);
      process.exit(1);
    }
  }
  return pool;
}

module.exports = connectDB;
