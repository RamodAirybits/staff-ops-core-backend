const mysql = require('mysql2/promise');

async function check() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'staff_ops'
  });

  const [allocations] = await connection.query('SELECT * FROM leave_allocations');
  console.log('Allocations:', allocations);
  process.exit(0);
}
check();
